// Boot and the main loop for Dusk Market Duel: title, versus, CPU and demo modes,
// a fixed-step simulation (60 updates a second whatever the display's rate), and
// the deterministic ?shot= scenes the screenshots are taken from.

import { FIELD, STEP, FIGHTERS } from './config.js';
import { Input } from './input.js';
import { Match, PHASE } from './world.js';
import { Renderer } from './render.js';
import { AIController } from './ai.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const SCREEN = { TITLE: 'title', FIGHT: 'fight' };

export class Game {
  constructor(canvas, statusEl) {
    this.canvas = canvas;
    this.statusEl = statusEl;
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.sounds = new SoundBank();
    this.screen = SCREEN.TITLE;
    this.mode = 'versus';
    this.match = new Match(1);
    this.match.start(FIGHTERS.layang, FIGHTERS.bara);
    this.cpu = new AIController(this.match.random, 0.68);
    this.demo1 = new AIController(this.match.random, 0.72);
    this.demo2 = new AIController(this.match.random, 0.66);
    this.accumulator = 0;
    this.lastTime = 0;
    this.clock = 0;
    this.shotMode = null;
    this.ready = false;
  }

  resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const w = Math.floor(FIELD.width * scale);
    const h = Math.floor(FIELD.height * scale);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
    this.canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
  }

  startMatch(mode) {
    this.mode = mode;
    this.screen = SCREEN.FIGHT;
    this.match = new Match(1 + Math.floor(Math.random() * 100000));
    this.match.start(FIGHTERS.layang, FIGHTERS.bara);
    this.cpu.reset();
    this.demo1.reset();
    this.demo2.reset();
    this.sounds.unlock();
    this.sounds.bell();
    this.announce(`${FIGHTERS.layang.name} versus ${FIGHTERS.bara.name}. Round 1.`);
  }

  backToTitle() {
    this.screen = SCREEN.TITLE;
    this.match = new Match(1);
    this.match.start(FIGHTERS.layang, FIGHTERS.bara);
  }

  announce(text) {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  /** One fixed step of the live game. */
  step() {
    this.input.poll();
    this.clock += STEP;

    if (this.screen === SCREEN.TITLE) {
      // Attract mode: the market fights itself behind the title.
      const pad1 = this.demo1.decide(this.match.p1, this.match.p2, this.match.frame);
      const pad2 = this.demo2.decide(this.match.p2, this.match.p1, this.match.frame);
      this.match.step(pad1, pad2);
      if (this.match.phase === PHASE.MATCH_END) this.match.startRound();
      if (this.input.hit('Digit1')) this.startMatch('versus');
      else if (this.input.hit('Digit2')) this.startMatch('cpu');
      else if (this.input.hit('Digit3')) this.startMatch('demo');
      else if (this.input.mouse.clicked) {
        const { x, y } = this.input.mouse;
        if (y >= 430 && y <= 506) {
          if (x >= 340 && x < 520) this.startMatch('versus');
          else if (x >= 540 && x < 720) this.startMatch('cpu');
          else if (x >= 740 && x < 920) this.startMatch('demo');
        }
      }
      this.input.endStep();
      return;
    }

    // Fight screen.
    const m = this.match;
    if (this.input.hit('Escape')) { this.backToTitle(); this.input.endStep(); return; }
    if (m.phase === PHASE.MATCH_END && this.input.hit('KeyR')) { this.startMatch(this.mode); this.input.endStep(); return; }

    let pad1 = this.input.p1;
    let pad2 = this.input.p2;
    if (this.mode === 'cpu') pad2 = this.cpu.decide(m.p2, m.p1, m.frame);
    if (this.mode === 'demo') {
      pad1 = this.demo1.decide(m.p1, m.p2, m.frame);
      pad2 = this.demo2.decide(m.p2, m.p1, m.frame);
    }

    const eventsBefore = m.events.length;
    m.step(pad1, pad2);
    for (let i = eventsBefore; i < m.events.length; i += 1) {
      const event = m.events[i];
      if (event.type === 'hit') this.sounds.hit(event.move);
      else if (event.type === 'block') this.sounds.block();
      else if (event.type === 'ko') { this.sounds.ko(); this.announce(`${m.winner.def.name} wins round ${m.round}.`); }
      else if (event.type === 'time') this.sounds.bell();
    }
    if (m.phase === PHASE.FIGHT && m.phaseFrames === 1) this.sounds.bell();
    if (m.phase === PHASE.MATCH_END && m.phaseFrames === 1) {
      this.announce(`${m.winner.def.name} wins the match. Press R to rematch.`);
    }
    this.input.endStep();
  }

  draw() {
    const ctx = this.renderer.ctx;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    const t = this.clock;
    if (this.screen === SCREEN.TITLE) {
      this.renderer.drawTitleScene(ctx, this.match, t);
      this.renderer.drawTitle(ctx, t, this.mode);
      return;
    }
    this.renderer.drawMatch(ctx, this.match, t);
    if (this.match.phase === PHASE.MATCH_END) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(12,8,22,0.55)';
      ctx.fillRect(0, 560, FIELD.width, 60);
      ctx.fillStyle = '#fdf6e3';
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.fillText('Press R to rematch — Esc for the menu', 640, 598);
    }
  }

  frame(now) {
    if (!this.lastTime) this.lastTime = now;
    let elapsed = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (elapsed > 0.25) elapsed = 0.25;
    this.accumulator += elapsed;
    while (this.accumulator >= STEP) {
      this.step();
      this.accumulator -= STEP;
    }
    this.draw();
    requestAnimationFrame((t) => this.frame(t));
  }

  /** Stage one deterministic screenshot scene and render it once. */
  stageShotScene(name, seed) {
    const staged = stageShot(name, seed);
    this.match = staged.match;
    this.match.shotStaged = true;
    this.screen = staged.screen === 'title' ? SCREEN.TITLE : SCREEN.FIGHT;
    // The staged clock is the match's own frame count, so the render is exact.
    this.clock = this.match.frame / 60;
    this.draw();
    window.__shotReady = true;
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const statusEl = document.getElementById('status');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const game = new Game(canvas, statusEl);
  game.input.attach(window);
  game.input.attachMouse(canvas);
  game.resize();
  window.addEventListener('resize', () => game.resize());

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const seed = Number(params.get('seed') ?? 1) || 1;
    game.stageShotScene(shot, seed);
    return;
  }
  requestAnimationFrame((t) => game.frame(t));
}

boot();
