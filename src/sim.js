// Cista herna logika bez grafiky (da sa testovat v Node).
import { ground, SEA, RADIUS } from './world.js';
export const P = { speed: 8, r: 0.4, h: 1.4, grav: 30, coyote: 0.1, buffer: 0.13, jumps: [11.5, 13.5, 17.5] };
// Skraba: sight = kedy ta zbada, leash = ako daleko od domu ta nahana, reach = dosah packy
export const E = { hp: 3, r: 0.95, top: 1.55, sight: 11, leash: 26, speed: 6, reach: 2.15, wind: 0.42, dur: 1.05 }, HP = 10; // 10 polsrdiecok
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Sim {
  constructor(w) {
    this.blocks = w.blocks.map(b => ({ ...b, bx: b.x, by: b.y, bz: b.z, dx: 0, dy: 0, dz: 0 }));
    this.stars = w.stars.map(s => ({ ...s })); this.coins = w.coins.map(s => ({ ...s }));
    this.start = w.start; this.t = 0; this.nStars = 0; this.nCoins = 0; this.ev = []; this.p = { hp: HP, inv: 0, flash: 0 }; this.hearts = []; this.place();
    this.enemies = (w.enemies || []).map((e, i) => ({ hx: e.x, hz: e.z, id: i })); this.enemies.forEach(e => this.home(e));
  }
  place() { const s = this.start; Object.assign(this.p, { x: s.x, y: ground(s.x, s.z), z: s.z, vx: 0, vy: 0, vz: 0, yaw: s.yaw, on: true, block: null, coy: 0, buf: 0, chain: 0, chainT: 0, mode: 'normal', wall: null, wallT: 0, lock: 0, dead: 0, pound: 0 }); }
  home(e) { Object.assign(e, { x: e.hx, z: e.hz, y: ground(e.hx, e.hz), yaw: e.id * 2, st: 'idle', t: 0, hp: E.hp, imm: 0, sp: 0, side: 0, wait: 1, tx: e.hx, tz: e.hz, gone: false }); }
  hurt(n, fx, fz) {
    const p = this.p; if (p.inv > 0 || p.dead > 0) return false; p.hp = Math.max(0, p.hp - n); p.inv = p.flash = 1.5;
    if (p.hp <= 0) { p.dead = 1.3; this.emit('die'); return true; }
    const dx = p.x - fx, dz = p.z - fz, l = hyp(dx, dz) || 1; p.vx = dx / l * 8; p.vz = dz / l * 8; p.vy = 7; p.on = false; p.block = null; p.coy = p.buf = 0; p.lock = 0.35; p.mode = 'normal'; p.cut = false; this.emit('hurt', { hp: p.hp }); return true;
  }
  walk(e, dx, dz, v, dt) { // krok Skraby; pred prekazkou zahne nabok
    const l = hyp(dx, dz); if (l < 0.05) { e.sp = 0; return; } let a = Math.atan2(dx, dz); if (e.sideT > 0) { e.sideT -= dt; a += e.side; }
    e.yaw += wrap(a - e.yaw) * Math.min(1, dt * 6); e.sp += (v - e.sp) * Math.min(1, dt * 5); let stop = false;
    for (const [ax, d] of [['x', Math.sin(e.yaw)], ['z', Math.cos(e.yaw)]]) { const old = e[ax]; e[ax] += d * e.sp * dt; const g = ground(e.x, e.z);
      if (Math.abs(g - e.y) > Math.abs(e[ax] - old) * 1.6 + 0.02 || hyp(e.x, e.z) > RADIUS - 8 || this.wallAt(e)) { e[ax] = old; if (Math.abs(d) > 0.5) stop = true; } else e.y = g; }
    if (stop && !(e.sideT > 0)) { e.side = (Math.random() < 0.5 ? 1 : -1) * 1.4; e.sideT = 0.7; }
  }
  wallAt(e) { return this.blocks.some(b => Math.abs(e.x - b.x) < b.w / 2 + 0.8 && Math.abs(e.z - b.z) < b.d / 2 + 0.8 && b.y > e.y + 0.3 && b.y - b.h < e.y + 1.5); }
  foes(dt) {
    const p = this.p; p.inv = Math.max(0, p.inv - dt); p.flash = Math.max(0, p.flash - dt);
    for (const e of this.enemies) {
      if (e.gone) continue; e.t += dt; e.imm = Math.max(0, e.imm - dt); const go = s => { e.st = s; e.t = 0; }, at = o => ({ x: e.x, y: e.y, z: e.z, id: e.id, ...o });
      if (e.st === 'dead') { e.sp = 0; if (e.t > 1.1) { e.gone = true; this.emit('poof', at()); this.hearts.push({ x: e.x, y: e.y + 0.9, z: e.z }); } continue; }
      const dx = p.x - e.x, dz = p.z - e.z, dy = p.y - e.y, d = hyp(dx, dz), far = hyp(p.x - e.hx, p.z - e.hz), sees = !p.dead && d < E.sight && Math.abs(dy) < 5 && far < E.leash;
      const fw = dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw), sd = dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw); // je dlhsia ako sirsia
      // skok na chrbat
      if (!p.on && !p.dead && p.vy < 0 && e.imm <= 0 && hyp(fw / 1.8, sd / 1.25) < 1 && dy > 0.75 && dy < E.top + 0.25) {
        e.hp--; e.imm = 0.45; p.vy = 12.5; p.mode = 'normal'; p.cut = false; p.chain = 0; p.pound = 0; p.inv = Math.max(p.inv, 0.5); p.y = e.y + E.top;
        go(e.hp > 0 ? 'stun' : 'dead'); this.emit(e.hp > 0 ? 'stomp' : 'kill', at({ hp: e.hp })); continue;
      }
      // telo je pevne: krokodil ju odtlaca
      if (d < E.r + 0.35 && dy > -1 && dy < 0.75) { const k = (E.r + 0.35 - d) / (d || 1), ox = e.x, oz = e.z; e.x -= dx * k; e.z -= dz * k; if (this.wallAt(e)) { e.x = ox; e.z = oz; } else e.y = ground(e.x, e.z); }
      const angry = E.speed + (E.hp - e.hp) * 0.5;
      if (e.st === 'stun') { e.sp = 0; if (e.t > 1.1) go(sees ? 'chase' : 'idle'); }
      else if (e.st === 'alert') { e.sp = 0; e.yaw += wrap(Math.atan2(dx, dz) - e.yaw) * Math.min(1, dt * 10); if (e.t > 0.55) go('chase'); }
      else if (e.st === 'chase') {
        if (p.dead || d > E.sight * 1.7 || far > E.leash + 4) { go('back'); continue; }
        if (d < E.reach - 0.25 && Math.abs(dy) < 1.4) { go('scratch'); e.n = 0; this.emit('scratch', at()); }
        else this.walk(e, d < 1.2 ? 0 : dx, d < 1.2 ? 0 : dz, angry, dt);
      } else if (e.st === 'scratch') { // naprah a potom lava a prava packa
        e.sp *= Math.exp(-dt * 10); if (e.t < E.wind) e.yaw += wrap(Math.atan2(dx, dz) - e.yaw) * Math.min(1, dt * 7);
        for (const [i, T] of [E.wind, E.wind + 0.24].entries()) if (e.n === i && e.t >= T) { e.n++; this.emit('claw', at({ n: i })); if (d < E.reach + 0.2 && Math.abs(dy) < 1.4 && Math.abs(wrap(Math.atan2(dx, dz) - e.yaw)) < 1.1) this.hurt(1, e.x, e.z); }
        if (e.t > E.dur) go('chase');
      } else {
        if (sees) { go('alert'); this.emit('alert', at()); continue; }
        if (e.st === 'back' && hyp(e.hx - e.x, e.hz - e.z) < 2) { go('idle'); e.hp = E.hp; e.wait = 1; }
        if (e.st === 'back') this.walk(e, e.hx - e.x, e.hz - e.z, 3.5, dt);
        else if (e.wait > 0) { e.wait -= dt; e.sp = 0; if (e.wait <= 0) { const a = Math.random() * 6.283, r = 1 + Math.random() * 5; e.tx = e.hx + Math.cos(a) * r; e.tz = e.hz + Math.sin(a) * r; e.t = 0; } }
        else if (hyp(e.tx - e.x, e.tz - e.z) < 0.6 || e.t > 6) e.wait = 1 + Math.random() * 2; else this.walk(e, e.tx - e.x, e.tz - e.z, 1.7, dt);
      }
    }
    for (const h of this.hearts) if (!h.got && !p.dead && p.hp < HP && hyp(h.x - p.x, h.y - p.y - 0.7, h.z - p.z) < 1.3) { h.got = true; p.hp = Math.min(HP, p.hp + 2); this.emit('heal', { x: h.x, y: h.y, z: h.z }); }
  }
  emit(t, o = {}) { this.ev.push({ t, x: this.p.x, y: this.p.y, z: this.p.z, ...o }); }
  floor(x, z, y) { let h = ground(x, z); for (const b of this.blocks) if (Math.abs(x - b.x) < b.w / 2 + 0.1 && Math.abs(z - b.z) < b.d / 2 + 0.1 && b.y <= y + 0.3 && b.y > h) h = b.y; return h; }
  // inp: mx,mz smer vo svete; jump/crouch drzane; jumpP/crouchP prave stlacene
  step(dt, inp) {
    const p = this.p; this.t += dt;
    for (const b of this.blocks) if (b.move) { const k = Math.sin(this.t * 2 * Math.PI / b.move.per), x = b.bx + b.move.x * k, y = b.by + b.move.y * k, z = b.bz + b.move.z * k; b.dx = x - b.x; b.dy = y - b.y; b.dz = z - b.z; b.x = x; b.y = y; b.z = z; }
    this.foes(dt);
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { if (p.hp <= 0) { p.hp = HP; for (const e of this.enemies) if (!e.gone) this.home(e); } p.inv = p.flash = 1.5; this.place(); this.emit('respawn'); } return; }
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
    for (const c of this.stars) if (near(c, 1.3)) { c.got = true; this.nStars++; p.inv = Math.max(p.inv, 2.5); this.emit('star', { x: c.x, y: c.y, z: c.z, name: c.name }); }
    if (p.y < SEA) { p.dead = 0.8; p.hp = Math.max(0, p.hp - 1); this.emit('splash'); if (p.hp <= 0) { p.dead = 1.3; this.emit('die'); } }
  }
}
