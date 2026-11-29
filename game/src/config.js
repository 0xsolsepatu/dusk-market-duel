// Every tuning number, colour and fighter definition for Dusk Market Duel.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 618, leftWall: 60, rightWall: 1220 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const MATCH = {
  roundsToWin: 2,
  roundSeconds: 60,
  introSeconds: 1.6,
  roundEndSeconds: 2.2,
  koSlowSeconds: 1.4,
};

export const FIGHTER = {
  width: 56,
  height: 132,
  walkSpeed: 260,
  dashSpeed: 620,
  dashSeconds: 0.16,
  jumpSpeed: 780,
  gravity: 2100,
  health: 100,
  meterPerHitDealt: 9,
  meterPerHitTaken: 5,
  meterMax: 100,
};

// Move table: startup / active / recovery in frames at 60fps, damage, reach in px
// from the fighter's front edge, knockback in px/s, hitstun in frames, hitstop in frames.
export const MOVES = {
  light: { startup: 4, active: 3, recovery: 8, damage: 5, reach: 78, knockback: 160, hitstun: 10, hitstop: 3, meter: 9 },
  heavy: { startup: 10, active: 4, recovery: 17, damage: 11, reach: 96, knockback: 340, hitstun: 17, hitstop: 6, meter: 14 },
  special: { startup: 13, active: 6, recovery: 24, damage: 22, reach: 130, knockback: 560, hitstun: 24, hitstop: 10, meter: 0 },
};

export const BLOCK = { chip: 1, pushback: 120, stunFrames: 6 };

/** The two original fighters. Nothing here copies a commercial game. */
export const FIGHTERS = {
  layang: {
    id: 'layang',
    name: 'LAYANG',
    title: 'the Kite Seller',
    main: '#ff7a2f',
    dark: '#c94f12',
    light: '#ffb347',
    accent: '#ffd23f',
    skin: '#8a5a3b',
    cloth: '#7a2e2e',
    speed: 1.12,
    damage: 0.95,
    lightName: 'String Whip',
    heavyName: 'Kite Spin',
    specialName: 'KITE CYCLONE',
    blurb: 'Sells kites by day, settles scores by dusk. Fast feet, long reach.',
  },
  bara: {
    id: 'bara',
    name: 'BARA',
    title: 'the Satay Cook',
    main: '#19b8a6',
    dark: '#0d7a6e',
    light: '#5fe3d0',
    accent: '#ff5d3a',
    skin: '#6e4630',
    cloth: '#22303a',
    speed: 0.94,
    damage: 1.12,
    lightName: 'Tong Jab',
    heavyName: 'Grill Slam',
    specialName: 'EMBER FAN',
    blurb: 'Twenty years at the grill. Slow, heavy, and always hungry for a win.',
  },
};

export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#7a2e5d',
  skyLow: '#e2603f',
  sun: '#ffcf5c',
  stallWood: '#5a3a28',
  stallAwningA: '#d94f3d',
  stallAwningB: '#f2e3c6',
  ground: '#3a2a1e',
  groundLine: '#241a12',
  crowd: '#1c1226',
  hudBack: '#17101f',
  hudFrame: '#f2e3c6',
  text: '#fdf6e3',
  muted: '#c9b8a3',
  meter: '#ffd23f',
  meterFull: '#ff5d3a',
  ko: '#ff3b30',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'dusk-market-duel.best';
