// One fighter: position, velocity, health, meter and the state machine that turns
// inputs into moves. A fighter never touches the other fighter directly; the match
// in world.js resolves hits between the two.

import { FIELD, FIGHTER, MOVES, BLOCK } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  DASH: 'dash',
  ATTACK: 'attack',
  BLOCK: 'block',
  HIT: 'hit',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

let nextId = 1;

export class Fighter {
  constructor(def, side) {
    this.id = nextId;
    nextId += 1;
    this.def = def;
    this.side = side; // -1 faces right (left fighter), +1 faces left
    this.x = side === -1 ? 420 : 860;
    this.y = FIELD.groundY - FIGHTER.height;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === -1 ? 1 : -1;
    this.state = STATE.IDLE;
    this.stateFrames = 0;
    this.health = FIGHTER.health;
    this.meter = 0;
    this.roundsWon = 0;
    this.move = null; // active move key: light | heavy | special
    this.moveFrame = 0;
    this.hasHit = false;
    this.onGround = true;
    this.walkCycle = 0;
    this.attackFlash = 0;
    this.blockHeld = false;
  }

  get width() { return FIGHTER.width; }
  get height() { return FIGHTER.height; }
  get front() { return this.facing === 1 ? this.x + this.width : this.x; }
  get centreX() { return this.x + this.width / 2; }
  get feetY() { return this.y + this.height; }

  get busy() {
    return this.state === STATE.ATTACK || this.state === STATE.HIT
      || this.state === STATE.BLOCKSTUN || this.state === STATE.KO || this.state === STATE.WIN;
  }

  get airborne() { return !this.onGround; }

  resetForRound() {
    this.x = this.side === -1 ? 420 : 860;
    this.y = FIELD.groundY - FIGHTER.height;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.side === -1 ? 1 : -1;
    this.state = STATE.IDLE;
    this.stateFrames = 0;
    this.health = FIGHTER.health;
    this.meter = 0;
    this.move = null;
    this.moveFrame = 0;
    this.hasHit = false;
    this.onGround = true;
    this.attackFlash = 0;
  }

  /** Start a move. Returns false when the fighter cannot act right now. */
  startMove(key) {
    if (this.busy || this.airborne) return false;
    if (key === 'special' && this.meter < 100) return false;
    this.move = key;
    this.moveFrame = 0;
    this.state = STATE.ATTACK;
    this.stateFrames = 0;
    this.hasHit = false;
    if (key === 'special') this.meter = 0;
    return true;
  }

  /** The move's data for the current frame, or null when not attacking. */
  currentMove() {
    if (this.state !== STATE.ATTACK || !this.move) return null;
    return MOVES[this.move];
  }

  /** True while the move is in its active (hitting) frames. */
  moveIsActive() {
    const data = this.currentMove();
    if (!data) return false;
    return this.moveFrame >= data.startup && this.moveFrame < data.startup + data.active;
  }

  /** The attack's hitbox while active, in world coordinates. */
  attackBox() {
    const data = this.currentMove();
    if (!data || !this.moveIsActive()) return null;
    const reach = data.reach * this.def.damage;
    const front = this.front;
    return {
      x: this.facing === 1 ? front : front - reach,
      y: this.y + 18,
      width: reach,
      height: 96,
    };
  }

  /** The body box an attack can hit. */
  hurtBox() {
    return { x: this.x + 4, y: this.y, width: this.width - 8, height: this.height };
  }

  takeHit(data, blocked) {
    if (blocked) {
      this.health = Math.max(0, this.health - BLOCK.chip);
      this.state = STATE.BLOCKSTUN;
      this.stateFrames = 0;
      return { chip: true, damage: BLOCK.chip };
    }
    const damage = Math.round(data.damage * this.def.damage * 10) / 10;
    this.health = Math.max(0, this.health - damage);
    this.lastHitstun = data.hitstun;
    this.state = STATE.HIT;
    this.stateFrames = 0;
    return { chip: false, damage };
  }

  gainMeter(amount) {
    this.meter = Math.min(100, this.meter + amount);
  }

  knockback(speed, direction) {
    this.vx = speed * direction;
  }

  setKo() {
    this.state = STATE.KO;
    this.stateFrames = 0;
    this.move = null;
    this.vx = 0;
    this.vy = -260;
    this.onGround = false;
  }

  setWin() {
    this.state = STATE.WIN;
    this.stateFrames = 0;
    this.move = null;
    this.vx = 0;
  }

  /** One fixed step of the fighter's own motion and state. `pad` is this fighter's input. */
  step(pad, opponentX) {
    this.stateFrames += 1;
    if (this.attackFlash > 0) this.attackFlash -= 1;

    // Face the opponent while free to act.
    if (!this.busy) this.facing = opponentX >= this.centreX ? 1 : -1;

    switch (this.state) {
      case STATE.ATTACK: {
        const data = this.currentMove();
        this.moveFrame += 1;
        // A little forward drift on heavy and special, so the move carries.
        if (this.move === 'heavy' && this.moveFrame <= data.startup) this.x += this.facing * 1.6;
        if (this.move === 'special' && this.moveFrame <= data.startup) this.x += this.facing * 2.4;
        if (this.moveFrame >= data.startup + data.active + data.recovery) {
          this.state = STATE.IDLE;
          this.stateFrames = 0;
          this.move = null;
        }
        break;
      }
      case STATE.HIT: {
        const stun = this.lastHitstun ?? 10;
        if (this.stateFrames >= stun) {
          this.state = STATE.IDLE;
          this.stateFrames = 0;
        }
        break;
      }
      case STATE.BLOCKSTUN: {
        if (this.stateFrames >= BLOCK.stunFrames) {
          this.state = STATE.IDLE;
          this.stateFrames = 0;
        }
        break;
      }
      case STATE.KO:
      case STATE.WIN:
        break;
      default: {
        // Free states: idle, walk, jump, dash, block.
        this.blockHeld = Boolean(pad.block) && this.onGround;
        const away = this.facing === 1 ? pad.left : pad.right;
        if (this.blockHeld && away) {
          this.state = STATE.BLOCK;
          this.vx = 0;
        } else if (pad.dash && this.onGround && this.state !== STATE.DASH) {
          this.state = STATE.DASH;
          this.stateFrames = 0;
          this.vx = this.facing * FIGHTER.dashSpeed;
        } else if (this.state === STATE.DASH) {
          if (this.stateFrames >= FIGHTER.dashSeconds * 60) {
            this.state = STATE.IDLE;
            this.stateFrames = 0;
            this.vx = 0;
          }
        } else if (pad.jump && this.onGround) {
          this.vy = -FIGHTER.jumpSpeed;
          this.onGround = false;
          this.state = STATE.JUMP;
        } else if (pad.left || pad.right) {
          const dir = pad.left ? -1 : 1;
          this.vx = dir * FIGHTER.walkSpeed * this.def.speed;
          this.state = this.onGround ? STATE.WALK : STATE.JUMP;
          this.walkCycle += 1;
        } else {
          this.vx = 0;
          this.state = this.onGround ? STATE.IDLE : STATE.JUMP;
        }
        if (pad.light) this.startMove('light');
        else if (pad.heavy) this.startMove('heavy');
        else if (pad.special) this.startMove('special');
        break;
      }
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += FIGHTER.gravity / 60;
      this.y += this.vy / 60;
      if (this.y >= FIELD.groundY - FIGHTER.height) {
        this.y = FIELD.groundY - FIGHTER.height;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP) this.state = STATE.IDLE;
      }
    }
    // Horizontal motion, clamped to the stage.
    this.x += this.vx / 60;
    if (this.x < FIELD.leftWall) { this.x = FIELD.leftWall; this.vx = 0; }
    if (this.x > FIELD.rightWall - this.width) { this.x = FIELD.rightWall - this.width; this.vx = 0; }
    // Friction on knockback while grounded.
    if (this.state === STATE.HIT && this.onGround) this.vx *= 0.82;
  }
}
