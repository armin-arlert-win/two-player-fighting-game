// shots.js — deterministic screenshot staging for the maker.
// ?shot=fight  — mid-round brawl: both fighters close, Azura hurt, a fresh
//                hit spark bursting between them (the cover).
// ?shot=clash — both specials in the air at once, projectiles crossing.
// ?shot=ko    — the round is over: PYRA wins, AZURA down, K.O. banner.
// No randomness: the same URL always renders the same frame, so the
// screenshots are reproducible renders of the game's own code.

import { MOVES } from './config.js';

export function applyShot(game, shot) {
  const { p1, p2, fx } = game;
  game.frozen = true; // one still frame: no timers, no fighter drift
  // Pre-age the sparks so they read as a burst, not a single dot.
  const ageSparks = () => { for (let i = 0; i < 4; i++) fx.update(0.05, 1200, 600); };
  if (shot === 'fight') {
    game.phase = 'fight';
    game.timeLeft = 42;
    game.round = 1;
    p1.reset(game.arena.left + game.arena.width * 0.42, game.groundY, game.scale);
    p2.reset(game.arena.left + game.arena.width * 0.58, game.groundY, game.scale);
    p2.hp = 62; p1.hp = 88;
    p1.meter = 64; p2.meter = 38;
    p2.state = 'hit'; p2.stateT = 0.05; p2.flash = 0; // hit pose, but keep
    // Azura blue: a frozen white flash would read as a third, white fighter.
    p1.startAttack('punch');
    p1.attackT = MOVES.punch.startup + 0.02;
    fx.burst(p2.x - p2.w * 0.4, p2.y - p2.h * 0.6, '#ffd23e', 20, 320);
    fx.floatText(p2.x, p2.y - p2.h * 0.85, '-7', '#ffd23e');
    ageSparks();
  } else if (shot === 'clash') {
    game.phase = 'fight';
    game.timeLeft = 31;
    game.round = 2;
    p1.roundsWon = 1;
    p1.reset(game.arena.left + game.arena.width * 0.30, game.groundY, game.scale);
    p2.reset(game.arena.left + game.arena.width * 0.70, game.groundY, game.scale);
    p1.hp = 74; p2.hp = 71;
    p1.meter = 12; p2.meter = 8;
    p1.startAttack('special');
    p1.attackT = MOVES.special.startup + MOVES.special.active + 0.01;
    p2.startAttack('special');
    p2.attackT = MOVES.special.startup + MOVES.special.active + 0.01;
    // The two projectiles, already in the air and about to cross.
    game.combat.projectiles.push(
      { x: p1.x + 150 * game.scale, y: p1.y - p1.h * 0.6, vx: 620 * game.scale, owner: p1, color: p1.def.specialColor, name: p1.def.specialName },
      { x: p2.x - 150 * game.scale, y: p2.y - p2.h * 0.6, vx: -620 * game.scale, owner: p2, color: p2.def.specialColor, name: p2.def.specialName },
    );
    fx.burst(p1.x + 60 * game.scale, p1.y - p1.h * 0.6, p1.def.specialColor, 8, 160);
    fx.burst(p2.x - 60 * game.scale, p2.y - p2.h * 0.6, p2.def.specialColor, 8, 160);
    ageSparks();
  } else if (shot === 'ko') {
    game.phase = 'roundEnd';
    game.timeLeft = 17;
    game.round = 2;
    p1.roundsWon = 2;
    p1.reset(game.arena.left + game.arena.width * 0.44, game.groundY, game.scale);
    p2.reset(game.arena.left + game.arena.width * 0.60, game.groundY, game.scale);
    p1.hp = 53; p2.hp = 0;
    p1.meter = 80; p2.meter = 20;
    p2.state = 'ko'; p2.stateT = 0.4;
    p1.winPose();
    game.banner = 'K.O.!';
    game.bannerSub = 'PYRA WINS THE MATCH';
    fx.burst(p2.x, p2.y - p2.h * 0.4, '#ffd23e', 26, 380);
    fx.burst(p2.x, p2.y - p2.h * 0.4, '#ff5a1f', 14, 240);
    ageSparks();
  }
}
