/**
 * "窑变·数化" v4 — 粒子特效（精简版）
 * 均匀分布 · 鼠标滑动微风 · 点击推开
 */

class ParticleSystem {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'particleCanvas';
    this.canvas.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;';
    document.body.prepend(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.W = 0; this.H = 0;
    this.particles = [];
    this.mouse = { x: -9999, y: -9999, prevX: 0, prevY: 0, vx: 0, vy: 0 };
    this.forceWaves = [];

    this._resize();
    this._initParticles();
    this._bindEvents();
    this._loop();
  }

  _resize() {
    this.W = this.canvas.width  = window.innerWidth;
    this.H = this.canvas.height = window.innerHeight;
  }

  // ---------- 均匀分布初始化 ----------
  _initParticles() {
    // 网格均匀分布 + 小随机偏移
    const cols = 12;
    const rows = Math.ceil(cols * this.H / this.W);
    const cellW = this.W / cols;
    const cellH = this.H / rows;

    const colors = [
      { r:196, g:146, b:106 },  // 铜金
      { r:138, g:172, b:184 },  // 天青
      { r:138, g:106, b:138 },  // 窑变紫
      { r:232, g:228, b:220 },  // 月白
    ];

    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        // 每个格子放一个粒子，在格内随机偏移
        const c = colors[(col + row * 3) % colors.length];
        this.particles.push({
          homeX: col * cellW + cellW / 2,       // 格子中心（归宿点）
          homeY: row * cellH + cellH / 2,
          x: col * cellW + Math.random() * cellW,
          y: row * cellH + Math.random() * cellH,
          offsetX: 0,
          offsetY: 0,
          r: 0.8 + Math.random() * 1.6,         // 小巧不突兀
          cr: c.r, cg: c.g, cb: c.b,
          alpha: 0.22 + Math.random() * 0.2,
          phase: Math.random() * Math.PI * 2,
          dir: Math.random() * Math.PI * 2,       // 初始随机方向
          speed: 0.3 + Math.random() * 0.5,
        });
      }
    }
  }

  // ---------- 点击推开波 ----------
  _spawnPushWave(x, y) {
    this.forceWaves.push({
      x, y,
      radius: 0,
      maxRadius: 220 + Math.random() * 100,
      strength: 4 + Math.random() * 5,
      life: 1.0,
    });
  }

  // ---------- 事件 ----------
  _bindEvents() {
    window.addEventListener('resize', () => {
      this._resize();
      this.particles = [];
      this._initParticles();
    });

    document.addEventListener('mousemove', e => {
      this.mouse.prevX = this.mouse.x;
      this.mouse.prevY = this.mouse.y;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.mouse.vx = this.mouse.x - this.mouse.prevX;
      this.mouse.vy = this.mouse.y - this.mouse.prevY;
    });

    document.addEventListener('click', e => {
      this._spawnPushWave(e.clientX, e.clientY);
    });

    document.addEventListener('mouseleave', () => {
      this.mouse.x = -9999;
      this.mouse.y = -9999;
    });
  }

  // ---------- 更新 ----------
  _update(dt) {
    // 冲击波衰减
    for (let i = this.forceWaves.length - 1; i >= 0; i--) {
      const w = this.forceWaves[i];
      w.radius += 380 * dt;
      w.life -= dt * 1.1;
      if (w.life <= 0 || w.radius > w.maxRadius) this.forceWaves.splice(i, 1);
    }

    const mx = this.mouse.x;
    const my = this.mouse.y;
    const mvx = this.mouse.vx;
    const mvy = this.mouse.vy;

    for (const p of this.particles) {
      let fx = 0, fy = 0;

      // ---- 1. 鼠标滑动 → 微风拖拽（不聚集） ----
      if (mx > 0 && Math.abs(mvx) + Math.abs(mvy) > 1) {
        const dx = mx - p.x;
        const dy = my - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 250 && dist > 0.5) {
          // 仅传递鼠标速度方向的力，不向鼠标聚集
          const influence = 0.08 / (1 + dist * 0.02);
          fx += mvx * influence;
          fy += mvy * influence;
        }
      }

      // ---- 2. 点击冲击波 → 向外推开 ----
      for (const w of this.forceWaves) {
        const wdx = p.x - w.x;
        const wdy = p.y - w.y;
        const wdist = Math.hypot(wdx, wdy);
        if (wdist < w.radius && wdist > 1) {
          const ringZone = Math.abs(wdist - w.radius * 0.5);
          const force = Math.exp(-ringZone / 50) * w.strength * w.life;
          fx += (wdx / wdist) * force;
          fy += (wdy / wdist) * force;
        }
      }

      // ---- 3. 随机漫步（主要运动来源） ----
      p.phase += p.speed * dt;
      p.dir += (Math.random() - 0.5) * 0.5 * dt;  // 方向随机偏转
      const walkSpeed = p.speed * 0.35;
      fx += Math.cos(p.dir) * walkSpeed;
      fy += Math.sin(p.dir * 1.15) * walkSpeed;

      // 周期性改变方向
      if (Math.random() < 0.003) {
        p.dir += (Math.random() - 0.5) * Math.PI;
      }

      // ---- 应用力到偏移 ----
      p.offsetX += fx * dt * 60;
      p.offsetY += fy * dt * 60;

      // ---- 柔和回弹（保持均匀分布，但不死板） ----
      const retX = p.homeX - (p.homeX + p.offsetX);
      const retY = p.homeY - (p.homeY + p.offsetY);
      p.offsetX += retX * 0.006;   // 很弱的回弹
      p.offsetY += retY * 0.006;

      // 偏移阻尼（轻微，让运动更持久）
      p.offsetX *= 0.995;
      p.offsetY *= 0.995;

      // 限制最大偏移（更大的活动范围）
      const maxOff = 140;
      p.offsetX = Math.max(-maxOff, Math.min(maxOff, p.offsetX));
      p.offsetY = Math.max(-maxOff, Math.min(maxOff, p.offsetY));

      // 实际位置
      p.x = p.homeX + p.offsetX;
      p.y = p.homeY + p.offsetY;
    }
  }

  // ---------- 渲染 ----------
  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    // 冲击波（微弱环）
    for (const w of this.forceWaves) {
      const a = w.life * 0.2;
      ctx.strokeStyle = `rgba(196,146,106,${a})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 粒子（单层光晕，克制）
    for (const p of this.particles) {
      if (p.alpha < 0.05) continue;
      const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.5);
      grd.addColorStop(0, `rgba(${p.cr},${p.cg},${p.cb},${p.alpha})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- 主循环 ----------
  _loop() {
    this._update(0.016);
    this._render();
    requestAnimationFrame(() => this._loop());
  }
}

document.addEventListener('DOMContentLoaded', () => { new ParticleSystem(); });
