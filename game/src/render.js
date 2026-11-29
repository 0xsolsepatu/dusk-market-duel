// Everything drawn on the canvas: the night-market stage, the two fighters (drawn
// from code, no image assets), the HUD, the particles and the banners. The render
// reads only the match state and the clock, so a staged frame is reproducible.

import { FIELD, PALETTE, FONT, FONT_DISPLAY } from './config.js';
import { STATE } from './fighter.js';
import { PHASE } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 0) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, fw, h);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.crowd = [];
    for (let i = 0; i < 26; i += 1) {
      this.crowd.push({ x: 40 + i * 46 + ((i * 37) % 23), h: 52 + ((i * 53) % 34), bob: (i * 0.7) % (Math.PI * 2) });
    }
  }

  drawSky(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun, half-hidden behind the stalls.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(640, 470, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,207,92,0.25)';
    ctx.beginPath();
    ctx.arc(640, 470, 96, 0, Math.PI * 2);
    ctx.fill();
    // Distant rooftops.
    ctx.fillStyle = '#241636';
    ctx.fillRect(0, 470, 210, 150);
    ctx.fillRect(180, 500, 150, 120);
    ctx.fillRect(950, 488, 180, 132);
    ctx.fillRect(1100, 460, 180, 160);
    ctx.fillStyle = '#2e1d47';
    ctx.beginPath();
    ctx.moveTo(0, 470); ctx.lineTo(105, 420); ctx.lineTo(210, 470); ctx.closePath();
    ctx.moveTo(950, 488); ctx.lineTo(1040, 438); ctx.lineTo(1130, 488); ctx.closePath();
    ctx.fill();
    // String lights swaying gently.
    ctx.strokeStyle = 'rgba(20,12,30,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 150);
    ctx.quadraticCurveTo(640, 210, 1280, 150);
    ctx.stroke();
    for (let i = 0; i < 17; i += 1) {
      const u = i / 16;
      const x = u * 1280;
      const y = 150 + Math.sin(u * Math.PI) * 52 + Math.sin(t * 1.4 + i) * 2;
      ctx.fillStyle = ['#ffd23f', '#ff5d3a', '#5fe3d0'][i % 3];
      ctx.beginPath();
      ctx.arc(x, y + 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStall(ctx, x, y, w, awningA, awningB, label) {
    ctx.fillStyle = PALETTE.stallWood;
    ctx.fillRect(x, y, w, 150);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, y + 60, w, 8);
    // Striped awning.
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? awningA : awningB;
      ctx.fillRect(x + (i * w) / 6, y - 34, w / 6 + 1, 40);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x, y + 4, w, 4);
    // Warm lamp glow over the counter.
    const glow = ctx.createRadialGradient(x + w / 2, y + 40, 4, x + w / 2, y + 40, 90);
    glow.addColorStop(0, 'rgba(255,200,110,0.5)');
    glow.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 60, y - 40, w + 120, 170);
    // Goods on the counter: kites on the left stall, skewers on the right.
    ctx.fillStyle = '#f2e3c6';
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + 30);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('— dusk market —', x + w / 2, y + 52);
  }

  drawLanterns(ctx, t) {
    const spots = [300, 520, 760, 980];
    for (let i = 0; i < spots.length; i += 1) {
      const x = spots[i];
      const sway = Math.sin(t * 0.9 + i * 1.3) * 4;
      ctx.strokeStyle = 'rgba(20,12,30,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 96);
      ctx.lineTo(x + sway, 150);
      ctx.stroke();
      const glow = ctx.createRadialGradient(x + sway, 178, 4, x + sway, 178, 60);
      glow.addColorStop(0, 'rgba(255,120,60,0.55)');
      glow.addColorStop(1, 'rgba(255,120,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x + sway - 60, 118, 120, 120);
      ctx.fillStyle = i % 2 === 0 ? '#ff5d3a' : '#ffd23f';
      ctx.beginPath();
      ctx.ellipse(x + sway, 178, 20, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x + sway - 20, 172, 40, 4);
      ctx.fillRect(x + sway - 20, 182, 40, 4);
    }
  }

  drawCrowd(ctx, excite, t) {
    ctx.fillStyle = PALETTE.crowd;
    for (const person of this.crowd) {
      const bounce = excite > 40 ? Math.abs(Math.sin(t * 6 + person.bob)) * 14 * (excite / 100) : Math.sin(t * 1.2 + person.bob) * 2;
      const x = person.x;
      const y = FIELD.groundY - person.h - bounce;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 11, y + 10, 22, person.h - 8);
    }
  }

  drawGround(ctx) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundLine;
    for (let y = FIELD.groundY + 24; y < FIELD.height; y += 26) {
      ctx.fillRect(0, y, FIELD.width, 2);
    }
    ctx.fillStyle = 'rgba(255,210,140,0.10)';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 4);
  }

  drawStage(ctx, match, t) {
    this.drawSky(ctx, t);
    this.drawStall(ctx, 60, 470, 250, PALETTE.stallAwningA, PALETTE.stallAwningB, 'LAYANG KITES');
    this.drawStall(ctx, 970, 470, 250, '#19b8a6', PALETTE.stallAwningB, 'BARA SATAY');
    this.drawLanterns(ctx, t);
    this.drawCrowd(ctx, match.crowdExcite, t);
    this.drawGround(ctx);
  }

  /** One fighter, drawn from code: silhouette, hat, weapon and attack poses. */
  drawFighter(ctx, fighter, t) {
    const def = fighter.def;
    const x = fighter.x;
    const y = fighter.y;
    const w = fighter.width;
    const h = fighter.height;
    const dir = fighter.facing;
    const cx = x + w / 2;
    const flash = fighter.attackFlash > 0;
    ctx.save();
    if (fighter.state === STATE.KO) {
      // Flat on the ground, stars circling.
      ctx.translate(cx, FIELD.groundY - 14);
      ctx.rotate(dir * 0.06);
      ctx.fillStyle = def.cloth;
      roundRect(ctx, -46, -22, 92, 26, 10);
      ctx.fill();
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(56 * dir, -12, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.main;
      ctx.beginPath();
      ctx.arc(56 * dir, -12, 13, 0, Math.PI);
      ctx.fill();
      for (let i = 0; i < 3; i += 1) {
        const a = t * 2 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath();
        ctx.arc(56 * dir + Math.cos(a) * 26, -34 + Math.sin(a) * 8, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const bob = fighter.state === STATE.IDLE ? Math.sin(t * 2.4 + fighter.id) * 2 : 0;
    const crouch = fighter.state === STATE.BLOCK ? 10 : 0;
    const lean = fighter.state === STATE.WALK ? dir * 6 : fighter.state === STATE.DASH ? dir * 14 : 0;
    // Local origin is the fighter's feet: y is the top, so translate to y + h.
    ctx.translate(cx + lean, y + h + bob + crouch);

    // A hit flash is a white glow at the chest, never a white-out: the fighter
    // must stay readable in the exact frame a hit lands.
    if (flash) {
      const glow = ctx.createRadialGradient(0, -70, 4, 0, -70, 70);
      glow.addColorStop(0, 'rgba(255,255,255,0.65)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-70, -140, 140, 140);
    }
    const body = def.main;
    const dark = def.dark;

    // Legs.
    ctx.strokeStyle = def.cloth;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    const stepSwing = fighter.state === STATE.WALK ? Math.sin(fighter.walkCycle * 0.45) * 12 : 0;
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(-10 + stepSwing, 0);
    ctx.moveTo(0, -58);
    ctx.lineTo(12 - stepSwing, 0);
    ctx.stroke();

    // Torso.
    ctx.fillStyle = body;
    roundRect(ctx, -20, -104, 40, 52, 12);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(-20, -62, 40, 8);

    // Head.
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(dir * 4, -118, 15, 0, Math.PI * 2);
    ctx.fill();

    if (def.id === 'layang') {
      // Wide-brim kite-seller hat and the kite on his back.
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath();
      ctx.ellipse(dir * 4, -128, 30, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c98f2e';
      ctx.beginPath();
      ctx.arc(dir * 4, -130, 12, Math.PI, 0);
      ctx.fill();
      // Kite diamond on the back.
      ctx.fillStyle = def.accent;
      ctx.save();
      ctx.translate(-dir * 26, -96);
      ctx.rotate(dir * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, -16); ctx.lineTo(11, 0); ctx.lineTo(0, 16); ctx.lineTo(-11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Chef's hat and apron.
      ctx.fillStyle = '#f2e3c6';
      ctx.beginPath();
      ctx.arc(dir * 2, -132, 12, 0, Math.PI * 2);
      ctx.arc(dir * 12, -130, 9, 0, Math.PI * 2);
      ctx.arc(dir * -8, -130, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(dir * 4 - 13, -132, 26, 8);
      ctx.fillStyle = '#f2e3c6';
      roundRect(ctx, -16, -100, 32, 40, 6);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(-16, -100, 32, 5);
    }

    // Arms and weapon, posed by state.
    const armY = -96;
    ctx.strokeStyle = def.skin;
    ctx.lineWidth = 9;
    const move = fighter.currentMove();
    if (fighter.state === STATE.ATTACK && move) {
      const data = move;
      const prog = fighter.moveFrame / (data.startup + data.active + data.recovery);
      const reach = fighter.move === 'light' ? 46 : fighter.move === 'heavy' ? 66 : 84;
      const ext = fighter.moveIsActive() ? reach : reach * Math.max(0.2, prog);
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(dir * ext, armY + 6);
      ctx.stroke();
      this.drawWeapon(ctx, fighter, dir * ext, armY + 6, dir);
    } else if (fighter.state === STATE.BLOCK) {
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(dir * 26, armY - 6);
      ctx.moveTo(0, armY + 8);
      ctx.lineTo(dir * 24, armY + 14);
      ctx.stroke();
      // Guard glow.
      ctx.strokeStyle = 'rgba(159,216,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dir * 30, armY + 4, 26, -1.2, 1.2);
      ctx.stroke();
    } else if (fighter.state === STATE.HIT) {
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(-dir * 22, armY - 22);
      ctx.moveTo(0, armY + 8);
      ctx.lineTo(-dir * 18, armY + 22);
      ctx.stroke();
    } else if (fighter.state === STATE.WIN) {
      // Winner's pose: one arm raised.
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(dir * 10, armY - 44);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, armY + 8);
      ctx.lineTo(dir * 20, armY + 16);
      ctx.stroke();
      this.drawWeapon(ctx, fighter, dir * 10, armY - 44, dir);
    } else {
      const swing = fighter.state === STATE.WALK ? Math.sin(fighter.walkCycle * 0.45) * 8 : Math.sin(t * 2.4 + fighter.id) * 3;
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(dir * 16 + swing, armY + 18);
      ctx.moveTo(0, armY + 8);
      ctx.lineTo(dir * 14 - swing, armY + 26);
      ctx.stroke();
      this.drawWeapon(ctx, fighter, dir * 16 + swing, armY + 18, dir);
    }
    ctx.restore();
  }

  drawWeapon(ctx, fighter, x, y, dir) {
    const def = fighter.def;
    ctx.save();
    ctx.translate(x, y);
    if (def.id === 'layang') {
      // Kite string whip: a line with a small kite at the end.
      ctx.strokeStyle = fighter.attackFlash > 0 ? '#ffffff' : def.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dir * 26, 8);
      ctx.stroke();
      ctx.fillStyle = fighter.attackFlash > 0 ? '#ffffff' : def.accent;
      ctx.beginPath();
      ctx.moveTo(dir * 26, -6); ctx.lineTo(dir * 38, 8); ctx.lineTo(dir * 26, 22); ctx.lineTo(dir * 14, 8);
      ctx.closePath();
      ctx.fill();
    } else {
      // Grill tongs.
      ctx.strokeStyle = fighter.attackFlash > 0 ? '#ffffff' : '#d8d2c4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dir * 30, -6);
      ctx.moveTo(0, 0);
      ctx.lineTo(dir * 30, 10);
      ctx.stroke();
      ctx.fillStyle = '#ff5d3a';
      ctx.beginPath();
      ctx.arc(dir * 34, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawParticles(ctx, match) {
    for (const p of match.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'dust') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha * 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.globalAlpha = 1;
      }
    }
    ctx.font = `bold 22px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    for (const f of match.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, match) {
    const p1 = match.p1;
    const p2 = match.p2;
    ctx.textAlign = 'left';
    // Health bars.
    ctx.fillStyle = PALETTE.hudBack;
    roundRect(ctx, 28, 22, 520, 30, 6);
    ctx.fill();
    roundRect(ctx, 732, 22, 520, 30, 6);
    ctx.fill();
    const hp1 = p1.health / 100;
    const hp2 = p2.health / 100;
    bar(ctx, 36, 28, 504, 18, hp1, hp1 > 0.3 ? '#ffcf5c' : '#ff3b30', 'rgba(0,0,0,0.4)');
    // Right bar drains from the right: draw the filled part right-aligned.
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(740, 28, 504, 18);
    ctx.fillStyle = hp2 > 0.3 ? '#ffcf5c' : '#ff3b30';
    ctx.fillRect(740 + 504 * (1 - hp2), 28, 504 * hp2, 18);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(740, 28, 504, 18);

    // Names + round pips.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT_DISPLAY}`;
    ctx.fillText(p1.def.name, 36, 74);
    ctx.textAlign = 'right';
    ctx.fillText(p2.def.name, 1244, 74);
    ctx.textAlign = 'left';
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(40 + i * 22, 88, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(1240 - i * 22, 88, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Timer.
    ctx.fillStyle = PALETTE.hudBack;
    ctx.beginPath();
    ctx.arc(640, 52, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudFrame;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(match.timerSeconds), 640, 63);

    // Meter bars.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('METER', 36, 668);
    ctx.textAlign = 'right';
    ctx.fillText('METER', 1244, 668);
    bar(ctx, 36, 676, 260, 12, p1.meter / 100, p1.meter >= 100 ? PALETTE.meterFull : PALETTE.meter, 'rgba(0,0,0,0.45)');
    bar(ctx, 984, 676, 260, 12, p2.meter / 100, p2.meter >= 100 ? PALETTE.meterFull : PALETTE.meter, 'rgba(0,0,0,0.45)');
    if (p1.meter >= 100) {
      ctx.fillStyle = PALETTE.meterFull;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('SPECIAL READY — H', 36, 706);
    }
    if (p2.meter >= 100) {
      ctx.fillStyle = PALETTE.meterFull;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('SPECIAL READY — /', 1244, 706);
    }

    // Move names under the meters.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${p1.def.lightName} (F) · ${p1.def.heavyName} (G)`, 36, 640);
    ctx.textAlign = 'right';
    ctx.fillText(`${p2.def.lightName} (,) · ${p2.def.heavyName} (.)`, 1244, 640);
  }

  drawBanner(ctx, match) {
    if (!match.banner) return;
    const show = match.phase === PHASE.INTRO || match.phase === PHASE.ROUND_END || match.phase === PHASE.MATCH_END
      || (match.phase === PHASE.FIGHT && match.phaseFrames < 40);
    if (!show) return;
    const big = match.phase === PHASE.ROUND_END || match.phase === PHASE.MATCH_END;
    ctx.save();
    ctx.textAlign = 'center';
    const scale = big ? 1 : 0.8;
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.font = `900 92px ${FONT_DISPLAY}`;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillText(match.banner, 4, 6);
    ctx.fillStyle = match.banner.includes('K.O.') ? PALETTE.ko : PALETTE.text;
    ctx.fillText(match.banner, 0, 0);
    if (match.bannerSub) {
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(match.bannerSub, 0, 48);
    }
    ctx.restore();
  }

  drawTitle(ctx, t, mode) {
    ctx.fillStyle = 'rgba(12,8,22,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 84px ${FONT_DISPLAY}`;
    ctx.fillText('DUSK MARKET', 640, 200);
    ctx.fillStyle = '#ffd23f';
    ctx.font = `900 84px ${FONT_DISPLAY}`;
    ctx.fillText('DUEL', 640, 290);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('Two fighters. One market. Best of three rounds.', 640, 336);
    ctx.fillText('LAYANG the kite seller  vs  BARA the satay cook', 640, 368);

    const buttons = [
      { key: '1', label: '2 PLAYERS', sub: 'same keyboard', mode: 'versus' },
      { key: '2', label: 'VS CPU', sub: 'you are Layang', mode: 'cpu' },
      { key: '3', label: 'DEMO', sub: 'watch the market fight', mode: 'demo' },
    ];
    for (let i = 0; i < buttons.length; i += 1) {
      const b = buttons[i];
      const x = 340 + i * 200;
      const y = 430;
      const hover = mode === b.mode;
      ctx.fillStyle = hover ? '#ffd23f' : 'rgba(23,16,31,0.85)';
      roundRect(ctx, x, y, 180, 76, 10);
      ctx.fill();
      ctx.strokeStyle = hover ? '#ffd23f' : PALETTE.hudFrame;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = hover ? '#17101f' : PALETTE.text;
      ctx.font = `bold 24px ${FONT_DISPLAY}`;
      ctx.fillText(b.label, x + 90, y + 34);
      ctx.fillStyle = hover ? '#17101f' : PALETTE.muted;
      ctx.font = `15px ${FONT}`;
      ctx.fillText(`[${b.key}] ${b.sub}`, x + 90, y + 58);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('P1: A/D move · W jump · S block · F light · G heavy · H special · Shift dash', 640, 570);
    ctx.fillText('P2: Arrows move/jump/block · , light · . heavy · / special · Shift dash', 640, 596);
    const blink = Math.sin(t * 4) > 0 ? 1 : 0.25;
    ctx.globalAlpha = blink;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press 1, 2 or 3 — or click a button', 640, 648);
    ctx.globalAlpha = 1;
  }

  drawSelectHint(ctx) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(12,8,22,0.6)';
    ctx.fillRect(0, 640, FIELD.width, 80);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Block by holding away from your opponent. Meter fills as you land hits — full meter unlocks your special.', 640, 672);
    ctx.fillText('First to win 2 rounds takes the market.', 640, 698);
  }

  /** The scene alone: stage, fighters and particles, no HUD or banners. */
  drawScene(ctx, match, t) {
    ctx.save();
    if (match.shake > 0) {
      const s = match.shake;
      ctx.translate((Math.sin(t * 91) * s) / 2, (Math.cos(t * 113) * s) / 2);
    }
    this.drawStage(ctx, match, t);
    this.drawFighter(ctx, match.p1, t);
    this.drawFighter(ctx, match.p2, t);
    this.drawParticles(ctx, match);
    ctx.restore();
  }

  /** Draw one frame of the match. `t` is seconds of match time (deterministic). */
  drawMatch(ctx, match, t) {
    this.drawScene(ctx, match, t);
    this.drawHud(ctx, match);
    this.drawBanner(ctx, match);
    if (match.phase === PHASE.FIGHT && match.phaseFrames < 120 && !match.shotStaged) this.drawSelectHint(ctx);
  }

  /** The title screen's backdrop: the live market fight, without any HUD. */
  drawTitleScene(ctx, match, t) {
    this.drawScene(ctx, match, t);
  }
}
