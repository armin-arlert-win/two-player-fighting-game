// fighter.js — one fighter: body, physics, states and attacks.
// A fighter is a small state machine: idle, walk, jump, crouch, block,
// attack (startup -> active -> recovery), hit, down, ko, win. Combat
// resolution lives in combat.js; this file only moves and swings.

import { GRAVITY, MOVES, SPECIAL_COST, MAX_HP } from './config.js';

export class Fighter {
  constructor(def, side, x, groundY, scale) {
    this.def = def;                 // FIGHTERS.pyra / .azura
    this.side = side;               // 'p1' | 'p2'
    this.scale = scale;             // px per logical unit (arena width / 960)
    this.x = x;
    this.y = groundY;               // feet y
    this.groundY = groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 'p1' ? 1 : -1;
    this.hp = MAX_HP;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;                // seconds in current state
    this.attack = null;             // active move key
    this.attackT = 0;
    this.attackHit = false;         // already connected this swing
    this.blocking = false;
    this.roundsWon = 0;
    this.flash = 0;                 // white hit-flash timer
    this.width = def.width * scale;
    this.height = def.height * scale;
  }

  get w() { return this.width; }
  get h() { return this.height; }
  get onGround() { return this.y >= this.groundY - 0.5; }
  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'down' || this.state === 'ko'; }

  reset(x, groundY, scale) {
    this.x = x; this.y = groundY; this.groundY = groundY; this.scale = scale;
    this.vx = 0; this.vy = 0; this.hp = MAX_HP; this.meter = 0;
    this.state = 'idle'; this.stateT = 0; this.attack = null; this.flash = 0;
    this.facing = this.side === 'p1' ? 1 : -1;
    this.width = this.def.width * scale; this.height = this.def.height * scale;
  }

  startAttack(kind) {
    if (kind === 'special' && this.meter < SPECIAL_COST) return false;
    if (kind === 'special') this.meter -= SPECIAL_COST;
    this.attack = kind;
    this.attackT = 0;
    this.attackHit = false;
    this.state = 'attack';
    this.stateT = 0;
    this.vx = 0;
    return true;
  }

  // Current move's phase: 'startup' | 'active' | 'recovery' | null.
  attackPhase() {
    if (this.state !== 'attack' || !this.attack) return null;
    const m = MOVES[this.attack];
    if (this.attackT < m.startup) return 'startup';
    if (this.attackT < m.startup + m.active) return 'active';
    return 'recovery';
  }

  // Reach of the current swing in px, 0 when no limb is out.
  attackReach() {
    if (this.attackPhase() !== 'active') return 0;
    const reach = this.attack === 'punch' ? this.def.punchReach
      : this.attack === 'kick' ? this.def.kickReach : 0;
    return reach * this.scale;
  }

  attackDamage() {
    if (!this.attack) return 0;
    if (this.attack === 'punch') return this.def.punchDamage;
    if (this.attack === 'kick') return this.def.kickDamage;
    return MOVES.special.damage;
  }

  takeHit(damage, knock, blocked) {
    if (this.state === 'ko' || this.state === 'down') return;
    if (blocked) {
      this.hp = Math.max(0, this.hp - Math.ceil(damage * 0.15)); // chip damage
      this.meter = Math.min(100, this.meter + 5);
      this.vx = -knock * 0.4 * this.facing; // pushed away from the attacker
      this.state = 'hit'; this.stateT = 0; this.flash = 0.06;
      return;
    }
    this.hp = Math.max(0, this.hp - damage);
    this.vx = -knock * this.facing;
    this.flash = 0.12;
    if (this.hp <= 0) { this.state = 'ko'; this.stateT = 0; }
    else { this.state = 'hit'; this.stateT = 0; }
  }

  update(dt, input, opponent, arena) {
    this.stateT += dt;
    if (this.flash > 0) this.flash -= dt;
    // Always face the opponent.
    this.facing = opponent.x >= this.x ? 1 : -1;

    if (this.state === 'ko' || this.state === 'down') {
      this.vx *= 0.86;
      this.x += this.vx * dt;
      this.x = clampX(this.x, arena);
      return;
    }

    if (this.state === 'hit') {
      this.vx *= 0.82;
      this.x += this.vx * dt;
      this.x = clampX(this.x, arena);
      if (this.stateT > 0.28) { this.state = 'idle'; this.stateT = 0; }
      return;
    }

    if (this.state === 'attack') {
      this.attackT += dt;
      const m = MOVES[this.attack];
      if (this.attackT >= m.startup + m.active + m.recovery) {
        this.attack = null; this.state = 'idle'; this.stateT = 0;
      }
      // Small forward lunge on a kick's active frames.
      if (this.attack === 'kick' && this.attackPhase() === 'active') {
        this.x += this.facing * 60 * this.scale * dt;
        this.x = clampX(this.x, arena);
      }
      return;
    }

    // Free states: idle / walk / jump / crouch.
    const away = this.facing === 1 ? input.left : input.right; // hold away = block
    this.blocking = away && this.onGround && !input.crouch;
    if (this.blocking) {
      this.state = 'block'; this.vx = 0;
    } else if (!this.onGround) {
      this.state = 'jump';
    } else if (input.crouch) {
      this.state = 'crouch'; this.vx = 0;
    } else if (input.left || input.right) {
      const dir = input.left ? -1 : 1;
      this.vx = dir * this.def.walk * this.scale;
      this.x += this.vx * dt;
      this.x = clampX(this.x, arena);
      this.state = 'walk';
    } else {
      this.state = 'idle'; this.vx = 0;
    }

    if (input.jump && this.onGround) {
      this.vy = -this.def.jump * this.scale;
      this.state = 'jump';
    }
    if (input.punch) this.startAttack('punch');
    else if (input.kick) this.startAttack('kick');
    else if (input.special) this.startAttack('special');

    // Vertical physics.
    if (!this.onGround || this.vy < 0) {
      this.vy += GRAVITY * this.scale * dt;
      this.y += this.vy * dt;
      if (this.y >= this.groundY) { this.y = this.groundY; this.vy = 0; }
    }
  }

  winPose() { this.state = 'win'; this.stateT = 0; this.attack = null; }
  downPose() { this.state = 'down'; this.stateT = 0; }
}

function clampX(x, arena) {
  return Math.max(arena.left + 30, Math.min(arena.right - 30, x));
}
