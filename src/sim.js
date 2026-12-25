// Cista herna logika bez grafiky (da sa testovat v Node).
import { ground, SEA, RADIUS, ISLES } from './world.js';
export const P = { speed: 8, r: 0.5, h: 1.7, grav: 30, coyote: 0.1, buffer: 0.13, jumps: [11.5, 13.5, 17.5] };
// Skraba: sight = kedy ta zbada, leash = ako daleko od domu ta nahana, reach = dosah packy
export const E = { hp: 5, mad: 2, r: 0.95, top: 1.55, sight: 11, leash: 26, speed: 6, reach: 2.6, wind: 0.42, dur: 1.05, heart: 3 }, HP = 6; // 6 polsrdiecok; heart = z kazdej kolkej porazenej Skraby vypadne srdiecko
// velka Skraba na konci hry: k = kolkokrat je vacsia
export const BOSS = { hp: 10, mad: 9, k: 1.8, speed: 4.8 }; // mad = od kolkych zivotov uhyba pred kazdym skokom
export const MELT = 4; // kolko sekund sa topi snehuliak
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// telo Skraby: kruhy pozdlz tela [posun dopredu, polomer, vyska]; krokodil: papula a chvost [posun, polomer, od, do]
const BODY = [[1, 0.62, 1.6], [0.2, 0.78, 1.6], [-0.55, 0.72, 1.6], [-1.15, 0.42, 2.5]], CROC = [[0.38, 0.48, 0.6, 1.6], [-0.42, 0.26, 0.36, 0.7]], CG = 28;
const topAt = (b, x, z) => b.dome ? b.y - b.dome * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, hyp(x - b.x, z - b.z) / (b.w / 2)) ** 2))) : b.y;
const over = (b, x, z, m = 0) => b.round ? hyp(x - b.x, z - b.z) < b.w / 2 + m : Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m;
const pen = (b, x, z, r) => { // ako hlboko je kruh v objekte: [smer x, smer z, hlbka]
  let dx = x - b.x, dz = z - b.z; if (b.round) { const l = hyp(dx, dz), d = b.w / 2 + r - l; return d > 0 ? l < 1e-6 ? [1, 0, d] : [dx / l, dz / l, d] : null; }
  const ex = Math.abs(dx) - b.w / 2, ez = Math.abs(dz) - b.d / 2; if (ex >= r || ez >= r) return null; const sx = dx < 0 ? -1 : 1, sz = dz < 0 ? -1 : 1;
  if (ex > 0 && ez > 0) { const l = hyp(ex, ez); return l < r ? [sx * ex / l, sz * ez / l, r - l] : null; } return ex > ez ? [sx, 0, r - ex] : [0, sz, r - ez];
};
const gap = (a, b) => hyp(Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) / 2), Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) / 2));
export class Sim {
  constructor(w) {
    this.blocks = w.blocks.map(b => ({ ...b, bx: b.x, by: b.y, bz: b.z, dx: 0, dy: 0, dz: 0 }));
    this.stars = w.stars.map(s => ({ ...s })); this.coins = w.coins.map(s => ({ ...s }));
    this.start = w.start; this.t = 0; this.nStars = 0; this.nCoins = 0; this.ev = []; this.p = { hp: HP, inv: 0, flash: 0 }; this.hearts = []; this.yarns = []; this.place();
    this.enemies = (w.enemies || []).map((e, i) => ({ hx: e.x, hz: e.z, id: i, ice: !!e.ice })); this.enemies.forEach(e => this.home(e));
    this.lvl = 1; this.clock = [0, 0, 0]; this.run = true; // run: cas levelu bezi (pocas letu stoji)
    this.boss = null; this.bossT = 0; // 1 = domov, 2 = zimny ostrov, 3 = navrat a velka Skraba, 4 = koniec
    this.pal = { st: 'none', x: 0, y: 0, z: 0, yaw: 0, sp: 0, t: 0, stuck: 0 }; this.ball = null; // snehuliak a jeho gula
    this.pencils = w.pencils || []; this.bird = { st: 'none', t: 0, x: 0, y: 60, z: 0, yaw: 0, pitch: 0, roll: 0, vy: 0, sp: 0, to: 1, at: 0, armed: true };
  }
  // ---- Paloma ----
  left(n = 0) { const o = q => !!q.ice === !!n; return { stars: this.stars.filter(s => o(s) && !s.got).length, coins: this.coins.filter(c => o(c) && !c.got).length, cats: this.enemies.filter(e => o(e) && !e.boss && !e.gone).length }; }
  done(n) { const l = this.left(n); return !l.stars && !l.coins && !l.cats; }
  time() { return this.clock[0] + this.clock[1] + this.clock[2]; }
  save() { const p = this.p; return { stars: this.stars.map(s => !!s.got), coins: this.coins.map(s => !!s.got), cats: this.enemies.filter(e => !e.boss).map(e => !!e.gone), isle: this.lvl === 2 ? 1 : 0, lvl: this.lvl, rid: this.rid, clock: this.clock, hp: p.hp, boss: this.boss?.hp }; }
  load(s) {
    for (const [k, n] of [['stars', 'nStars'], ['coins', 'nCoins']]) if (s[k].length <= this[k].length) s[k].forEach((g, i) => { if (g) { this[k][i].got = true; this[n]++; } }); s.cats?.forEach((g, i) => { if (g && this.enemies[i]) this.enemies[i].gone = true; });
    if (s.clock) { this.clock = s.clock.map(Number); this.lvl = Math.min(3, s.lvl); if (s.hp > 0) this.p.hp = Math.min(HP, s.hp); } this.rid = s.rid; if (this.lvl === 3) this.pal.st = 'gone'; if (s.isle) this.arrive(1); if (s.boss > 0) this.bossHp = s.boss; this.ev.length = 0;
  }
  iceDone() { return this.stars.every(s => !s.ice || s.got) && this.coins.every(c => !c.ice || c.got); }
  isle(x, z) { return ISLES.findIndex(i => hyp(x - i.x, z - i.z) < i.r + 8); }
  spot(x, z, n, m = 2.8) { // najblizsie volne rovne miesto na ostrove
    const I = ISLES[n]; for (let r = 0; r < 60; r += 1.5) for (let k = 0, N = r ? Math.ceil(r * 2.2) : 1; k < N; k++) { const a = k / N * 6.283 + r, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (hyp(X - I.x, Z - I.z) > I.r - 10) continue;
      const g = ground(X, Z); if ([[2, 0], [-2, 0], [0, 2], [0, -2]].some(([p, q]) => Math.abs(ground(X + p, Z + q) - g) > 0.7) || this.blocks.some(b => pen({ ...b, x: b.bx, z: b.bz, w: b.w + Math.abs(b.move?.x || 0) * 2 }, X, Z, m))) continue; return { x: X, y: g, z: Z }; }
    return { x: I.x, y: ground(I.x, I.z), z: I.z };
  }
  glide(to, T, yaw) { const b = this.bird; b.from = [b.x, b.y, b.z, b.yaw]; b.goal = to; b.T = T; b.gy = yaw; b.t = 0; }
  arrive(n) { // krokodil stoji na kraji ostrova n, Paloma je prec (navrat po aktualizacii)
    const I = ISLES[n], O = ISLES[1 - n], l = hyp(O.x - I.x, O.z - I.z), s = this.spot(I.x + (O.x - I.x) / l * (I.r - 16), I.z + (O.z - I.z) / l * (I.r - 16), n); if (n && this.lvl < 2) this.lvl = 2; this.run = true; Object.assign(this.bird, { st: 'none', at: n, to: 1 - n }); this.start = { x: s.x, z: s.z, yaw: Math.atan2(I.x - O.x, I.z - O.z) }; this.place();
  }
  board(withPal = false) { // hrac povedal, ze chce letiet (na spiatocnej ceste si vybera, ci aj so snehuliakom)
    const b = this.bird, p = this.p; b.asked = false; if (b.st !== 'wait') return; const l = Math.max(this.lvl, b.to ? 2 : 3), end = l > this.lvl ? this.lvl : 0; if (end) { this.lvl = l; this.run = false; } // tu konci 1. alebo 2. level
    if (this.friend()) { this.pal.st = withPal ? 'ride' : 'stay'; this.pal.t = 0; } b.st = 'fly'; b.t = 0; b.vy = 6; b.sp = 2; b.lost = false; b.yaw0 = Math.atan2(ISLES[b.to].x - b.x, ISLES[b.to].z - b.z); Object.assign(p, { mode: 'ride', on: false, block: null, sup: null, wallT: 0, lock: 0, buf: 0, coy: 0, inv: 0, flash: 0 }); this.emit('mount', { isle: b.to, end });
  }
  friend() { return this.bird.to === 0 && ['walk', 'throw', 'away', 'stay'].includes(this.pal.st); } // snehuliak, ktory moze letiet s nami
  drop() { // zosadnutie
    const b = this.bird, p = this.p; let q = null; for (const s of [1, -1]) for (const f of [0, 1, -1]) { const x = b.x + Math.cos(b.yaw) * 2.3 * s + Math.sin(b.yaw) * f, z = b.z - Math.sin(b.yaw) * 2.3 * s + Math.cos(b.yaw) * f; if (!q && !this.blocks.some(k => pen(k, x, z, 0.6))) q = { x, z }; } q ||= { x: b.x, z: b.z };
    if (b.at === b.to) this.run = true; b.st = b.at === b.to ? 'bye' : 'wait'; b.t = 0; b.armed = false; b.pitch = b.roll = b.sp = b.vy = 0; b.to = 1 - b.at; this.start = { x: q.x, z: q.z, yaw: b.yaw };
    Object.assign(p, { ...q, y: ground(q.x, q.z), vx: 0, vy: 0, vz: 0, on: true, block: null, sup: null, mode: 'normal', yaw: b.yaw, buf: 0, chain: 0 }); const m = this.pal; if (m.st === 'ride') Object.assign(m, { x: 2 * b.x - q.x, z: 2 * b.z - q.z, yaw: b.yaw, st: b.at ? 'walk' : 'warm', t: 0, sp: 0, stuck: 0, ice: !!b.at }, this.spot(2 * b.x - q.x, 2 * b.z - q.z, b.at, 1)); else if (m.st === 'stay' && b.at) m.st = 'away'; this.emit('landed', { isle: b.at });
  }
  low(b) { // najnizsia bezpecna vyska: teren, stromy a plosinky pod Palomou a pred nou
    let h = SEA + 1; for (const f of [0, 5, 10, 15]) { const x = b.x + Math.sin(b.yaw) * f, z = b.z + Math.cos(b.yaw) * f; h = Math.max(h, ground(x, z)); for (const k of this.blocks) if (Math.abs(k.x - x) < k.w / 2 + 3 && Math.abs(k.z - z) < k.d / 2 + 3) h = Math.max(h, k.y); } return h + 2.6;
  }
  dove(dt, inp) {
    const b = this.bird, p = this.p; b.t += dt; b.flap = (b.flap || 0) + dt;
    if (b.st === 'none') { const n = this.lvl - 1; if (n < 2 && !p.dead && p.on && this.isle(p.x, p.z) === n && this.done(n)) { const a = p.yaw + 0.7, s = this.spot(p.x + Math.sin(p.yaw) * 7, p.z + Math.cos(p.yaw) * 7, n); Object.assign(b, { x: s.x + Math.sin(a) * 75, y: s.y + 21, z: s.z + Math.cos(a) * 75, yaw: a + Math.PI, st: 'come', at: n, to: 1 - n, armed: true }); this.glide(s, 5.5, Math.atan2(p.x - s.x, p.z - s.z)); this.emit('paloma', { isle: n }); } return; }
    if (b.st === 'bye' && b.t > 1.6) { b.st = 'leave'; b.t = 0; b.sp = 2; b.vy = 4; this.emit('leave', { isle: b.at, x: b.x, y: b.y, z: b.z }); }
    if (b.st === 'leave') { // vylozila nas a odlieta prec nad more
      const I = ISLES[b.at], w = Math.atan2(b.x - I.x, b.z - I.z), low = this.low(b); b.sp += (17 - b.sp) * Math.min(1, dt * 1.1); const d = Math.max(-1.3, Math.min(1.3, wrap(w - b.yaw) * 2)); b.w = (b.w || 0) + (d - (b.w || 0)) * Math.min(1, dt * 3); b.yaw = wrap(b.yaw + b.w * dt); b.roll += (-b.w * 0.42 - b.roll) * Math.min(1, dt * 5); b.vy += ((b.y < low ? 9 : 5) - b.vy) * Math.min(1, dt * 3); b.pitch += (-0.25 - b.pitch) * Math.min(1, dt * 4);
      b.x += Math.sin(b.yaw) * b.sp * dt; b.z += Math.cos(b.yaw) * b.sp * dt; b.y += b.vy * dt; if (b.t > 9) { b.st = 'none'; b.t = b.pitch = b.roll = b.w = 0; } return; }
    if (b.st === 'come' || b.st === 'land') {
      const u = Math.min(1, b.t / b.T), h = 1 - (1 - u) ** 1.7, v = u * u * (3 - 2 * u), [x, y, z, w] = b.from, ox = b.x, oz = b.z, oy = b.y, g = b.goal; b.x = x + (g.x - x) * h; b.z = z + (g.z - z) * h; b.y = y + (g.y - y) * v;
      const dx = b.x - ox, dz = b.z - oz; b.sp = hyp(dx, dz) / dt; b.vy = (b.y - oy) / dt; const a = b.st === 'come' && u > 0.75 ? b.gy : hyp(g.x - x, g.z - z) > 3 ? Math.atan2(g.x - x, g.z - z) : w; b.yaw += wrap(a - b.yaw) * Math.min(1, dt * 4); b.roll *= Math.exp(-dt * 4); b.pitch += ((u > 0.7 ? -0.5 : 0.1) - b.pitch) * Math.min(1, dt * 4);
      if (u >= 1) { b.y = g.y; if (b.st === 'land') this.drop(); else { b.st = 'wait'; b.t = b.pitch = b.sp = b.vy = 0; this.emit('ready'); } }
    } else if (b.st === 'wait' || b.st === 'bye') {
      const d = hyp(p.x - b.x, p.z - b.z), dy = p.y - b.y; if (d > 3.6) b.armed = true;
      if (b.st === 'wait' && b.armed && !p.dead && d < 1.7 && dy > -1.5 && dy < 3) { b.armed = false; p.vx = p.vz = 0; if (b.to) { this.board(); return; } b.asked = true; this.emit('ask', { isle: b.to }); } // z domu sa leti hned, pyta sa len na ceste domov
      else if (!p.dead && dy < 2 && dy > -1.6) { const n = pen({ x: b.x, z: b.z, w: 2.2, round: true }, p.x, p.z, 0.45); if (n) this.bump(n, false); }
    }
    if (b.st === 'fly') {
      const I = ISLES[b.to], O = ISLES[1 - b.to], tx = I.x - b.x, tz = I.z - b.z, d = hyp(tx, tz), aim = Math.atan2(tx, tz), L = hyp(I.x - O.x, I.z - O.z), k = Math.max(0, Math.min(1, ((b.x - O.x) * (I.x - O.x) + (b.z - O.z) * (I.z - O.z)) / L / L)), off = hyp(b.x - O.x - (I.x - O.x) * k, b.z - O.z - (I.z - O.z) * k);
      if (off > 95 && !b.lost) { b.lost = true; this.emit('lost'); } if (off < 70) b.lost = false; // privelmi daleko sa sama vrati
      const ml = hyp(inp.mx || 0, inp.mz || 0); let want = b.t < 1.6 ? b.yaw0 : b.lost ? aim : ml > 0.2 ? Math.atan2(inp.mx, inp.mz) : b.yaw, w = Math.max(-1.5, Math.min(1.5, wrap(want - b.yaw) * 2.5)); b.w = (b.w || 0) + (w - (b.w || 0)) * Math.min(1, dt * 5); b.yaw = wrap(b.yaw + b.w * dt); b.roll += (-b.w * 0.42 - b.roll) * Math.min(1, dt * 5);
      b.sp += (15 - b.sp) * Math.min(1, dt * 1.2); const ox = b.x, oz = b.z; b.x += Math.sin(b.yaw) * b.sp * dt; b.z += Math.cos(b.yaw) * b.sp * dt;
      for (const q of this.pencils) { const n = pen({ x: q.x, z: q.z, w: 6, round: true }, b.x, b.z, 4 + b.y * 0.12); if (n && b.y < q.L + 4) { b.x += n[0] * n[2]; b.z += n[1] * n[2]; } }
      const low = this.low(b), v = inp.jump ? 8 : inp.crouch ? -8 : b.y < Math.min(13, 4 + b.t * 5) && b.t < 4 ? 5 : 0; b.vy += (v - b.vy) * Math.min(1, dt * 3.5); if (b.y < low) b.vy = Math.max(b.vy, Math.min(14, (low - b.y) * 4)); if (b.y > 36) b.vy = Math.min(b.vy, -2);
      b.y += b.vy * dt; b.pitch += (-b.vy * 0.045 - b.pitch) * Math.min(1, dt * 5);
      Object.assign(p, { vx: (b.x - ox) / dt, vz: (b.z - oz) / dt, vy: b.vy });
      const n = ISLES.findIndex(i => hyp(b.x - i.x, b.z - i.z) < i.r - 9), down = b.t > 3 && n >= 0 && (n === b.to && d < I.r - 12 || inp.crouch && b.y < low + 0.6);
      if (down) { b.st = 'land'; b.at = n; const s = this.spot(b.x + Math.sin(b.yaw) * 9, b.z + Math.cos(b.yaw) * 9, n); this.glide(s, Math.max(1.8, hyp(s.x - b.x, s.y - b.y, s.z - b.z) / 9), b.yaw); this.emit('landing', { isle: n }); }
    }
    if (p.mode === 'ride') { p.yaw = b.yaw; p.x = b.x; p.z = b.z; p.y = b.y + 1.5; }
  }
  place() { const s = this.start; Object.assign(this.p, { x: s.x, y: ground(s.x, s.z), z: s.z, vx: 0, vy: 0, vz: 0, yaw: s.yaw, on: true, block: null, coy: 0, buf: 0, chain: 0, chainT: 0, mode: 'normal', wall: null, wallT: 0, lock: 0, dead: 0, pound: 0 }); }
  home(e) { Object.assign(e, { x: e.hx, z: e.hz, y: ground(e.hx, e.hz), yaw: e.id * 2, st: 'idle', t: 0, dg: 0, hp: e.boss ? BOSS.hp : E.hp - (e.ball ? 1 : 0), imm: 0, sp: 0, side: 0, wait: 1, tx: e.hx, tz: e.hz, gone: false, block: null, j: null, drop: false, stuck: 0, think: 0, vy: 0, go: 0, tire: 0, cd: 2 }); }
  spawnBoss() { // padne z neba na domovsky ostrov
    const p = this.p, l = hyp(p.x, p.z) || 1, s = this.spot(p.x - p.x / l * 17, p.z - p.z / l * 17, 0, 4.5), e = { hx: s.x, hz: s.z, id: this.enemies.length, ice: false, boss: true, k: BOSS.k }; this.home(e); e.y += 26; e.drop = true; e.yaw = Math.atan2(p.x - e.x, p.z - e.z); if (this.bossHp) e.hp = this.bossHp; this.enemies.push(e); this.boss = e; this.emit('boss', { x: e.x, y: e.y, z: e.z });
  }
  hurt(n, fx, fz) {
    const p = this.p; if (p.inv > 0 || p.dead > 0) return false; p.hp = Math.max(0, p.hp - n); p.inv = p.flash = 1.5;
    if (p.hp <= 0) { p.dead = 1.3; this.emit('die'); return true; }
    const dx = p.x - fx, dz = p.z - fz, l = hyp(dx, dz) || 1; p.vx = dx / l * 8; p.vz = dz / l * 8; p.vy = 7; p.on = false; p.block = null; p.coy = p.buf = 0; p.lock = 0.35; p.mode = 'normal'; p.cut = false; this.emit('hurt', { hp: p.hp }); return true;
  }
  bump(n, wall = true) { // odtlaci krokodila od objektu a zapamata stenu na odraz
    const p = this.p; if (!n) return; p.x += n[0] * n[2]; p.z += n[1] * n[2]; const v = p.vx * n[0] + p.vz * n[1];
    if (v < 0) { if (!p.on && v < -1 && wall) { p.wall = { x: n[0], z: n[1] }; p.wallT = 0.18; } p.vx -= v * n[0]; p.vz -= v * n[1]; }
  }
  walk(e, dx, dz, v, dt) { // krok Skraby; ked uviazne, zahne nabok
    const l = hyp(dx, dz); if (l < 0.05) { e.sp = 0; return; } let a = Math.atan2(dx, dz); if (e.sideT > 0) { e.sideT -= dt; a += e.side; }
    e.yaw += wrap(a - e.yaw) * Math.min(1, dt * 6); e.sp += (v - e.sp) * Math.min(1, dt * 5); e.go = e.sp * dt; this.slide(e, Math.sin(e.yaw), Math.cos(e.yaw), e.go);
  }
  slide(e, dx, dz, m) { // posun po zemi: nie do mora ani do strmeho svahu
    const I = ISLES[e.ice ? 1 : 0]; for (const [ax, d] of [['x', dx], ['z', dz]]) { const old = e[ax]; e[ax] += d * m; if (e.block) continue; const g = ground(e.x, e.z);
      if (Math.abs(g - e.y) > Math.abs(e[ax] - old) * 1.6 + 0.02 || hyp(e.x - I.x, e.z - I.z) > I.r - 8) e[ax] = old; else e.y = g; }
  }
  bad(e, x = e.x, y = e.y, z = e.z, yaw = e.yaw, skip = e.block, cats = true) { // najhlbsi prienik tela Skraby s okolim
    let m = null; const K = e.k || 1, s = Math.sin(yaw), c = Math.cos(yaw);
    for (const [o0, r0, h0] of BODY) { const o = o0 * K, r = r0 * K, h = h0 * K, cx = x + s * o, cz = z + c * o;
      for (const b of this.blocks) if (b !== skip && Math.abs(b.x - cx) < b.w / 2 + K && Math.abs(b.z - cz) < b.d / 2 + K && topAt(b, cx, cz) > y + 0.08 && b.y - b.h < y + h) { const n = pen(b, cx, cz, r); if (n && n[2] > 0.004 && (!m || n[2] > m[2])) m = n; }
      if (cats) for (const f of this.enemies) if (f !== e && !f.gone && f.st !== 'dead' && Math.abs(f.y - y) < 1.5) { const n = pen({ x: f.x, z: f.z, w: 1.8 * (f.k || 1), round: true }, cx, cz, r); if (n && n[2] > 0.004 && (!m || n[2] > m[2])) m = n; }
    } return m;
  }
  taken(e, j) { return this.enemies.some(f => { if (f === e || f.gone || f.st === 'dead') return false; const to = f.st === 'air' ? f.j : { to: f.block, x1: f.x, z1: f.z, y1: f.y }; return (j.to && j.to === to.to && j.to.w < 7) || (Math.abs(j.y1 - to.y1) < 2 && hyp(j.x1 - to.x1, j.z1 - to.z1) < 3.2); }); } // dve Skraby nemozu skocit na to iste miesto
  settle(e, ox, oy, oz, oyaw, dt) { // telo nikdy neostane v objekte
    const go = e.go || 0; e.go = 0; let n; for (let i = 0; i < 8 && (n = this.bad(e)); i++) { e.x += n[0] * (n[2] + 0.002); e.z += n[1] * (n[2] + 0.002); }
    for (let i = 0; i < 6 && (n = this.bad(e, e.x, e.y, e.z, e.yaw, e.block, false)); i++) { e.x += n[0] * (n[2] + 0.002); e.z += n[1] * (n[2] + 0.002); } // stena ma prednost pred druhou mackou
    const b = e.block; if (b) { const m = 0.6; if (b.round) { const l = hyp(e.x - b.x, e.z - b.z), R = b.w / 2 - 1.1; if (l > R) { e.x = b.x + (e.x - b.x) * R / l; e.z = b.z + (e.z - b.z) * R / l; } } else { e.x = Math.max(b.x - b.w / 2 + m, Math.min(b.x + b.w / 2 - m, e.x)); e.z = Math.max(b.z - b.d / 2 + m, Math.min(b.z + b.d / 2 - m, e.z)); } }
    const bad = (...q) => 4 * (this.bad(e, ...q, e.block, false)?.[2] || 0) + (this.bad(e, ...q)?.[2] || 0), now = bad(e.x, e.y, e.z, e.yaw); if (now > 0.03 && now > bad(ox, oy, oz, oyaw)) { e.x = ox; e.z = oz; e.yaw = oyaw; }
    if (!e.drop) e.y = b ? topAt(b, e.x, e.z) : ground(e.x, e.z);
    if (go > 0.001) { const w = hyp(e.x - ox, e.z - oz) < go * 0.35; e.stuck = w ? e.stuck + dt : 0; if (e.stuck > 0.15 && !(e.sideT > 0)) { e.side = (Math.random() < 0.5 ? 1 : -1) * 1.5; e.sideT = 0.8; e.stuck = 0; } }
  }
  // ---- skakanie Skraby na objekty ----
  at(j, t) { const u = Math.max(0, Math.min(1, (t - j.ta) / (j.tb - j.ta))); return [j.x0 + (j.x1 - j.x0) * u, j.y0 + j.vy * t - CG / 2 * t * t, j.z0 + (j.z1 - j.z0) * u]; }
  leap(e, x1, z1, to) { // oblúk skoku, alebo null ked by do niecoho narazila
    const y0 = e.y, y1 = to ? topAt(to, x1, z1) : ground(x1, z1), ap = Math.max(y0, to ? to.y : y1) + 1, vy = Math.sqrt(2 * CG * (ap - y0)), T = vy / CG + Math.sqrt(2 * (ap - y1) / CG), yaw = Math.atan2(x1 - e.x, z1 - e.z);
    const hi = to ? to.y : y1, up = Math.sqrt(2 * (ap - hi) / CG), j = { x0: e.x, y0, z0: e.z, x1, y1, z1, vy, T, to, yaw, ta: hi > y0 + 0.2 ? vy / CG - up : 0, tb: y1 < y0 - 0.2 ? 2 * vy / CG : T };
    for (let i = 0; i <= 14; i++) { const t = T * i / 14, [x, y, z] = this.at(j, t), q = y >= hi - 0.25 && t >= j.ta ? to : null; if (this.blocks.some(b => b !== q && b !== e.block && BODY.some(([o, r, h]) => { const cx = x + Math.sin(yaw) * o, cz = z + Math.cos(yaw) * o; return topAt(b, cx, cz) > y + 0.15 && b.y - b.h < y + h && (pen(b, cx, cz, r)?.[2] || 0) > 0.12; }))) return null; }
    if (e.block && !to && this.bad(e, x1, y1, z1, yaw, null)) return null; return j;
  }
  plan(e, T, tx, tz) { // najkratsia cesta po objektoch; vrati skok alebo miesto, kam ma podist
    const N = this.nodes ||= this.blocks.filter(b => !b.low && Math.min(b.w, b.d) >= 3); if (T && !N.includes(T)) T = null; if (T === e.block) return null;
    const from = new Map([[e.block, null]]), Q = [e.block], R = 6;
    while (Q.length && !from.has(T)) { const a = Q.shift(), y = a ? a.y : null; if (a && !from.has(null)) { from.set(null, a); Q.push(null); }
      for (const b of N) if (!from.has(b) && (a ? gap(a, b) < 5.5 && b.y - y <= R : b.y - ground(b.x, b.z) <= R)) { from.set(b, a); Q.push(b); } }
    if (!from.has(T)) return null; let n = T; while (from.get(n) !== e.block) n = from.get(n);
    if (n) { const m = 1, h = (c, s, v) => Math.max(c - Math.max(0, s / 2 - m), Math.min(c + Math.max(0, s / 2 - m), v)); let x = h(n.x, n.w, e.x), z = h(n.z, n.d, e.z); if (n.round) { x = n.x + (x - n.x) * 0.4; z = n.z + (z - n.z) * 0.4; } if (hyp(x - e.x, z - e.z) < 7.5) { const j = this.leap(e, x, z, n); if (j) return { j }; } return { x, z }; }
    const a0 = Math.atan2(tx - e.x, tz - e.z), B = e.block; for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const s = Math.sin(a0 + o), c = Math.cos(a0 + o); let l = 1; while (l < 12 && over(B, e.x + s * l, e.z + c * l, 1.9)) l += 0.3; const x = e.x + s * l, z = e.z + c * l; const I = ISLES[e.ice ? 1 : 0]; if (hyp(x - I.x, z - I.z) > I.r - 9) continue; const j = this.leap(e, x, z, null); if (j) return { j }; }
    return null;
  }
  hop(e, T, tx, tz, dt) { // true = prave sa chysta skocit; inak vrati bod, kam ist
    if ((e.think -= dt) <= 0) { e.think = 0.2; e.way = this.plan(e, T, tx, tz); } const w = e.way; if (!w) return null; if (w.j) { e.way = null; e.jT = [T, tx, tz]; e.st = 'prep'; e.t = 0; e.face = w.j.yaw; return true; } return w;
  }
  touch(e, dt) { // krokodil a Skraba do seba nezachadzaju
    const p = this.p, dy = p.y - e.y, K = e.k || 1; if (e.gone || e.st === 'dead' || p.dead > 0 || dy > (e.boss ? 1.5 : 1.35) || dy < -P.h || (!p.on && p.vy < 0 && dy > (e.boss ? 1.2 : 0.7))) return;
    for (const [o0, r0] of BODY.slice(0, 3)) { const o = o0 * K, r = r0 * K, x = e.x + Math.sin(e.yaw) * o, z = e.z + Math.cos(e.yaw) * o, n = pen({ x, z, w: r * 2, round: true }, p.x, p.z, 0.45); if (!n) continue;
      const ox = p.x, oz = p.z, k = Math.min(n[2], dt * 11); p.x += n[0] * k; p.z += n[1] * k; const v = p.vx * n[0] + p.vz * n[1]; if (v < 0) { p.vx -= v * n[0]; p.vz -= v * n[1]; }
      if (this.blocks.some(b => topAt(b, p.x, p.z) > p.y + 0.35 && b.y - b.h < p.y + P.h && pen(b, p.x, p.z, P.r - 0.02)) || Math.abs(ground(p.x, p.z) - ground(ox, oz)) > k * 1.6) { p.x = ox; p.z = oz; if (e.st !== 'air') { const a = [e.x, e.y, e.z, e.yaw]; e.x -= n[0] * k; e.z -= n[1] * k; this.settle(e, ...a, dt); } } }
  }
  foes(dt) {
    const p = this.p; p.inv = Math.max(0, p.inv - dt); p.flash = Math.max(0, p.flash - dt);
    for (const e of this.enemies) { if (e.gone || (e.st === 'idle' && hyp(e.x - p.x, e.z - p.z) > 70)) continue; if (e.block?.move && e.st !== 'air') { e.x += e.block.dx; e.y += e.block.dy; e.z += e.block.dz; } const a = [e.x, e.y, e.z, e.yaw]; this.foe(e, dt); if (!e.gone && e.st !== 'air') this.settle(e, ...a, dt); this.touch(e, dt); }
    for (const h of this.hearts) if (!h.got && !p.dead && p.hp < HP && hyp(h.x - p.x, h.y - p.y - 0.7, h.z - p.z) < 1.3) { h.got = true; p.hp = Math.min(HP, p.hp + 2); this.emit('heal', { x: h.x, y: h.y, z: h.z }); }
  }
  foe(e, dt) {
    const p = this.p, go = s => { e.st = s; e.t = 0; }, K = e.k || 1, at = o => ({ x: e.x, y: e.y, z: e.z, id: e.id, big: !!e.boss, ...o }); e.t += dt; e.imm = Math.max(0, e.imm - dt);
    if (e.drop) { let s = null, h = ground(e.x, e.z); for (const b of this.blocks) if (!b.low && over(b, e.x, e.z)) { const t = topAt(b, e.x, e.z); if (t > h && t <= e.y + 0.1) { h = t; s = b; } } e.y -= dt * 13; if (e.y <= h) { e.y = h; e.block = s; e.drop = false; if (e.boss) { go('alert'); this.emit('bossland', at()); } } else if (e.boss) return; }
    if (e.st === 'dead') { e.sp = 0; if (e.t > 1.1) { e.gone = true; this.emit('poof', at()); if (!e.boss && this.enemies.filter(q => q.gone && !q.boss).length % E.heart === 0) this.hearts.push({ x: e.x, y: e.y + 0.9, z: e.z }); if (e.boss) { this.lvl = 4; this.emit('win', { clock: [...this.clock] }); } } return; }
    const dx = p.x - e.x, dz = p.z - e.z, dy = p.y - e.y, d = hyp(dx, dz), far = hyp(p.x - e.hx, p.z - e.hz), near = d < E.sight && far < E.leash, sees = !p.dead && (e.boss || (near || e.hunt > 0 && this.isle(p.x, p.z) === (e.ice ? 1 : 0)) && Math.abs(dy) < 8); e.hunt = p.dead ? 0 : Math.max(0, (e.hunt || 0) - dt);
    const fw = dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw), sd = dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw); // je dlhsia ako sirsia
    // po troch zasahoch (velka uz po prvom) uhne pred kazdym skokom; trafit sa da, len ked potom lape dych
    const mad = e.hp <= (e.boss ? BOSS.mad : E.mad), above = !p.on && !p.dead && hyp(fw / 1.8, sd / 1.25) < K; e.dg = Math.max(0, e.dg - dt); e.cd -= dt;
    if (mad && !p.on && !p.dead && !['pant', 'dodge', 'air', 'dead'].includes(e.st) && dy > 0.7 && (above && p.vy < 0 && dy < E.top * K + 0.25 - p.vy * 0.2 || e.dg <= 0 && d < 3.6 * K && p.vy < 5 && ['chase', 'scratch', 'back', 'alert', 'throw'].includes(e.st))) {
      if (!(e.tire > 0)) e.tire = e.boss ? e.hp <= 3 ? 3 : e.hp <= 6 ? 2 : 1 : 1; [e.dx, e.dz] = this.aside(e, dx, dz, d); e.dg = e.boss ? 1.6 : 3.2; e.led = false; go('dodge'); this.emit('dodge', at()); return; }
    // skok na chrbat
    if ((!mad || e.st === 'pant') && !p.on && !p.dead && p.vy < 0 && e.imm <= 0 && hyp(fw / 1.8, sd / 1.25) < K && dy > (e.boss ? 1.35 : 0.75) && dy < E.top * K + 0.25) {
      e.hp--; e.imm = 0.45; p.vy = 12.5; p.mode = 'normal'; p.cut = false; p.chain = 0; p.pound = 0; p.inv = Math.max(p.inv, 0.5); p.y = e.y + E.top * K; if (e.boss && (e.hp === 6 || e.hp === 3)) this.hearts.push({ x: p.x - Math.sin(e.yaw) * 5, y: ground(p.x - Math.sin(e.yaw) * 5, p.z - Math.cos(e.yaw) * 5) + 0.9, z: p.z - Math.cos(e.yaw) * 5 }); if (e.st === 'air') { e.drop = true; e.block = null; }
      e.dg = e.tire = 0; go(e.hp > 0 ? 'stun' : 'dead'); this.emit(e.hp > 0 ? 'stomp' : 'kill', at({ hp: e.hp })); return;
    }
    if (p.on && (e.st === 'dodge' || e.st === 'guard')) e.led = true; // krokodil uz dopadol
    const angry = e.boss ? Math.min(7, BOSS.speed + (BOSS.hp - e.hp) * 0.25) : Math.min(7.2, E.speed + (E.hp - e.hp) * 0.35), turn = (a, k) => { e.yaw += wrap(a - e.yaw) * Math.min(1, dt * k); };
    if (e.st === 'stun') { e.sp = 0; if (e.t > (mad ? 0.75 : 1.1)) go(sees ? 'chase' : 'back'); }
    else if (e.st === 'dodge') { e.sp = 0; this.slide(e, e.dx, e.dz, 10.5 * dt); if (e.t > 0.36) go('guard'); }
    else if (e.st === 'guard') { // kym je krokodil vo vzduchu, striehne a uhne znova; tym istym skokom ju netrafi. Velka uhne aj pred dalsimi skokmi, kym sa unavi.
      e.sp = 0; turn(Math.atan2(dx, dz), 8); if (e.led || p.dead || e.t > 2.5) { if (--e.tire > 0) { e.dg = 0; go('chase'); } else go('pant'); } }
    else if (e.st === 'pant') { e.sp = 0; turn(Math.atan2(dx, dz), 4); if (e.t > (e.boss ? 0.95 + e.hp * 0.03 : 1.1)) go(sees ? 'chase' : 'back'); }
    else if (e.st === 'throw') { // za kazde tri vzate zivoty ma velka Skraba jedno klbko vlny navyse
      const N = this.wool(e); e.sp = 0; turn(Math.atan2(dx, dz), 8); if (e.n < N && e.t > 0.55 + e.n * 0.4) { e.n++; this.toss(e); } if (e.t > 0.5 + N * 0.4) { e.cd = 5.2 - N * 0.7; go('chase'); }
    }
    else if (e.st === 'alert') { e.sp = 0; turn(Math.atan2(dx, dz), 10); if (e.t > 0.55) go('chase'); }
    else if (e.st === 'prep') { // prikrci sa a skoci
      e.sp = 0; turn(e.face, 16); if (e.t > 0.32) { const w = this.plan(e, ...e.jT); if (w?.j && !this.taken(e, w.j)) { e.j = w.j; e.vy = w.j.vy; e.yaw = w.j.yaw; e.block = null; go('air'); this.emit('leap', at()); } else { e.think = 0.4; go(p.dead ? 'back' : 'chase'); } }
    } else if (e.st === 'air') {
      const j = e.j; if (j.to?.move) { j.x1 += j.to.dx; j.z1 += j.to.dz; j.y1 = topAt(j.to, j.x1, j.z1); } [e.x, e.y, e.z] = this.at(j, Math.min(e.t, j.T)); e.vy = j.vy - CG * e.t; turn(j.yaw, 12);
      if (e.t >= j.T) { e.block = j.to; e.x = j.x1; e.y = j.y1; e.z = j.z1; e.sp = 0; e.think = 0; go('land'); this.emit('catland', at()); }
    } else if (e.st === 'land') { if (e.t > 0.22) go(sees ? 'chase' : 'back'); }
    else if (e.st === 'chase') {
      if (p.dead || !e.boss && !(e.hunt > 0) && (d > E.sight * 1.7 || far > E.leash + 4)) { go('back'); return; }
      if (d < (E.reach - 0.25) * (e.boss ? 1.5 : 1) && Math.abs(dy) < 1.4 * K) { go('scratch'); e.n = 0; this.emit('scratch', at()); return; }
      if (e.boss && e.cd <= 0 && d > 4 && d < 45 && this.wool(e)) { e.n = 0; go('throw'); this.emit('windup', at()); return; }
      const w = e.boss ? null : this.hop(e, p.sup, p.x, p.z, dt); if (w === true) return; const o = !w && e.pal2 && !e.pal2.gone && e.pal2.st !== 'dead' && d > 4 ? Math.min(5, d * 0.5) / d * e.flank : 0, x = w ? w.x - e.x : dx - dz * o, z = w ? w.z - e.z : dz + dx * o, /* dvojica ide kazda z inej strany */ near = hyp(x, z) < (w ? 0.3 : 1.2 * K); this.walk(e, near ? 0 : x, near ? 0 : z, angry, dt);
    } else if (e.st === 'scratch') { // naprah a potom lava a prava packa
      e.sp *= Math.exp(-dt * 10); if (e.t < E.wind) turn(Math.atan2(dx, dz), 7);
      for (const [i, T] of [E.wind, E.wind + 0.24].entries()) if (e.n === i && e.t >= T) { e.n++; this.emit('claw', at({ n: i })); if (d < (E.reach + 0.2) * (e.boss ? 1.5 : 1) && Math.abs(dy) < 1.4 * K && Math.abs(wrap(Math.atan2(dx, dz) - e.yaw)) < 1.1) this.hurt(e.boss ? 2 : 1, e.x, e.z); }
      if (e.t > E.dur) go('chase');
    } else {
      if (sees && (e.boss || this.pack(e).length < 2)) { go('alert'); this.emit('alert', at()); if (!e.boss) this.call(e); return; } // naraz idu najviac dve
      if (e.block) { e.st = 'back'; if (this.hop(e, null, e.hx, e.hz, dt) !== true) e.sp = 0; return; }
      if (e.st === 'back' && hyp(e.hx - e.x, e.hz - e.z) < 2) { go('idle'); if (!e.boss) e.hp = E.hp - (e.ball ? 1 : 0); e.wait = 1; }
      if (e.st === 'back') this.walk(e, e.hx - e.x, e.hz - e.z, 3.5, dt);
      else if (e.wait > 0) { e.wait -= dt; e.sp = 0; if (e.wait <= 0) { const a = Math.random() * 6.283, r = 1 + Math.random() * 5; e.tx = e.hx + Math.cos(a) * r; e.tz = e.hz + Math.sin(a) * r; e.t = 0; } }
      else if (hyp(e.tx - e.x, e.tz - e.z) < 0.6 || e.t > 6) e.wait = 1 + Math.random() * 2; else this.walk(e, e.tx - e.x, e.tz - e.z, 1.7, dt);
    }
  }
  pack(e) { return this.enemies.filter(f => f !== e && !f.gone && !f.boss && f.ice === e.ice && !['idle', 'back', 'dead'].includes(f.st)); }
  call(e) { // Skraba si zavola na pomoc najblizsiu volnu a idu na krokodila spolu
    if (e.hunt > 0 || this.pack(e).length) return; let f = null, D = 32; for (const q of this.enemies) if (q !== e && !q.gone && !q.boss && !q.ice === !e.ice && ['idle', 'back'].includes(q.st) && !q.block) { const l = hyp(q.x - e.x, q.z - e.z); if (l < D) { D = l; f = q; } } if (!f) return;
    f.st = 'alert'; f.t = 0; f.hunt = 14; f.pal2 = e; e.pal2 = f; e.flank = 1; f.flank = -1; this.emit('call', { x: f.x, y: f.y, z: f.z, id: f.id });
  }
  wool(e) { return Math.floor((BOSS.hp - e.hp) / 3); }
  aside(e, dx, dz, d) { // kam uhnut: nabok alebo dozadu, tam kde je najviac miesta
    const p = this.p, l = d || 1, s = (p.vx * dz - p.vz * dx) > 0 ? 1 : -1, I = ISLES[e.ice ? 1 : 0]; let best = null, B = -1;
    for (const [x, z] of [[-dz * s, dx * s], [dz * s, -dx * s], [-dx, -dz]]) { let m = 0; for (let r = 0.6; r < 3.9; r += 0.6) { const X = e.x + x / l * r, Z = e.z + z / l * r; if (e.block ? !over(e.block, X, Z, -0.5) : hyp(X - I.x, Z - I.z) > I.r - 8 || this.bad(e, X, e.y, Z)) break; m = r; } if (m > B + 0.1) { B = m; best = [x / l, z / l]; } } return best;
  }
  toss(e) { const p = this.p, x = e.x + Math.sin(e.yaw) * 2, z = e.z + Math.cos(e.yaw) * 2, y = e.y + 2.4, d = hyp(p.x - x, p.z - z), T = Math.max(0.4, Math.min(2, d / 14)), k = T * 0.4; this.yarns.push({ x, y, z, vx: (p.x + p.vx * k - x) / T, vz: (p.z + p.vz * k - z) / T, vy: (p.y + 0.8 - y) / T + 8 * T, t: 0 }); this.emit('yarn', { x, y, z }); }
  wools(dt) { // letiace klbka: trafene berie pol srdiecka
    const p = this.p; if (!this.yarns.length) return; if (p.dead || this.boss?.st === 'dead') { this.yarns.length = 0; return; }
    for (const q of this.yarns) { q.t += dt; q.x += q.vx * dt; q.z += q.vz * dt; q.vy -= 16 * dt; q.y += q.vy * dt; if (hyp(q.x - p.x, q.y - p.y - 0.8, q.z - p.z) < 1 && this.hurt(1, q.x - q.vx, q.z - q.vz)) q.end = true; else if (q.t > 5 || q.y < ground(q.x, q.z) + 0.3 || this.blocks.some(b => over(b, q.x, q.z, 0.2) && q.y < topAt(b, q.x, q.z) + 0.2 && q.y > b.y - b.h)) q.end = true; if (q.end) this.emit('yarnend', { x: q.x, y: q.y, z: q.z }); }
    this.yarns = this.yarns.filter(q => !q.end);
  }
  // ---- snehuliak: pride, ked su zimne hviezdy a mince hotove, chodi za hracom a do kazdej Skraby hodi jednu gulu. Doma sa roztopi. ----
  mate(dt) {
    const p = this.p, m = this.pal, B = this.ball; m.t += dt;
    if (B) { const e = B.e; B.t += dt; const k = Math.min(1, B.t / B.T); B.x = B.x0 + (e.x - B.x0) * k; B.z = B.z0 + (e.z - B.z0) * k; B.y = B.y0 + (e.y + 1.1 - B.y0) * k + Math.sin(k * Math.PI) * 1.6;
      if (k >= 1) { this.ball = null; if (!e.gone && e.st !== 'dead') { e.hp--; e.imm = 0.45; if (e.st === 'air') { e.drop = true; e.block = null; } e.st = e.hp > 0 ? 'stun' : 'dead'; e.t = 0; this.emit(e.hp > 0 ? 'snowhit' : 'kill', { x: e.x, y: e.y, z: e.z, id: e.id, hp: e.hp }); } } }
    if (m.st === 'ride' || m.st === 'stay' || m.st === 'left' || m.st === 'gone') return;
    if (m.st === 'melt') { m.sp = 0; if (m.t > MELT) { m.st = 'left'; this.emit('melted', { x: m.x, y: m.y, z: m.z }); } return; }
    if (m.st === 'warm') { m.sp = 0; if (m.t > 2.2) { m.st = 'melt'; m.t = 0; this.emit('melt', { x: m.x, y: m.y, z: m.z }); } return; }
    const n = this.isle(p.x, p.z), here = p.mode !== 'ride' && !p.dead && n === 1, d = hyp(p.x - m.x, p.z - m.z);
    if (m.st === 'none' || m.st === 'away') { if (here && p.on && (m.st === 'away' || this.iceDone())) { const s = this.spot(p.x - Math.sin(p.yaw + 0.7) * 3.5, p.z - Math.cos(p.yaw + 0.7) * 3.5, n, 1.2), first = m.st === 'none'; Object.assign(m, s, { st: 'walk', t: 0, sp: 0, stuck: 0, ice: true, yaw: Math.atan2(p.x - s.x, p.z - s.z) }); this.emit(first ? 'snehuliak' : 'snehuliakback', { x: m.x, y: m.y, z: m.z }); } return; }
    if (p.mode === 'ride' || (here && d > 32) || (here && p.on && !p.block && m.stuck > 2)) { m.st = 'away'; return; }
    const face = (x, z) => { m.yaw += wrap(Math.atan2(x - m.x, z - m.z) - m.yaw) * Math.min(1, dt * 9); };
    if (m.st === 'throw') { m.sp = 0; const e = m.e; if (e.gone || e.st === 'dead') { m.st = 'walk'; return; } face(e.x, e.z); if (m.t > 0.45 && !e.ball) { e.ball = true; const l = hyp(e.x - m.x, e.z - m.z); this.ball = { e, t: 0, T: Math.max(0.25, l / 15), x0: m.x, y0: m.y + 2, z0: m.z, x: m.x, y: m.y + 2, z: m.z }; this.emit('throw', { x: m.x, y: m.y, z: m.z }); } if (m.t > 0.8) m.st = 'walk'; return; }
    if (!this.ball && !p.dead) { const e = this.enemies.find(e => !e.gone && !e.ball && e.st !== 'dead' && hyp(e.x - m.x, e.z - m.z) < 13 && Math.abs(e.y - m.y) < 6); if (e) { m.st = 'throw'; m.t = 0; m.e = e; return; } }
    const f = this.look ?? p.yaw, gx = p.x - Math.cos(f) * 3 + Math.sin(f) * 1.2, gz = p.z + Math.sin(f) * 3 + Math.cos(f) * 1.2, gd = hyp(gx - m.x, gz - m.z); // miesto po boku, aby nestal pred kamerou
    if (gd > 1.6) m.mv = true; else if (gd < 0.4) m.mv = false; const want = m.mv ? Math.min(9.5, 1.5 + gd * 1.8) : 0, ox = m.x, oz = m.z; m.sp += (want - m.sp) * Math.min(1, dt * 7); if (m.sp < 0.15) m.sp = 0; if (m.sp > 1) face(gx, gz); else if (d > 1) face(p.x, p.z);
    let a = Math.atan2(gx - m.x, gz - m.z); if (m.sideT > 0) { m.sideT -= dt; a += m.side; } m.block = null; this.slide(m, Math.sin(a), Math.cos(a), m.sp * dt); if (d < 1.4 && p.mode !== 'ride' && Math.abs(p.y - m.y) < 1.6) { m.x += (m.x - p.x) / (d || 1) * (1.4 - d); m.z += (m.z - p.z) / (d || 1) * (1.4 - d); }
    for (let i = 0; i < 4; i++) { let q = null; for (const b of this.blocks) if (Math.abs(b.x - m.x) < b.w / 2 + 1 && Math.abs(b.z - m.z) < b.d / 2 + 1 && b.y > m.y + 0.1 && b.y - b.h < m.y + 2.2) { const n = pen(b, m.x, m.z, 0.85); if (n && (!q || n[2] > q[2])) q = n; } for (const e of this.enemies) if (!e.gone && e.st !== 'dead' && Math.abs(e.y - m.y) < 1.5) { const n = pen({ x: e.x, z: e.z, w: 1.8, round: true }, m.x, m.z, 0.85); if (n && (!q || n[2] > q[2])) q = n; } if (!q) break; m.x += q[0] * (q[2] + 0.002); m.z += q[1] * (q[2] + 0.002); }
    m.y = ground(m.x, m.z); if (m.sp > 1 && hyp(m.x - ox, m.z - oz) < m.sp * dt * 0.35) { m.stuck += dt; if (!(m.sideT > 0) && m.stuck > 0.15) { m.side = (Math.random() < 0.5 ? 1 : -1) * 1.4; m.sideT = 0.7; } } else m.stuck = Math.max(0, m.stuck - dt * 0.5);
  }
  emit(t, o = {}) { this.ev.push({ t, x: this.p.x, y: this.p.y, z: this.p.z, ...o }); }
  floor(x, z, y) { let h = ground(x, z); for (const b of this.blocks) if (over(b, x, z, 0.1)) { const t = topAt(b, x, z); if (t <= y + 0.3 && t > h) h = t; } return h; }
  // inp: mx,mz smer vo svete; jump/crouch drzane; jumpP/crouchP prave stlacene
  step(dt, inp) {
    const p = this.p; this.t += dt; if (this.run && this.lvl < 4 && this.boss?.st !== 'dead') this.clock[this.lvl - 1] += dt;
    if (this.lvl === 3 && !this.boss && !p.dead && p.on && p.mode !== 'ride' && this.isle(p.x, p.z) === 0 && this.pal.st !== 'warm' && this.pal.st !== 'melt' && (this.bossT += dt) > 3) this.spawnBoss();
    for (const b of this.blocks) if (b.move) { const k = Math.sin(this.t * 2 * Math.PI / b.move.per), x = b.bx + b.move.x * k, y = b.by + b.move.y * k, z = b.bz + b.move.z * k; b.dx = x - b.x; b.dy = y - b.y; b.dz = z - b.z; b.x = x; b.y = y; b.z = z; }
    this.foes(dt); this.wools(dt); this.mate(dt); this.dove(dt, inp); if (p.mode === 'ride') { p.dead = 0; return; }
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { if (p.hp <= 0) { p.hp = HP; for (const e of this.enemies) if (!e.gone && !e.boss) this.home(e); } p.inv = p.flash = 1.5; this.place(); this.emit('respawn'); } return; }
    if (p.on && p.block) { p.x += p.block.dx; p.z += p.block.dz; p.y = topAt(p.block, p.x, p.z); }
    if (p.on) p.sup = p.block;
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
    const hit = b => (b.round ? over(b, p.x, p.z, P.r) : p.x + P.r > b.x - b.w / 2 && p.x - P.r < b.x + b.w / 2 && p.z + P.r > b.z - b.d / 2 && p.z - P.r < b.z + b.d / 2) && p.y < topAt(b, p.x, p.z) - 0.001 && p.y + P.h > b.y - b.h;
    const wasOn = p.on;
    const axis = (ax, v, half) => {
      const old = p[ax]; p[ax] += p[v] * dt;
      const g = ground(p.x, p.z);
      if (g > p.y + 0.02 && g - ground(ax === 'x' ? old : p.x, ax === 'z' ? old : p.z) > Math.abs(p[ax] - old) * 1.6) { p[ax] = old; p[v] = 0; } // prilis strme
      for (const b of this.blocks) if (hit(b)) {
        const tp = topAt(b, p.x, p.z); if (tp - p.y < 0.35 && p.vy <= 0) { p.y = tp; continue; }
        if (b.round) { this.bump(pen(b, p.x, p.z, P.r + 1e-4)); continue; }
        const s = p[ax] < b[ax] ? -1 : 1; p[ax] = b[ax] + s * (b[half] / 2 + P.r + 1e-4);
        if (!p.on && Math.abs(p[v]) > 1) { p.wall = ax === 'x' ? { x: s, z: 0 } : { x: 0, z: s }; p.wallT = 0.18; }
        p[v] = 0;
      }
    };
    axis('x', 'vx', 'w'); axis('z', 'vz', 'd');
    for (const [o, r, a, h] of CROC) for (const b of this.blocks) { // papula a chvost sa opru o stenu
      const x = p.x + Math.sin(p.yaw) * o, z = p.z + Math.cos(p.yaw) * o; if (topAt(b, x, z) < p.y + a || b.y - b.h > p.y + h) continue; const n = pen(b, x, z, r); if (!n) continue;
      const ox = p.x, oz = p.z; n[2] = Math.min(n[2], dt * 10); this.bump(n, o > 0); if (this.blocks.some(c => hit(c) && topAt(c, p.x, p.z) - p.y > 0.35)) { p.x = ox; p.z = oz; }
    }
    // kym sa hrac vo vzduchu tlaci do steny (aj papulou), odraz je stale pripraveny
    if (!p.on) for (const b of this.blocks) { if (Math.abs(b.x - p.x) > b.w / 2 + 1 || Math.abs(b.z - p.z) > b.d / 2 + 1 || topAt(b, p.x, p.z) < p.y + 0.4 || b.y - b.h > p.y + 1.3) continue; const n = pen(b, p.x, p.z, 0.95); if (!n) continue; const v = p.vx * n[0] + p.vz * n[1]; if (v < 0.5 && (v < -1 || mx * n[0] + mz * n[1] < -0.3)) { p.wall = { x: n[0], z: n[1] }; p.wallT = 0.22; } }
    const vy = p.vy; p.on = false; p.block = null; p.y += wasOn ? -0.02 : vy * dt;
    let top = ground(p.x, p.z), blk = null; const snap = wasOn ? 0.35 : 0;
    for (const b of this.blocks) if (Math.abs(b.x - p.x) < 9 && Math.abs(b.z - p.z) < 9 && hit({ ...b, y: b.y + snap })) { if (vy > 0 && p.y + P.h < b.y - b.h + 0.7) { p.y = b.y - b.h - P.h; p.vy = 0; } else { const tp = topAt(b, p.x, p.z); if (tp > top && tp - p.y < 0.6) { top = tp; blk = b; } } }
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
