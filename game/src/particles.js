// particles.js — hit sparks, embers, floating text and the stage's
// ambient fireflies. Pure visuals: nothing here changes a fighter.

export class Effects {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.embers = [];
  }

  reset() { this.particles = []; this.texts = []; }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.35 + Math.random() * 0.25, max: 0.6, color,
        size: 2 + Math.random() * 4,
      });
    }
  }

  floatText(x, y, text, color) {
    this.texts.push({ x, y, text, color, life: 0.8, max: 0.8 });
  }

  // Ambient embers drifting up from the lava cracks, seeded once.
  seedEmbers(w, groundY) {
    this.embers = [];
    for (let i = 0; i < 26; i++) {
      this.embers.push({
        x: Math.random() * w, y: groundY - Math.random() * 260,
        vy: 12 + Math.random() * 30, sway: Math.random() * Math.PI * 2,
        size: 1.5 + Math.random() * 2.5,
      });
    }
  }

  update(dt, w, groundY) {
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) { t.y -= 42 * dt; t.life -= dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const e of this.embers) {
      e.y -= e.vy * dt; e.sway += dt * 1.5;
      e.x += Math.sin(e.sway) * 12 * dt;
      if (e.y < groundY - 320) { e.y = groundY - 8; e.x = Math.random() * w; }
    }
  }

  draw(ctx) {
    for (const e of this.embers) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      ctx.globalAlpha = Math.max(0, t.life / t.max);
      ctx.font = `bold ${Math.round(22)}px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
