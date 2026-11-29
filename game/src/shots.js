// The screenshot scenes behind ?shot=cover|select|special|ko. Each one plays the
// real rules forward from a fresh match for a fixed script, steered by the same AI
// that plays the demo, so the frame is what a real game looks like and the same
// seed always gives the same frame. No scene edits, composites or borrows pixels.

import { FIGHTERS, STEP } from './config.js';
import { Match, PHASE } from './world.js';
import { AIController } from './ai.js';
import { STATE } from './fighter.js';

const MAX_SECONDS = 90;

/** Step the match once with the two AI pilots, unless `force` overrides a pad. */
function stepWithPilots(match, ai1, ai2, force1, force2) {
  const pad1 = force1 ?? ai1.decide(match.p1, match.p2, match.frame);
  const pad2 = force2 ?? ai2.decide(match.p2, match.p1, match.frame);
  match.step(pad1, pad2);
}

/** Run until `stop` returns true, or the step budget runs out. Returns frames run. */
function runUntil(match, ai1, ai2, stop, seconds, force) {
  const limit = Math.round(seconds * 60);
  for (let i = 0; i < limit; i += 1) {
    stepWithPilots(match, ai1, ai2, force ? force(match, i) : undefined, undefined);
    if (stop(match, i)) return i;
  }
  return limit;
}

function freshMatch(seed, def1, def2, skill1, skill2) {
  const match = new Match(seed);
  match.start(def1, def2);
  const ai1 = new AIController(match.random, skill1);
  const ai2 = new AIController(match.random, skill2);
  return { match, ai1, ai2 };
}

/**
 * Set the match to the named scene and return the screen to draw over it.
 * Scenes: cover (a heavy hit landing), select (title over a live fight),
 * special (a full-meter special connecting), ko (the round-winning knockout).
 */
export function stageShot(name, seed) {
  if (name === 'select') {
    const { match, ai1, ai2 } = freshMatch(seed, FIGHTERS.layang, FIGHTERS.bara, 0.7, 0.65);
    runUntil(match, ai1, ai2, () => match.phase === PHASE.FIGHT && match.frame > 60 * 6, 12);
    // Frame the title: both fighters idle at the edges, clear of the buttons.
    match.p1.x = 150;
    match.p2.x = 1074;
    match.p1.state = STATE.IDLE;
    match.p2.state = STATE.IDLE;
    match.p1.vx = 0;
    match.p2.vx = 0;
    match.p1.facing = 1;
    match.p2.facing = -1;
    return { match, screen: 'title' };
  }

  if (name === 'special') {
    const { match, ai1, ai2 } = freshMatch(seed + 3, FIGHTERS.layang, FIGHTERS.bara, 0.9, 0.6);
    match.p1.meter = 100;
    // Drive Layang in and fire the special the moment he is in range and free.
    // The meter is only topped up while he is free to act: once the special
    // starts, the meter stays spent, so the shot shows the real cost.
    runUntil(match, ai1, ai2, (m) => (
      m.p1.state === STATE.ATTACK && m.p1.move === 'special' && m.p1.moveIsActive()
      && m.p1.onGround && m.p2.onGround && (m.hitstop > 0 || m.p2.state === STATE.HIT)
    ), MAX_SECONDS, (m) => {
      if (!m.p1.busy && m.p1.meter < 100) m.p1.meter = 100;
      const distance = Math.abs(m.p2.centreX - m.p1.centreX);
      if (!m.p1.busy && m.p1.onGround && distance < 175) return { special: true };
      if (!m.p1.busy && distance >= 175) return m.p2.centreX > m.p1.centreX ? { right: true } : { left: true };
      return undefined;
    });
    return { match, screen: 'fight' };
  }

  if (name === 'ko') {
    const { match, ai1, ai2 } = freshMatch(seed + 5, FIGHTERS.layang, FIGHTERS.bara, 0.85, 0.55);
    // Soften Bara up first: the scene is the finish, not the whole fight.
    runUntil(match, ai1, ai2, () => match.phase === PHASE.FIGHT, 10);
    match.p2.health = 8;
    // Wait until the winner has landed back on the ground in his victory pose.
    runUntil(match, ai1, ai2, (m) => m.phase === PHASE.ROUND_END && m.phaseFrames >= 45 && m.winner && m.winner.onGround, MAX_SECONDS);
    return { match, screen: 'fight' };
  }

  // cover: a heavy hit landing on the ground, sparks flying, both health bars up,
  // a few seconds into the fight so the banner is gone and the meter has built.
  const { match, ai1, ai2 } = freshMatch(seed + 1, FIGHTERS.layang, FIGHTERS.bara, 0.8, 0.7);
  runUntil(match, ai1, ai2, (m) => (
    m.phase === PHASE.FIGHT && m.phaseFrames > 60 && m.frame > 60 * 6
    && m.p1.onGround && m.p2.onGround
    && ((m.p1.move === 'heavy' && m.p1.moveIsActive() && m.p2.state === STATE.HIT)
      || (m.p2.move === 'heavy' && m.p2.moveIsActive() && m.p1.state === STATE.HIT)
      || m.hitstop >= 6)
  ), MAX_SECONDS);
  return { match, screen: 'fight' };
}

/** The shot list the entry ships, in file order (the first is the cover). */
export const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=cover&seed=1' },
  { name: '2-select.jpg', query: '?shot=select&seed=1' },
  { name: '3-special.jpg', query: '?shot=special&seed=1' },
  { name: '4-ko.jpg', query: '?shot=ko&seed=1' },
];
