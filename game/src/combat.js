// combat.js — hit resolution: the moment a swing connects.
// Checks range and facing, honours blocks, applies damage, knockback,
// meter and hitstop (the freeze-frame that makes a hit feel heavy).
// Projectiles (fireball / ice shard) are resolved here too.

import { MOVES, PROJECTILE_DAMAGE, PROJECTILE_SPEED, METER_ON_HIT, METER_ON_BLOCK } from './config.js';
import { sfx } from './audio.js';

export class Combat {
  constructor() {
    this.projectiles = []; // {x, y, vx, owner, color, name}
    this.hitstop = 0;      // seconds the world freezes after a connect
  }

  reset() { this.projectiles = []; this.hitstop = 0; }

  // Called every frame while a round is live.
  resolve(a, b, fx, shake, dt) {
    if (this.hitstop > 0) return;
    this.resolveSwing(a, b, fx, shake);
    this.resolveSwing(b, a, fx, shake);
    this.resolveProjectiles(a, b, fx, shake, dt);
  }

  resolveSwing(att, vic, fx, shake) {
    if (att.state !== 'attack' || att.attackHit || att.attackPhase() !== 'active') return;
    if (att.attack === 'special') { this.fireProjectile(att, fx); att.attackHit = true; return; }
    const reach = att.attackReach();
    if (reach <= 0) return;
    const gap = Math.abs(vic.x - att.x) - (att.w / 2 + vic.w / 2);
    const inFront = Math.sign(vic.x - att.x) === att.facing || vic.x === att.x;
    if (gap > reach || !inFront) return; // whiffed: out of range
    att.attackHit = true;
    this.applyHit(att, vic, att.attackDamage(), MOVES[att.attack].knock, fx, shake);
  }

  fireProjectile(att, fx) {
    const y = att.y - att.h * 0.62;
    this.projectiles.push({
      x: att.x + att.facing * att.w * 0.7, y,
      vx: att.facing * PROJECTILE_SPEED * att.scale,
      owner: att, color: att.def.specialColor, name: att.def.specialName,
    });
    fx.burst(att.x + att.facing * att.w, y, att.def.specialColor, 10, 160);
    sfx.special();
  }

  resolveProjectiles(a, b, fx, shake, dt) {
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      const vic = p.owner === a ? b : a;
      if (Math.abs(p.x - vic.x) < vic.w / 2 + 14 && Math.abs(p.y - (vic.y - vic.h / 2)) < vic.h / 2 + 10) {
        this.applyHit(p.owner, vic, PROJECTILE_DAMAGE, MOVES.special.knock, fx, shake);
        p.dead = true;
        fx.burst(p.x, p.y, p.color, 16, 260);
      }
      if (p.x < -60 || p.x > 2000) p.dead = true;
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  applyHit(att, vic, damage, knock, fx, shake) {
    const blocked = vic.blocking && vic.onGround && vic.state !== 'hit';
    const hitX = vic.x - vic.facing * vic.w * 0.5;
    const hitY = vic.y - vic.h * 0.62;
    if (blocked) {
      vic.takeHit(damage, knock, true);
      att.meter = Math.min(100, att.meter + METER_ON_BLOCK);
      fx.burst(hitX, hitY, '#9fd8ff', 8, 200);
      fx.floatText(hitX, hitY - 24, 'BLOCK', '#9fd8ff');
      this.hitstop = 0.04;
      shake.add(3);
      sfx.block();
    } else {
      vic.takeHit(damage, knock * att.scale, false);
      att.meter = Math.min(100, att.meter + METER_ON_HIT);
      fx.burst(hitX, hitY, '#ffd23e', 18, 320);
      fx.floatText(hitX, hitY - 24, `-${damage}`, '#ffd23e');
      this.hitstop = MOVES[att.attack]?.hitstop ?? 0.08;
      shake.add(7);
      if (att.attack === 'kick') sfx.kick(); else sfx.punch();
    }
  }
}

// Tiny screen-shake helper: a trauma value that decays.
export class Shake {
  constructor() { this.trauma = 0; }
  add(amount) { this.trauma = Math.min(1, this.trauma + amount / 12); }
  update(dt) { this.trauma = Math.max(0, this.trauma - dt * 1.6); }
  offset() {
    const s = this.trauma * this.trauma * 10;
    return { x: (Math.random() * 2 - 1) * s, y: (Math.random() * 2 - 1) * s };
  }
}
