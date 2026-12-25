// Cista herna logika bez grafiky (da sa testovat v Node).
import { ground, SEA } from './world.js';
export const P = { speed: 8, r: 0.4, h: 1.4, grav: 30, coyote: 0.1, buffer: 0.13, jumps: [11.5, 13.5, 17.5] };
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Sim {
  constructor(w) {
    this.blocks = w.blocks.map(b => ({ ...b, bx: b.x, by: b.y, bz: b.z, dx: 0, dy: 0, dz: 0 }));
    this.stars = w.stars.map(s => ({ ...s })); this.coins = w.coins.map(s => ({ ...s }));
    this.start = w.start; this.t = 0; this.nStars = 0; this.nCoins = 0; this.ev = []; this.p = {}; this.place();
  }
  place() { const s = this.start; Object.assign(this.p, { x: s.x, y: ground(s.x, s.z), z: s.z, vx: 0, vy: 0, vz: 0, yaw: s.yaw, on: true, block: null, coy: 0, buf: 0, chain: 0, chainT: 0, mode: 'normal', wall: null, wallT: 0, lock: 0, dead: 0, pound: 0 }); }
  emit(t, o = {}) { this.ev.push({ t, x: this.p.x, y: this.p.y, z: this.p.z, ...o }); }
  floor(x, z, y) { let h = ground(x, z); for (const b of this.blocks) if (Math.abs(x - b.x) < b.w / 2 + 0.1 && Math.abs(z - b.z) < b.d / 2 + 0.1 && b.y <= y + 0.3 && b.y > h) h = b.y; return h; }
  // inp: mx,mz smer vo svete; jump/crouch drzane; jumpP/crouchP prave stlacene
  step(dt, inp) {
    const p = this.p; this.t += dt;
    for (const b of this.blocks) if (b.move) { const k = Math.sin(this.t * 2 * Math.PI / b.move.per), x = b.bx + b.move.x * k, y = b.by + b.move.y * k, z = b.bz + b.move.z * k; b.dx = x - b.x; b.dy = y - b.y; b.dz = z - b.z; b.x = x; b.y = y; b.z = z; }
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { this.place(); this.emit('respawn'); } return; }
    if (p.on && p.block) { p.x += p.block.dx; p.z += p.block.dz; p.y = p.block.y; }
    let mx = inp.mx || 0, mz = inp.mz || 0, ml = hyp(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; ml = 1; }
    p.lock = Math.max(0, p.lock - dt); p.wallT -= dt; p.coy = p.on ? P.coyote : p.coy - dt; p.buf = inp.jumpP ? P.buffer : p.buf - dt; p.chainT -= dt;
    const crouch = p.on && inp.crouch; p.crouch = crouch;
    // rychlost: zem je ostra, vzduch ma zotrvacnost
    if (p.mode !== 'pound') {
      const max = crouch ? 2.5 : P.speed, long = p.mode === 'long', acc = p.on ? 55 : long ? 6 : p.lock > 0 ? 3 : 24;
      const tx = mx * max - p.vx, tz = mz * max - p.vz, tl = hyp(tx, tz), a = acc * dt;
      if (tl > a) { p.vx += tx / tl * a; p.vz += tz / tl * a; } else { p.vx += tx; p.vz += tz; }
      if (ml > 0.1 && p.lock <= 0 && !long) p.yaw += wrap(Math.atan2(mx, mz) - p.yaw) * Math.min(1, dt * (p.on ? 15 : 7));
    }
    if (p.buf > 0) {
      const sp = hyp(p.vx, p.vz);
      if (p.coy > 0) {
        p.buf = p.coy = 0; p.on = false; p.block = null; p.cut = true;
        if (inp.crouch && sp > 1.8) { p.mode = 'long'; p.chain = 0; p.vx = Math.sin(p.yaw) * 14; p.vz = Math.cos(p.yaw) * 14; p.vy = 9.5; p.cut = false; this.emit('long'); }
        else if (inp.crouch) { p.mode = 'flip'; p.chain = 0; p.vx = -Math.sin(p.yaw) * 3; p.vz = -Math.cos(p.yaw) * 3; p.vy = 17; p.lock = 0.25; p.cut = false; this.emit('jump', { n: 2 }); }
        else { p.chain = p.chainT > 0 && sp > 3 ? (p.chain + 1) % 3 : 0; p.vy = P.jumps[p.chain]; p.mode = p.chain === 2 ? 'triple' : 'normal'; this.emit('jump', { n: p.chain }); }
      } else if (p.wallT > 0 && p.mode !== 'pound') {
        p.buf = 0; p.wallT = 0; p.vx = p.wall.x * 8; p.vz = p.wall.z * 8; p.vy = 13; p.yaw = Math.atan2(p.wall.x, p.wall.z); p.lock = 0.22; p.mode = 'normal'; p.cut = false; p.chain = 0; this.emit('wall');
      }
    }
    if (inp.crouchP && !p.on && p.mode !== 'pound' && p.mode !== 'long' && p.coy <= 0) { p.mode = 'pound'; p.pound = 0.22; p.vx = p.vz = 0; this.emit('pound'); }
    if (p.cut && !inp.jump && p.vy > 4) p.vy = 4 + (p.vy - 4) * Math.exp(-dt * 16);
    if (!p.on) {
      if (p.mode === 'pound') { if (p.pound > 0) { p.pound -= dt; p.vy = 0; } else p.vy = -26; }
      else p.vy = Math.max(-24, p.vy - P.grav * (p.mode === 'long' ? 0.72 : 1) * dt);
    }
    const hit = b => p.x + P.r > b.x - b.w / 2 && p.x - P.r < b.x + b.w / 2 && p.z + P.r > b.z - b.d / 2 && p.z - P.r < b.z + b.d / 2 && p.y < b.y - 0.001 && p.y + P.h > b.y - b.h;
    const wasOn = p.on;
    const axis = (ax, v, half) => {
      const old = p[ax]; p[ax] += p[v] * dt;
      const g = ground(p.x, p.z);
      if (g > p.y + 0.02 && g - ground(ax === 'x' ? old : p.x, ax === 'z' ? old : p.z) > Math.abs(p[ax] - old) * 1.6) { p[ax] = old; p[v] = 0; } // prilis strme
      for (const b of this.blocks) if (hit(b)) {
        if (b.y - p.y < 0.35 && p.vy <= 0) { p.y = b.y; continue; }
        const s = p[ax] < b[ax] ? -1 : 1; p[ax] = b[ax] + s * (b[half] / 2 + P.r + 1e-4);
        if (!p.on && Math.abs(p[v]) > 1) { p.wall = ax === 'x' ? { x: s, z: 0 } : { x: 0, z: s }; p.wallT = 0.18; }
        p[v] = 0;
      }
    };
    axis('x', 'vx', 'w'); axis('z', 'vz', 'd');
    const vy = p.vy; p.on = false; p.block = null; p.y += wasOn ? -0.02 : vy * dt;
    let top = ground(p.x, p.z), blk = null; const snap = wasOn ? 0.35 : 0;
    for (const b of this.blocks) if (hit({ ...b, y: b.y + snap })) { if (vy > 0 && p.y + P.h < b.y - b.h + 0.7) { p.y = b.y - b.h - P.h; p.vy = 0; } else if (b.y > top && b.y - p.y < 0.6) { top = b.y; blk = b; } }
    if (p.y <= top + snap && vy <= 0.01) {
      p.y = top; p.vy = 0; p.on = true; p.block = blk;
      if (!wasOn) { this.emit(p.mode === 'pound' ? 'slam' : 'land', { v: -vy }); p.chainT = p.mode === 'pound' || p.mode === 'long' ? 0 : 0.2; if (p.mode === 'pound') p.lock = 0.15; p.mode = 'normal'; }
    } else if (p.y < top && !blk) { p.y = top; }
    const near = (o, r) => !o.got && hyp(o.x - p.x, o.y - p.y - 0.7, o.z - p.z) < r;
    for (const c of this.coins) if (near(c, 1.1)) { c.got = true; this.nCoins++; this.emit('coin', { x: c.x, y: c.y, z: c.z }); }
    for (const c of this.stars) if (near(c, 1.3)) { c.got = true; this.nStars++; this.emit('star', { x: c.x, y: c.y, z: c.z, name: c.name }); }
    if (p.y < SEA) { p.dead = 0.8; this.emit('splash'); }
  }
}
