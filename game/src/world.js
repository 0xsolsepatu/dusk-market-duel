// The match: two fighters, best-of-3 rounds, a round timer, meter, hit resolution,
// particles, hit-stop and screen shake. The match owns the clock; fighters own
// their own motion. Nothing here reads the wall clock, so a seeded replay is exact.

import { FIELD, MATCH, MOVES, BLOCK, FIGHTER, STEP } from './config.js';
import { Fighter, STATE } from './fighter.js';
import { createRandom, randomInt } from './random.js';
import { AIController } from './ai.js';

export const PHASE = {
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export class Match {
  constructor(seed = 1) {
    this.seed = seed;
    this.random = createRandom(seed);
    this.p1 = null;
    this.p2 = null;
    this.phase = PHASE.INTRO;
    this.phaseFrames = 0;
    this.frame = 0;
    this.timerFrames = Math.round(MATCH.roundSeconds * 60);
    this.round = 1;
    this.banner = 'ROUND 1';
    this.bannerSub = '';
    this.hitstop = 0;
    this.shake = 0;
    this.shakeMax = 0;
    this.particles = [];
    this.floaters = [];
    this.crowdExcite = 0;
    this.events = [];
    this.winner = null;
    this.loser = null;
    this.koFrame = -1;
  }

  start(def1, def2) {
    this.p1 = new Fighter(def1, -1);
    this.p2 = new Fighter(def2, 1);
    this.phase = PHASE.INTRO;
    this.phaseFrames = 0;
    this.frame = 0;
    this.timerFrames = Math.round(MATCH.roundSeconds * 60);
    this.round = 1;
    this.banner = 'ROUND 1';
    this.bannerSub = `${def1.name}  vs  ${def2.name}`;
    this.hitstop = 0;
    this.shake = 0;
    this.particles = [];
    this.floaters = [];
    this.crowdExcite = 0;
    this.events = [];
    this.winner = null;
    this.loser = null;
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.timerFrames / 60));
  }

  get fighting() {
    return this.phase === PHASE.FIGHT;
  }

  startRound() {
    this.p1.resetForRound();
    this.p2.resetForRound();
    this.phase = PHASE.INTRO;
    this.phaseFrames = 0;
    this.timerFrames = Math.round(MATCH.roundSeconds * 60);
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = '';
    this.hitstop = 0;
    this.shake = 0;
    this.particles = [];
    this.crowdExcite = 0;
  }

  spawnSparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const v = speed * (0.4 + this.random() * 0.8);
      this.particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 120,
        life: 14 + randomInt(this.random, 12),
        maxLife: 26,
        color,
        size: 3 + this.random() * 4,
      });
    }
  }

  spawnDust(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        kind: 'dust',
        x: x + (this.random() - 0.5) * 40,
        y: y - this.random() * 6,
        vx: (this.random() - 0.5) * 60,
        vy: -20 - this.random() * 40,
        life: 18 + randomInt(this.random, 14),
        maxLife: 32,
        color: '#c9b8a3',
        size: 3 + this.random() * 4,
      });
    }
  }

  spawnRing(x, y, color) {
    this.particles.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 16, maxLife: 16, color, size: 10 });
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 40, maxLife: 40 });
  }

  /** Resolve one attacker's active hitbox against the defender. */
  resolveHit(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || attacker.hasHit) return;
    if (!boxesOverlap(box, defender.hurtBox())) return;
    const data = attacker.currentMove();
    attacker.hasHit = true;

    const blocking = defender.state === STATE.BLOCK
      || (defender.blockHeld && defender.onGround && defender.facing === -attacker.facing);
    const result = defender.takeHit(data, blocking);
    const dir = attacker.facing;
    const hitX = defender.centreX - dir * 10;
    const hitY = defender.y + 60;

    if (blocking) {
      defender.knockback(BLOCK.pushback, dir);
      this.spawnSparks(hitX, hitY, '#9fd8ff', 8, 220);
      this.addFloater(hitX, hitY - 30, 'BLOCK', '#9fd8ff');
      this.hitstop = Math.max(this.hitstop, 2);
      this.shake = Math.max(this.shake, 2);
      this.events.push({ type: 'block', frame: this.frame });
      return;
    }

    defender.knockback(data.knockback * attacker.def.damage, dir);
    attacker.gainMeter(data.meter);
    defender.gainMeter(5);
    attacker.attackFlash = 4;
    this.hitstop = Math.max(this.hitstop, data.hitstop);
    this.shake = Math.max(this.shake, data.hitstop);
    this.shakeMax = Math.max(this.shakeMax, data.hitstop);
    this.crowdExcite = Math.min(100, this.crowdExcite + (attacker.move === 'special' ? 60 : 18));
    const sparkColor = attacker.move === 'special' ? attacker.def.accent : '#ffe9a8';
    this.spawnSparks(hitX, hitY, sparkColor, attacker.move === 'special' ? 32 : 20, attacker.move === 'special' ? 520 : 380);
    if (attacker.move === 'special') this.spawnRing(hitX, hitY, attacker.def.accent);
    this.addFloater(hitX, hitY - 34, `${Math.round(result.damage)}`, '#ffffff');
    this.events.push({ type: 'hit', move: attacker.move, damage: result.damage, frame: this.frame });

    if (defender.health <= 0) this.endRound(attacker, defender);
  }

  /** Keep the fighters from walking through each other. */
  separate() {
    const a = this.p1;
    const b = this.p2;
    if (a.feetY < FIELD.groundY - 40 || b.feetY < FIELD.groundY - 40) return;
    const overlap = (a.x + a.width) - b.x;
    const overlap2 = (b.x + b.width) - a.x;
    if (overlap > 0 && overlap < a.width && a.centreX < b.centreX) {
      const push = overlap / 2;
      a.x -= push;
      b.x += push;
    } else if (overlap2 > 0 && overlap2 < b.width && b.centreX < a.centreX) {
      const push = overlap2 / 2;
      b.x -= push;
      a.x += push;
    }
  }

  endRound(winner, loser) {
    loser.setKo();
    winner.setWin();
    this.winner = winner;
    this.loser = loser;
    this.koFrame = this.frame;
    winner.roundsWon += 1;
    this.phase = PHASE.ROUND_END;
    this.phaseFrames = 0;
    this.banner = winner.roundsWon >= MATCH.roundsToWin ? 'K.O.!' : 'K.O.!';
    this.bannerSub = `${winner.def.name} takes round ${this.round}`;
    this.crowdExcite = 100;
    this.spawnSparks(loser.centreX, loser.y + 50, '#ffe9a8', 30, 480);
    this.spawnRing(loser.centreX, loser.y + 60, winner.def.accent);
    this.events.push({ type: 'ko', winner: winner.def.id, frame: this.frame });
  }

  endRoundOnTime() {
    const a = this.p1;
    const b = this.p2;
    let winner = null;
    let loser = null;
    if (a.health > b.health) { winner = a; loser = b; }
    else if (b.health > a.health) { winner = b; loser = a; }
    if (!winner) {
      // A draw round: nobody scores, replay the round.
      this.banner = 'DRAW';
      this.bannerSub = 'Round replayed — nobody scores';
      this.phase = PHASE.ROUND_END;
      this.phaseFrames = 0;
      this.events.push({ type: 'draw', frame: this.frame });
      return;
    }
    loser.state = STATE.HIT;
    loser.stateFrames = 0;
    winner.setWin();
    this.winner = winner;
    this.loser = loser;
    winner.roundsWon += 1;
    this.phase = PHASE.ROUND_END;
    this.phaseFrames = 0;
    this.banner = 'TIME UP';
    this.bannerSub = `${winner.def.name} takes round ${this.round} on health`;
    this.events.push({ type: 'time', winner: winner.def.id, frame: this.frame });
  }

  /** One fixed step. `pad1`/`pad2` are the two players' pads (AI pads in demo). */
  step(pad1, pad2) {
    this.frame += 1;
    this.phaseFrames += 1;
    if (this.crowdExcite > 0) this.crowdExcite = Math.max(0, this.crowdExcite - 0.25);

    // Particles and floaters always animate, even during hit-stop.
    for (const p of this.particles) {
      p.life -= 1;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      p.vy += p.kind === 'spark' ? 500 / 60 : 20 / 60;
      if (p.kind === 'ring') p.size += 9;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.life -= 1; f.y -= 0.7; }
    this.floaters = this.floaters.filter((f) => f.life > 0);

    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }
    if (this.shake > 0) this.shake -= 1;

    if (this.phase === PHASE.INTRO) {
      if (this.phaseFrames >= MATCH.introSeconds * 60) {
        this.phase = PHASE.FIGHT;
        this.phaseFrames = 0;
        this.banner = 'FIGHT!';
        this.bannerSub = '';
      }
      return;
    }

    if (this.phase === PHASE.ROUND_END) {
      // Let the KO loser fall and settle, then move on. No inputs, no hits.
      const empty = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, dash: false };
      this.p1.step(empty, this.p2.centreX);
      this.p2.step(empty, this.p1.centreX);
      if (this.phaseFrames >= MATCH.roundEndSeconds * 60) {
        if (this.winner && this.winner.roundsWon >= MATCH.roundsToWin) {
          this.phase = PHASE.MATCH_END;
          this.phaseFrames = 0;
          this.banner = `${this.winner.def.name} WINS!`;
          this.bannerSub = 'Press R to rematch — Esc for the menu';
        } else if (this.winner || this.loser === null) {
          // A draw replays the same round number.
          if (!this.winner) { this.startRound(); return; }
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === PHASE.MATCH_END) return;

    // FIGHT phase.
    this.timerFrames -= 1;
    if (this.timerFrames <= 0) {
      this.endRoundOnTime();
      return;
    }

    this.p1.step(pad1, this.p2.centreX);
    this.p2.step(pad2, this.p1.centreX);
    this.separate();
    this.resolveHit(this.p1, this.p2);
    this.resolveHit(this.p2, this.p1);

    // Landing dust.
    for (const f of [this.p1, this.p2]) {
      if (f.onGround && f.vy === 0 && f.state === STATE.JUMP) this.spawnDust(f.centreX, FIELD.groundY, 4);
    }
  }
}

/** A match driven entirely by two AI controllers: the demo and the shot stager. */
export function runDemoMatch(seed, def1, def2, seconds, skillP1 = 0.72, skillP2 = 0.66) {
  const match = new Match(seed);
  match.start(def1, def2);
  const random = createRandom(seed + 7);
  const ai1 = new AIController(random, skillP1);
  const ai2 = new AIController(random, skillP2);
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    match.step(ai1.decide(match.p1, match.p2, match.frame), ai2.decide(match.p2, match.p1, match.frame));
  }
  return match;
}
