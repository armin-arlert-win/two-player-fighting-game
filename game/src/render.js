// render.js — everything the eye sees: the Ember Temple stage, the two
// fighters (drawn as vector characters, distinct in silhouette and colour),
// the HUD and the round banners. All layout is proportional to the canvas
// so the game reads at any window size.

import { GAME_TITLE, GAME_SUBTITLE } from './config.js';

export function drawScene(ctx, w, h, game) {
  drawStage(ctx, w, h, game.groundY);
  // Far fighter first so the near one overlaps.
  const order = game.p1.x < game.p2.x ? [game.p1, game.p2] : [game.p2, game.p1];
  for (const f of order) drawFighter(ctx, f);
  drawProjectiles(ctx, game.combat.projectiles);
  // Sparks and floating damage text last, so a hit reads over the fighters.
  game.fx.draw(ctx);
  drawHUD(ctx, w, h, game);
  drawBanner(ctx, w, h, game);
}

function drawStage(ctx, w, h, groundY) {
  // Dusk sky: deep violet up top, ember orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.55, '#5b2350');
  sky.addColorStop(0.85, '#c65a2e');
  sky.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY + 2);

  // Sun, low and huge.
  const sunR = h * 0.11;
  const sun = ctx.createRadialGradient(w * 0.5, groundY - h * 0.16, 4, w * 0.5, groundY - h * 0.16, sunR * 2.2);
  sun.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 170, 80, 0.75)');
  sun.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(w * 0.5 - sunR * 2.2, groundY - h * 0.16 - sunR * 2.2, sunR * 4.4, sunR * 4.4);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(w * 0.5, groundY - h * 0.16, sunR, 0, Math.PI * 2); ctx.fill();

  // Mountain ridges, two layers.
  ridge(ctx, w, groundY, h * 0.30, '#3a1c4d');
  ridge(ctx, w, groundY, h * 0.16, '#2a1338');

  // Temple pillars with torches at both edges.
  pillar(ctx, w * 0.045, groundY, h * 0.42, w * 0.028);
  pillar(ctx, w * 0.955, groundY, h * 0.42, w * 0.028);
  torch(ctx, w * 0.045, groundY - h * 0.44, h);
  torch(ctx, w * 0.955, groundY - h * 0.44, h);

  // Stone floor with lava cracks glowing between the slabs.
  const floor = ctx.createLinearGradient(0, groundY, 0, h);
  floor.addColorStop(0, '#4a2c22');
  floor.addColorStop(0.25, '#33201a');
  floor.addColorStop(1, '#170d0b');
  ctx.fillStyle = floor;
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = 'rgba(255, 110, 30, 0.85)';
  ctx.lineWidth = Math.max(2, h * 0.006);
  ctx.beginPath();
  for (const fx of [0.18, 0.38, 0.62, 0.82]) {
    const x0 = w * fx;
    ctx.moveTo(x0, groundY + 4);
    ctx.lineTo(x0 + w * 0.02, groundY + (h - groundY) * 0.45);
    ctx.lineTo(x0 - w * 0.015, h - 6);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 190, 90, 0.16)';
  ctx.fillRect(0, groundY, w, 3);
}

function ridge(ctx, w, groundY, height, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  const peaks = [0.12, 0.3, 0.52, 0.74, 0.9];
  for (let i = 0; i <= 10; i++) {
    const x = (w / 10) * i;
    const peak = peaks[i % peaks.length];
    const y = groundY - height * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.7 + peak * 9)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();
}

function pillar(ctx, x, groundY, height, width) {
  ctx.fillStyle = '#241428';
  ctx.fillRect(x - width / 2, groundY - height, width, height);
  ctx.fillStyle = '#3d2140';
  ctx.fillRect(x - width * 0.75, groundY - height - 8, width * 1.5, 10);
  ctx.fillRect(x - width * 0.75, groundY - 10, width * 1.5, 10);
  ctx.fillStyle = 'rgba(255, 170, 90, 0.12)';
  ctx.fillRect(x - width / 2, groundY - height, 3, height);
}

function torch(ctx, x, y, h) {
  const flick = 0.75 + Math.random() * 0.25;
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x - 3, y, 6, h * 0.05);
  const flame = ctx.createRadialGradient(x, y - 8, 1, x, y - 8, 18 * flick);
  flame.addColorStop(0, 'rgba(255, 240, 160, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 140, 40, 0.8)');
  flame.addColorStop(1, 'rgba(255, 80, 10, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.arc(x, y - 8, 18 * flick, 0, Math.PI * 2); ctx.fill();
}

// ---- fighters -----------------------------------------------------------

function drawFighter(ctx, f) {
  const s = f.scale;
  const x = f.x;
  const feet = f.y;
  const hgt = f.h;
  const dir = f.facing;
  const d = f.def;
  const crouch = f.state === 'crouch' || f.state === 'block';
  const bodyH = crouch ? hgt * 0.72 : hgt;
  const top = feet - bodyH;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, feet + 4 * s, f.w * 0.62, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, feet);
  if (f.state === 'down' || f.state === 'ko') ctx.rotate(dir * Math.PI * 0.5 * 0.92);
  if (f.state === 'hit') ctx.translate(-dir * 6 * s, 0);
  const flash = f.flash > 0;
  const skin = flash ? '#ffffff' : d.skin;
  const dark = flash ? '#eeeeee' : d.dark;
  const light = flash ? '#ffffff' : d.light;

  const bob = f.state === 'idle' || f.state === 'walk' ? Math.sin(performance.now() / 280 + (f.side === 'p1' ? 0 : 2)) * 2 * s : 0;
  const legH = bodyH * 0.34;
  const torsoH = bodyH * 0.38;
  const headR = bodyH * 0.15;
  const hipY = -legH;
  const shoulderY = hipY - torsoH;

  // Legs: a wide fighting stance, hip to feet, so the fighter stands on
  // the floor instead of floating on stubs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 10 * s;
  ctx.lineCap = 'round';
  const stance = d.name === 'PYRA' ? 17 : 12;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-stance * s, -3 * s);
  ctx.moveTo(0, hipY);
  ctx.lineTo(stance * s, -3 * s);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(-stance * s, -3 * s, 9 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(stance * s, -3 * s, 9 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();

  // Torso.
  ctx.fillStyle = skin;
  roundRect(ctx, -f.w * 0.32, shoulderY + bob, f.w * 0.64, torsoH, 8 * s);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-f.w * 0.32, hipY - 6 * s + bob, f.w * 0.64, 6 * s);

  // Back arm (guard).
  const guardY = shoulderY + torsoH * 0.3 + bob;
  ctx.strokeStyle = skin;
  ctx.lineWidth = 8 * s;
  ctx.beginPath();
  ctx.moveTo(-dir * f.w * 0.2, guardY);
  ctx.lineTo(-dir * f.w * 0.42, guardY - 6 * s);
  ctx.stroke();

  // Front arm: extended on punch/kick, guard otherwise.
  const phase = f.attackPhase();
  let fistX = dir * f.w * 0.42;
  let fistY = guardY - 4 * s;
  if (f.attack === 'punch' && phase) {
    const ext = phase === 'active' ? 1 : phase === 'startup' ? 0.25 : 0.55;
    fistX = dir * (f.w * 0.42 + (f.def.punchReach * 0.62) * ext);
    fistY = guardY - 8 * s;
  }
  if (f.attack === 'special' && phase) {
    fistX = dir * f.w * 0.55; fistY = guardY - 16 * s;
    ctx.fillStyle = d.specialColor;
    ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(fistX, fistY, (phase === 'active' ? 16 : 9) * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = skin;
  ctx.beginPath();
  ctx.moveTo(dir * f.w * 0.2, guardY);
  ctx.lineTo(fistX, fistY);
  ctx.stroke();
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(fistX, fistY, 7 * s, 0, Math.PI * 2); ctx.fill();

  // Kick leg extended.
  if (f.attack === 'kick' && phase) {
    const ext = phase === 'active' ? 1 : phase === 'startup' ? 0.2 : 0.5;
    const footX = dir * (f.w * 0.5 + f.def.kickReach * 0.7 * ext);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.moveTo(0, hipY * 0.5);
    ctx.lineTo(footX, hipY * 0.5 - 14 * s);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.arc(footX, hipY * 0.5 - 14 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  }

  // Head with crest: flame mohawk for Pyra, ice fin for Azura.
  const headY = shoulderY - headR + bob;
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, headY, headR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.accent;
  if (d.name === 'PYRA') {
    ctx.beginPath();
    ctx.moveTo(-headR * 0.7, headY - headR * 0.5);
    ctx.lineTo(0, headY - headR * 1.9);
    ctx.lineTo(headR * 0.8, headY - headR * 0.4);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-headR * 0.4, headY - headR * 0.6);
    ctx.lineTo(dir * headR * 1.5, headY - headR * 0.7);
    ctx.lineTo(-headR * 0.2, headY - headR * 0.1);
    ctx.closePath(); ctx.fill();
  }
  // Eye, always looking at the opponent.
  ctx.fillStyle = '#101018';
  ctx.beginPath(); ctx.arc(dir * headR * 0.4, headY - headR * 0.1, 2.6 * s, 0, Math.PI * 2); ctx.fill();

  // Block shield shimmer.
  if (f.state === 'block') {
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.9)';
    ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(dir * f.w * 0.55, -bodyH * 0.55, bodyH * 0.42, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
  }
  // Win pose: fist raised.
  if (f.state === 'win') {
    ctx.strokeStyle = skin;
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(dir * f.w * 0.2, guardY);
    ctx.lineTo(dir * f.w * 0.3, shoulderY - headR * 1.6 + bob);
    ctx.stroke();
  }
  ctx.restore();

  // Name tag under the fighter.
  ctx.font = `bold ${Math.round(13 * s + 6)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const label = d.name;
  const lw = ctx.measureText(label).width + 16;
  roundRect(ctx, x - lw / 2, feet + 10 * s, lw, 20 * s + 4, 6);
  ctx.fill();
  ctx.fillStyle = d.light;
  ctx.fillText(label, x, feet + 10 * s + 15 * s + 2);
}

function drawProjectiles(ctx, list) {
  for (const p of list) {
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- HUD ---------------------------------------------------------------

function drawHUD(ctx, w, h, game) {
  const pad = w * 0.03;
  const barW = w * 0.36;
  const barH = Math.max(16, h * 0.032);
  const top = h * 0.035;
  const mid = w / 2;

  bar(ctx, pad, top, barW, barH, game.p1.hp / 100, '#ffcf3f', '#ff5a1f', false);
  bar(ctx, w - pad - barW, top, barW, barH, game.p2.hp / 100, '#ffcf3f', '#ff5a1f', true);
  // Health bar frames.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad - 2, top - 2, barW + 4, barH + 4);
  ctx.strokeRect(w - pad - barW - 2, top - 2, barW + 4, barH + 4);

  // Names + titles above the bars.
  ctx.font = `bold ${Math.round(h * 0.026)}px Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('P1 · PYRA — Ember Brawler', pad, top - 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fdcff';
  ctx.fillText('AZURA — Frost Duelist · P2', w - pad, top - 8);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    pip(ctx, pad + i * 22, top + barH + 12, i < game.p1.roundsWon, '#ffd23e');
    pip(ctx, w - pad - i * 22, top + barH + 12, i < game.p2.roundsWon, '#8fdcff');
  }

  // Timer in a round medallion.
  ctx.fillStyle = '#1d0f24';
  ctx.beginPath(); ctx.arc(mid, top + barH / 2, barH * 1.05, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${Math.round(barH * 0.95)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), mid, top + barH / 2 + barH * 0.33);

  // Super meters under the health bars.
  meter(ctx, pad, top + barH + 26, barW * 0.7, 8, game.p1.meter / 100, '#ff7a2f');
  meter(ctx, w - pad - barW * 0.7, top + barH + 26, barW * 0.7, 8, game.p2.meter / 100, '#37b6ff');
  ctx.font = `${Math.round(h * 0.018)}px Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(game.p1.meter >= 50 ? 'SPECIAL READY  [H]' : 'SPECIAL [H] — needs 50 meter', pad, top + barH + 48);
  ctx.textAlign = 'right';
  ctx.fillText(game.p2.meter >= 50 ? 'SPECIAL READY  [;]' : 'SPECIAL [;] — needs 50 meter', w - pad, top + barH + 48);

  // Round label + controls footer.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `bold ${Math.round(h * 0.024)}px Arial, sans-serif`;
  ctx.fillText(`ROUND ${game.round} — FIRST TO ${game.roundsToWin}`, mid, top + barH + 34);
  ctx.font = `${Math.round(h * 0.019)}px Arial, sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('P1: A/D move · W jump · S crouch · F punch · G kick · H special · hold away to block', mid, h - 14);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ crouch · K punch · L kick · ; special · hold away to block', mid, h - 34);
}

function bar(ctx, x, y, w, h, frac, good, low, flip) {
  ctx.fillStyle = '#2a0e14';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, good);
  grad.addColorStop(1, frac > 0.3 ? '#7dff5e' : low);
  ctx.fillStyle = grad;
  const fw = Math.max(0, w * frac);
  ctx.fillRect(flip ? x + w - fw : x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, h * 0.35);
}

function meter(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * frac, h);
}

function pip(ctx, x, y, won, color) {
  ctx.fillStyle = won ? color : 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
}

// ---- banners -----------------------------------------------------------

function drawBanner(ctx, w, h, game) {
  const cx = w / 2;
  const cy = h * 0.42;
  ctx.textAlign = 'center';
  if (game.phase === 'title') {
    ctx.fillStyle = 'rgba(10, 4, 12, 0.55)';
    ctx.fillRect(0, h * 0.2, w, h * 0.48);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold ${Math.round(h * 0.13)}px Arial, sans-serif`;
    ctx.fillText(GAME_TITLE, cx, h * 0.36);
    ctx.fillStyle = '#ff9a3d';
    ctx.font = `bold ${Math.round(h * 0.032)}px Arial, sans-serif`;
    ctx.fillText(GAME_SUBTITLE, cx, h * 0.415);
    ctx.fillStyle = '#fff';
    ctx.font = `${Math.round(h * 0.026)}px Arial, sans-serif`;
    ctx.fillText('PYRA  vs  AZURA — best of 3 rounds, 60 seconds each', cx, h * 0.50);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold ${Math.round(h * 0.03)}px Arial, sans-serif`;
    ctx.fillText('PRESS ENTER TO FIGHT', cx, h * 0.60);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `${Math.round(h * 0.021)}px Arial, sans-serif`;
    ctx.fillText('P1: A/D + W/S + F punch · G kick · H special      P2: Arrows + K punch · L kick · ; special', cx, h * 0.65);
  } else if (game.phase === 'intro') {
    bigText(ctx, `ROUND ${game.round}`, cx, cy, '#ffd23e', h * 0.11);
  } else if (game.phase === 'fight-call') {
    bigText(ctx, 'FIGHT!', cx, cy, '#ff5a1f', h * 0.13);
  } else if (game.phase === 'roundEnd') {
    bigText(ctx, game.banner, cx, cy, '#ffd23e', h * 0.12);
    ctx.fillStyle = '#fff';
    ctx.font = `${Math.round(h * 0.028)}px Arial, sans-serif`;
    ctx.fillText(game.bannerSub || '', cx, cy + h * 0.07);
  } else if (game.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(10, 4, 12, 0.6)';
    ctx.fillRect(0, h * 0.18, w, h * 0.5);
    bigText(ctx, game.banner, cx, h * 0.34, '#ffd23e', h * 0.12);
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${Math.round(h * 0.032)}px Arial, sans-serif`;
    ctx.fillText(game.bannerSub || '', cx, h * 0.44);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `${Math.round(h * 0.026)}px Arial, sans-serif`;
    ctx.fillText('PRESS ENTER FOR A REMATCH', cx, h * 0.58);
  }
}

function bigText(ctx, text, x, y, color, size) {
  ctx.font = `bold ${Math.round(size)}px Arial, sans-serif`;
  ctx.lineWidth = Math.max(4, size * 0.08);
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
