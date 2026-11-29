// Keyboard (and mouse) input for both players, with edge detection: a move fires
// on the frame its key goes down, not while it is held.
//
// Player 1 (left side of the keyboard): A/D move, W jump, S block,
// F light, G heavy, H special, Left Shift dash.
// Player 2 (right side): Arrow keys move/jump/block, Comma light, Period heavy,
// Slash special, Right Shift dash. Enter starts, R rematches, Esc goes to the menu.

export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  light: ['KeyF'],
  heavy: ['KeyG'],
  special: ['KeyH'],
  dash: ['ShiftLeft'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  light: ['Comma'],
  heavy: ['Period'],
  special: ['Slash'],
  dash: ['ShiftRight'],
};

const GAME_KEYS = new Set([
  ...Object.values(P1_KEYS).flat(),
  ...Object.values(P2_KEYS).flat(),
  'Enter', 'KeyR', 'Escape', 'Digit1', 'Digit2', 'Digit3', 'Space',
]);

function blankPad() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, dash: false };
}

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.p1 = blankPad();
    this.p2 = blankPad();
    this.mouse = { x: 0, y: 0, clicked: false, inside: false };
    this.anyKey = false;
    this.onKeyDown = (event) => {
      if (GAME_KEYS.has(event.code)) event.preventDefault();
      if (!event.repeat) {
        this.down.add(event.code);
        this.pressed.add(event.code);
        this.anyKey = true;
      }
    };
    this.onKeyUp = (event) => {
      this.down.delete(event.code);
    };
    this.onMouseMove = (event) => {
      const rect = event.target.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (1280 / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (720 / rect.height);
      this.mouse.inside = true;
    };
    this.onMouseDown = (event) => {
      this.onMouseMove(event);
      this.mouse.clicked = true;
    };
  }

  attach(target) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
  }

  attachMouse(canvas) {
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  /** Read the live key state into per-player pads. Call once per fixed step. */
  poll() {
    const read = (map, pad) => {
      for (const action of Object.keys(map)) {
        pad[action] = map[action].some((code) => this.down.has(code));
      }
    };
    read(P1_KEYS, this.p1);
    read(P2_KEYS, this.p2);
  }

  /** True only on the step the key went down. */
  hit(code) {
    return this.pressed.has(code);
  }

  /** Clear the edge set at the end of each fixed step. */
  endStep() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.anyKey = false;
  }

  /** A pad driven by a scripted list of actions (used by the AI and the shot stager). */
  static scriptPad(actions) {
    const pad = blankPad();
    for (const action of actions) pad[action] = true;
    return pad;
  }
}
