// main.js — EMBER CLASH entry point: the loop, the match state machine,
// and the wiring between input, fighters, combat and render.
// Phases: title -> intro ("ROUND n") -> fight-call ("FIGHT!") -> fight ->
// roundEnd -> (next round | matchEnd). First to 2 round wins takes it.

import { FIGHTERS, ROUND_TIME, ROUNDS_TO_WIN } from './config.js';
import { Fighter } from './fighter.js';
import { Combat, Shake } from './combat.js';
import { Effects } from './particles.js';
import { drawScene } from './render.js';
import { installKeyboard, readPlayer, anyKeyPressed, keyPressed, endFrameInput } from './input.js';
import { unlockAudio, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  phase: 'title',        // title | intro | fight-call | fight | roundEnd | matchEnd
  phaseT: 0,
  round: 1,
  roundsToWin: ROUNDS_TO_WIN,
  timeLeft: ROUND_TIME,
  banner: '',
  bannerSub: '',
  groundY: 0,
  scale: 1,
  arena: { left: 0, right: 0, width: 0 },
  p1: null,
  p2: null,
  combat: new Combat(),
  fx: new Effects(),
  shake: new Shake(),
  frozen: false, // screenshot staging (?shot=): render one frozen frame
};

function resize() {
  const oldGroundY = game.groundY;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  game.scale = Math.max(0.6, canvas.width / 960);
  game.groundY = Math.round(canvas.height * 0.78);
  game.arena = { left: canvas.width * 0.06, right: canvas.width * 0.94, width: canvas.width * 0.88 };
  if (game.p1) {
    game.p1.groundY = game.groundY; game.p1.scale = game.scale;
    game.p1.width = game.p1.def.width * game.scale; game.p1.height = game.p1.def.height * game.scale;
    game.p2.groundY = game.groundY; game.p2.scale = game.scale;
    game.p2.width = game.p2.def.width * game.scale; game.p2.height = game.p2.def.height * game.scale;
    // The floor moved: shift the fighters by the same delta, or a resize
    // leaves them floating above the stage (seen in the first screenshots).
    // Checking onGround here would fail — it is measured against the new
    // floor, under which the fighter now counts as airborne.
    const dy = game.groundY - oldGroundY;
    game.p1.y += dy;
    game.p2.y += dy;
  }
  game.fx.seedEmbers(canvas.width, game.groundY);
}

function newFighters() {
  game.p1 = new Fighter(FIGHTERS.pyra, 'p1', game.arena.left + game.arena.width * 0.32, game.groundY, game.scale);
  game.p2 = new Fighter(FIGHTERS.azura, 'p2', game.arena.left + game.arena.width * 0.68, game.groundY, game.scale);
}

function startRound() {
  game.combat.reset();
  game.fx.reset();
  game.p1.reset(game.arena.left + game.arena.width * 0.32, game.groundY, game.scale);
  game.p2.reset(game.arena.left + game.arena.width * 0.68, game.groundY, game.scale);
  game.timeLeft = ROUND_TIME;
  game.phase = 'intro';
  game.phaseT = 0;
  sfx.bell();
}

function startMatch() {
  game.round = 1;
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  startRound();
}

function endRound(winner) {
  const loser = winner === game.p1 ? game.p2 : game.p1;
  winner.roundsWon += 1;
  winner.winPose();
  loser.downPose();
  game.combat.reset();
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    game.phase = 'matchEnd';
    game.banner = `${winner.def.name} WINS!`;
    game.bannerSub = `Match ${winner.roundsWon} — ${loser.roundsWon} · ${winner.def.name} takes the Ember Crown`;
    sfx.win();
  } else {
    game.phase = 'roundEnd';
    game.banner = winner.hp <= 0 ? 'DOUBLE K.O.!' : 'K.O.!';
    if (game.timeLeft <= 0) game.banner = 'TIME UP!';
    game.bannerSub = `${winner.def.name} takes Round ${game.round}`;
    sfx.ko();
  }
  game.phaseT = 0;
}

function decideTimeoutWinner() {
  if (game.p1.hp === game.p2.hp) return null;
  return game.p1.hp > game.p2.hp ? game.p1 : game.p2;
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) game.phaseT += dt;
  unlockAudio();

  if (!game.frozen) {
  if (game.phase === 'title') {
    if (anyKeyPressed() || keyPressed('Enter')) startMatch();
  } else if (game.phase === 'intro') {
    if (game.phaseT > 1.1) { game.phase = 'fight-call'; game.phaseT = 0; sfx.bell(); }
  } else if (game.phase === 'fight-call') {
    if (game.phaseT > 0.55) { game.phase = 'fight'; game.phaseT = 0; }
  } else if (game.phase === 'fight') {
    game.timeLeft -= dt;
    if (game.combat.hitstop > 0) {
      game.combat.hitstop -= dt;
    } else {
      const in1 = readPlayer('p1');
      const in2 = readPlayer('p2');
      game.p1.update(dt, in1, game.p2, game.arena);
      game.p2.update(dt, in2, game.p1, game.arena);
      game.combat.resolve(game.p1, game.p2, game.fx, game.shake, dt);
    }
    game.shake.update(dt);
    // Push fighters apart if they overlap.
    const minGap = (game.p1.w + game.p2.w) / 2 + 6;
    const gap = Math.abs(game.p2.x - game.p1.x);
    if (gap < minGap) {
      const push = (minGap - gap) / 2;
      const dir = game.p2.x >= game.p1.x ? 1 : -1;
      game.p1.x = Math.max(game.arena.left + 30, game.p1.x - push * dir);
      game.p2.x = Math.min(game.arena.right - 30, game.p2.x + push * dir);
    }
    if (game.p1.hp <= 0 || game.p2.hp <= 0) {
      endRound(game.p1.hp <= 0 ? game.p2 : game.p1);
    } else if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      const winner = decideTimeoutWinner();
      if (winner) endRound(winner);
      else { game.phase = 'roundEnd'; game.banner = 'DRAW!'; game.bannerSub = 'No one takes the round'; game.phaseT = 0; }
    }
  } else if (game.phase === 'roundEnd') {
    if (game.phaseT > 2.2) {
      game.round += 1;
      startRound();
    }
  } else if (game.phase === 'matchEnd') {
    if (anyKeyPressed() && game.phaseT > 1) startMatch();
  }

  } // end !frozen

  if (!game.frozen) game.fx.update(dt, canvas.width, game.groundY);
  const off = game.shake.offset();
  ctx.save();
  ctx.translate(off.x, off.y);
  drawScene(ctx, canvas.width, canvas.height, game);
  ctx.restore();
  endFrameInput();
  requestAnimationFrame(frame);
}

// ---- boot ---------------------------------------------------------------
installKeyboard();
window.addEventListener('resize', resize);
resize();
newFighters();
game.fx.seedEmbers(canvas.width, game.groundY);

// Deterministic screenshot staging: ?shot=fight | clash | ko
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(game, shot);
requestAnimationFrame(frame);
