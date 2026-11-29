// config.js — every tunable number of EMBER CLASH in one place.
// Fighters, moves, rounds and the stage. Nothing here draws or listens.

export const GAME_TITLE = 'EMBER CLASH';
export const GAME_SUBTITLE = 'Duel of the Twin Flames — a two-player fighting game';

export const ROUND_TIME = 60;        // seconds on the clock each round
export const ROUNDS_TO_WIN = 2;      // first to 2 round wins takes the match
export const GRAVITY = 2600;         // px / s^2
export const WALK_SPEED = 340;       // px / s
export const JUMP_SPEED = 980;       // px / s
export const MAX_HP = 100;
export const SPECIAL_COST = 50;      // meter (0-100) spent on a special
export const METER_ON_HIT = 12;      // meter gained when you land a hit
export const METER_ON_BLOCK = 5;

// A move is: startup frames, active frames, recovery frames, reach in px,
// damage, knockback, and how long the hit freezes both fighters (hitstop).
export const MOVES = {
  punch: { startup: 0.06, active: 0.08, recovery: 0.14, reach: 78,  damage: 6,  knock: 160, hitstop: 0.05 },
  kick:  { startup: 0.11, active: 0.10, recovery: 0.22, reach: 118, damage: 10, knock: 300, hitstop: 0.08 },
  special: { startup: 0.16, active: 0.10, recovery: 0.30, reach: 0, damage: 14, knock: 420, hitstop: 0.10 },
};

export const PROJECTILE_SPEED = 620; // px / s for fireball / ice shard
export const PROJECTILE_DAMAGE = 14;

// Two original fighters. Same skeleton, different silhouette, colour,
// reach and speed — a match-up you can learn.
export const FIGHTERS = {
  pyra: {
    name: 'PYRA', title: 'Ember Brawler',
    skin: '#ff7a2f', dark: '#c22e12', light: '#ffd23e', accent: '#ff4d00',
    height: 168, width: 62, walk: 330, jump: 960, punchReach: 82, kickReach: 122,
    punchDamage: 7, kickDamage: 11, specialName: 'INFERNO BOLT', specialColor: '#ff6a00',
  },
  azura: {
    name: 'AZURA', title: 'Frost Duelist',
    skin: '#37b6ff', dark: '#0b5fa8', light: '#bfefff', accent: '#00e5ff',
    height: 158, width: 52, walk: 365, jump: 1010, punchReach: 74, kickReach: 132,
    punchDamage: 6, kickDamage: 10, specialName: 'GLACIER SHARD', specialColor: '#4dd8ff',
  },
};

// Keyboard map. P1 left side, P2 right side, one shared keyboard.
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
        punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
        punch: 'KeyK', kick: 'KeyL', special: 'Semicolon' },
};
