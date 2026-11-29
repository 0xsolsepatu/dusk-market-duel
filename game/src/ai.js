// The CPU opponent (and the demo pilot): a readable, reaction-limited controller
// that walks in, attacks in range, blocks sometimes, and spends its meter.
// Every choice comes from the seeded generator, so the same seed replays the same fight.

import { STATE } from './fighter.js';
import { randomPick } from './random.js';

export class AIController {
  constructor(random, skill = 0.7) {
    this.random = random;
    this.skill = skill; // 0..1: how often it makes the good choice
    this.thinkFrames = 0;
    this.plan = [];
    this.planIndex = 0;
    this.blockUntil = 0;
  }

  reset() {
    this.thinkFrames = 0;
    this.plan = [];
    this.planIndex = 0;
    this.blockUntil = 0;
  }

  /** Decide this step's pad for `me` against `foe`. `frame` is the match clock. */
  decide(me, foe, frame) {
    const pad = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, dash: false };
    if (me.state === STATE.KO || me.state === STATE.WIN) return pad;
    if (me.busy) return pad;

    const distance = Math.abs(foe.centreX - me.centreX);
    const toward = foe.centreX > me.centreX ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';
    const foeAttacking = foe.state === STATE.ATTACK && foe.moveFrame < (foe.currentMove()?.startup ?? 99);
    const foeInRange = distance < 150;

    // Finish a planned burst first (a dash-in, a jump-in, a two-hit string).
    if (this.planIndex < this.plan.length) {
      const step = this.plan[this.planIndex];
      this.planIndex += 1;
      return { ...pad, ...step };
    }

    // Re-plan every few frames; a slower thinker is an easier opponent.
    if (frame < this.thinkFrames) return pad;
    this.thinkFrames = frame + Math.floor(4 + this.random() * 8);

    // Spend a full meter when close enough to land it.
    if (me.meter >= 100 && distance < 190 && this.random() < 0.75 * this.skill + 0.15) {
      return { ...pad, special: true };
    }

    // Block an incoming attack sometimes (never perfectly).
    if (foeAttacking && foeInRange && this.random() < 0.45 * this.skill) {
      this.blockUntil = frame + 10 + Math.floor(this.random() * 12);
      return { ...pad, block: true, [away]: true };
    }
    if (frame < this.blockUntil) return { ...pad, block: true, [away]: true };

    // In range: attack, with a mix of light and heavy and the odd jump-in.
    if (distance < 110) {
      const roll = this.random();
      if (roll < 0.5) return { ...pad, light: true };
      if (roll < 0.8) return { ...pad, heavy: true };
      if (roll < 0.9) return { ...pad, jump: true };
      return { ...pad, block: true, [away]: true };
    }
    if (distance < 200) {
      const roll = this.random();
      if (roll < 0.35) return { ...pad, heavy: true };
      if (roll < 0.7) return { ...pad, light: true };
      if (roll < 0.85) {
        this.plan = [{ [toward]: true }, { [toward]: true, dash: true }, { [toward]: true }, { [toward]: true }, { heavy: true }];
        this.planIndex = 0;
      }
      return { ...pad, [toward]: true };
    }

    // Far away: close the distance, sometimes with a dash or a hop.
    const roll = this.random();
    if (roll < 0.18 && me.onGround) {
      this.plan = [{ [toward]: true, dash: true }, { [toward]: true }, { [toward]: true }, { [toward]: true }, { light: true }];
      this.planIndex = 0;
      return { ...pad, [toward]: true, dash: true };
    }
    if (roll < 0.26 && me.onGround) return { ...pad, jump: true, [toward]: true };
    return { ...pad, [toward]: true };
  }
}

/** A demo pilot: two AI controllers fighting each other, used for attract mode and shots. */
export function makeDemoPilot(random, skillP1 = 0.72, skillP2 = 0.66) {
  return {
    p1: new AIController(random, skillP1),
    p2: new AIController(random, skillP2),
  };
}

/** Pick a fighter id the pilot has not used yet, for variety across shots. */
export function pickOpponent(random) {
  return randomPick(random, ['layang', 'bara']);
}
