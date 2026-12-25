// Paloma (holub) a male vtaky: modely z Higgsfieldu podla kresieb, kridla a let robi kod.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { pencil } from './pencil.js';
import glb from '../podklady/paloma.glb';
import glb2 from '../podklady/vtak.glb';
const S = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lerp = (y, X, Y) => { if (y <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (y <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (y - X[i - 1]) / (X[i] - X[i - 1]); return Y[Y.length - 1]; };
const V = (...a) => new THREE.Vector3(...a), SCALE = 1.75, FLOOR = 0.65;
// kridla v suradniciach modelu: rameno, smer ku koncu
const WING = { a: { o: [-0.357, 0.33, 0.286], l: [-0.441, -0.883, -0.162], s: -1 }, b: { o: [0.389, 0.475, 0.144], l: [0.151, -0.707, -0.691], s: 1 } }, MID = 0.36;
for (const k of Object.values(WING)) k.L = V(...k.l).normalize();
const m2 = k => [0, 1, 2].map(i => WING[k].o[i] + WING[k].L.getComponent(i) * MID);
const BONES = { body: [null, 0, 0, 0], head: ['body', 0, 0.5, 0.25], a1: ['body', ...WING.a.o], a2: ['a1', ...m2('a')], b1: ['body', ...WING.b.o], b2: ['b1', ...m2('b')], tail: ['body', 0, -0.27, -0.44], la: ['body', -0.165, -0.36, 0.13], lb: ['body', 0.115, -0.36, 0.04] }, IX = Object.keys(BONES);
const EY = [-0.35, -0.26, -0.16, 0, 0.2, 0.3, 0.42, 0.55], EL = [[0, -0.02, 0, 0, -0.01, -0.01, 0, 0.02], [0.2, 0.31, 0.37, 0.4, 0.385, 0.37, 0.35, 0.29], [0, -0.1, -0.05, 0, 0.06, 0.1, 0.145, 0.27], [0.3, 0.43, 0.49, 0.53, 0.52, 0.49, 0.44, 0.36]];
function weights(g) {
  const P = g.attributes.position, si = new Uint16Array(P.count * 4), sw = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = {}, [cx, ax, cz, az] = EL.map(t => lerp(y, EY, t)), e = Math.hypot((x - cx) / ax, (z - cz) / az);
    const k = e < 1.06 ? null : x < -0.2 && z > -0.02 && z < 0.47 && y < 0.52 && y > -0.42 ? 'a' : x > 0.2 && z < 0.2 && z > -0.6 && y < 0.58 && y > -0.2 ? 'b' : null;
    if (k) { const { o, L } = WING[k], t = (x - o[0]) * L.x + (y - o[1]) * L.y + (z - o[2]) * L.z, f = S(t, MID - 0.16, MID + 0.16), r = S(t, -0.12, 0.1); w[k + 1] = r * (1 - f); w[k + 2] = r * f; }
    else if (y > 0.38) w.head = S(y + (z - 0.25) * 0.35, 0.44, 0.68);
    else if (y < -0.24 && z < -0.3) w.tail = S(-z - y * 0.5, 0.52, 0.66);
    else if (y < -0.36 && z > -0.2) w[x < -0.02 ? 'la' : 'lb'] = S(-y, 0.36, 0.42);
    let sum = 0, n = 1; for (const b in w) if (w[b] > 0.001 && n < 4) { si[i * 4 + n] = IX.indexOf(b); sw[i * 4 + n++] = w[b]; sum += w[b]; } sw[i * 4] = Math.max(0, 1 - sum);
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
}
// letove kridlo: rady pierok a dva tmave pasy ako na kresbe
function bigTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, 512, 256); g.lineCap = 'round'; let s = 9; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = 'rgba(80,80,80,.3)'; for (let i = 0; i < 260; i++) { const x = R() * 512, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 30); g.stroke(); }
  g.fillStyle = 'rgba(48,48,48,.88)'; for (const x of [150, 262]) for (let y = 18; y < 215; y += 22) { g.beginPath(); g.ellipse(x + y * 0.12 + R() * 6, y, 21, 15, 0.1, 0, 7); g.fill(); }
  g.strokeStyle = '#4a4a4a'; g.lineWidth = 3.4; for (let r = 0; r < 4; r++) for (let i = -1; i < 18; i++) { const x = i * 30 + (r % 2) * 15, y = 24 + r * 27; g.beginPath(); g.arc(x + 15, y, 15, 0.1, 3.04); g.stroke(); }
  for (let i = 0; i < 16; i++) { const x = (i + 0.02) * 32; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x - 5, 190, x + 3, 138); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 16, 246); g.lineTo(x + 15, 160); g.stroke(); g.lineWidth = 3.4; }
  const G = g.createLinearGradient(400, 0, 512, 0); G.addColorStop(0, 'rgba(50,50,50,0)'); G.addColorStop(1, 'rgba(50,50,50,.6)'); g.fillStyle = G; g.fillRect(400, 0, 112, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let bigMat; function bigWing(s) {
  const L = 1.3, n = 64, m = 5, geo = new THREE.PlaneGeometry(1, 1, n, m), P = geo.attributes.position, U = geo.attributes.uv, base = []; bigMat ||= pencil(0.8, { map: bigTex(), local: true, scale: 1.1, side: THREE.DoubleSide });
  for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, v = 0.5 - P.getY(i), le = 0.13 + 0.2 * Math.sin(u * 2.3) - 0.42 * u * u, ch = (0.62 + 0.1 * Math.sin(u * 3.1)) * Math.pow(Math.max(0, 1 - u ** 5), 0.45) * (1 - 0.35 * u) + 0.02, te = 0.055 * Math.abs(Math.sin(u * 16 * Math.PI)) * v * v; base.push([u, L * u, le - (ch + te) * v, 0.07 * Math.sin(v * 2.6) * (1 - u * 0.6)]); U.setXY(i, u, 1 - v); }
  const g = new THREE.Group(), o = new THREE.Mesh(geo, bigMat); o.castShadow = true; o.frustumCulled = false; g.add(o);
  return { g, s, flap(a, b) { for (let i = 0; i < P.count; i++) { const [u, x, z, y] = base[i], k = a + b * u * 0.6; P.setXYZ(i, s * x * Math.cos(k), y + x * Math.sin(k), z); } P.needsUpdate = true; geo.computeVertexNormals(); } };
}
const load = async b => { let m; (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')).scene.traverse(o => { if (o.isMesh) m = o; }); return m; };
export async function loadPaloma() {
  const src = await load(glb), geo = src.geometry; weights(geo);
  const B = {}, wrap = new THREE.Group(), tip = new THREE.Group(), seat = new THREE.Object3D(), list = []; tip.scale.setScalar(SCALE); tip.rotation.order = 'YXZ'; wrap.add(tip); tip.add(seat);
  for (const n of IX) { const [p, x, y, z] = BONES[n], b = new THREE.Bone(), o = p ? BONES[p] : [0, 0, 0, 0]; b.position.set(x - o[1], y - o[2], z - o[3]); b.userData.p = b.position.clone(); B[n] = b; list.push(b); if (p) B[p].add(b); }
  const m = new THREE.SkinnedMesh(geo, pencil(0.8, { map: src.material.map, local: true, scale: 1.1 })); m.add(B.body); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(list)); m.castShadow = true; m.frustumCulled = false; tip.add(m);
  const cur = {}, v = (n, to, dt, k = 8) => (cur[n] = (cur[n] ?? to) + (to - (cur[n] ?? to)) * (1 - Math.exp(-dt * k))), wings = [1, -1].map(s => bigWing(s)); let ph = 0; for (const w of wings) tip.add(w.g);
  return { wrap, B, seat,
    update(dt, b, t) { // vrati true pri mavnuti kridlami
      const air = b.st === 'fly' || b.st === 'land' || b.st === 'come', near = b.st !== 'fly' && air && b.t / b.T > 0.8, up = v('up', air ? 1 : 0, dt, air ? 6 : 9), lean = v('lean', air ? near ? 0.1 : 0.72 : 0, dt, 5);
      const busy = v('busy', !air ? 0 : near || b.vy > 1.5 || b.t < 1.5 ? 1 : b.vy < -2 ? 0.12 : 0.5 + 0.35 * Math.sin(t * 0.7), dt, 3), old = Math.floor(ph / 6.283); ph += dt * (air ? 9 + busy * 7 : 3);
      const f = air ? Math.sin(ph) * (0.12 + busy * 0.62) + 0.12 : 0, f2 = air ? Math.sin(ph - 0.9) * (0.1 + busy * 0.5) : 0, idle = Math.sin(t * 1.7) * 0.02, tilt = lean + b.pitch;
      // na zemi zlozene kridla z modelu, v lete sa stiahnu a roztiahnu sa letove
      for (const k of ['a', 'b']) { const W = WING[k], b1 = B[k + 1], o = b1.userData.p, h = Math.min(1, up * 1.6); b1.rotation.z = idle * W.s; b1.scale.setScalar(Math.max(0.02, 1 - h)); b1.position.set(o.x + (W.s * 0.26 - o.x) * h, o.y + (0.24 - o.y) * h, o.z + (0.1 - o.z) * h); }
      const sp = S(up, 0.25, 0.95); for (const w of wings) { w.g.visible = sp > 0.02; if (!w.g.visible) continue; w.g.position.set(w.s * 0.25, 0.27, 0.14); w.g.rotation.set(-lean, w.s * (1 - sp) * 1.2, 0); w.g.scale.setScalar(0.15 + 0.85 * sp); w.flap(f, f2); }
      const look = b.st === 'wait' ? Math.sin(t * 0.8) * 0.45 : 0, peck = b.st === 'wait' ? Math.max(0, Math.sin(t * 0.9 + 2) - 0.9) * 4 : 0;
      B.head.rotation.order = 'YXZ'; B.head.rotation.set(v('hx', -lean * 0.85 + peck, dt, 9), -0.78 + v('hy', look + (b.w || 0) * (air ? 0.25 : 0), dt, 6), 0); B.head.position.copy(B.head.userData.p); B.head.position.z += air ? 0 : Math.sin(t * 5) * 0.012;
      B.tail.rotation.set(0.5 + up * (0.35 - b.pitch * 0.4) + idle * 2, 0, -b.roll * 0.3); const leg = near ? -0.35 : 1.25; B.la.rotation.x = v('la', air ? leg : 0, dt, 7); B.lb.rotation.x = v('lb', air ? leg : 0, dt, 7);
      tip.rotation.set(tilt, 0, b.roll); const h = FLOOR * SCALE; tip.position.set(0, h - Math.abs(Math.sin(lean)) * 0.1 + f * -0.16 * busy, 0); seat.position.set(0, 0.36, -0.2); seat.updateWorldMatrix(true, false);
      return air && Math.floor(ph / 6.283) !== old && busy > 0.35;
    } };
}
// ---- kridlo maleho vtaka: svetle s tmavymi "V" a ciernou spickou ako na kresbe ----
function wingTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, 256, 128); g.lineCap = 'round';
  let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; g.strokeStyle = 'rgba(70,70,70,.35)'; for (let i = 0; i < 160; i++) { const x = R() * 256, y = R() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y + 9); g.stroke(); }
  g.strokeStyle = '#3a3a3a'; g.lineWidth = 7; for (const [x, y] of [[30, 34], [72, 30], [116, 32], [50, 72], [98, 74], [142, 66], [24, 104], [76, 108], [124, 106]]) { g.beginPath(); g.moveTo(x - 11, y - 11); g.lineTo(x, y + 9); g.lineTo(x + 11, y - 11); g.stroke(); }
  g.fillStyle = '#242424'; g.beginPath(); g.moveTo(186, 0); g.lineTo(256, 0); g.lineTo(256, 128); g.lineTo(166, 128); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export async function loadVtaky(n = 7) {
  const src = await load(glb2), mat = pencil(0.8, { map: src.material.map, local: true, scale: 1.6 }), wm = pencil(0.8, { map: wingTex(), local: true, scale: 1.6, side: THREE.DoubleSide });
  const sh = new THREE.Shape(); sh.moveTo(0, 0.13); sh.quadraticCurveTo(0.3, 0.2, 0.62, 0.02); sh.quadraticCurveTo(0.46, -0.1, 0.34, -0.12); sh.quadraticCurveTo(0.16, -0.17, 0, -0.14); sh.closePath();
  const wg = new THREE.ShapeGeometry(sh, 6), P = wg.attributes.position, U = wg.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 0.62, (P.getY(i) + 0.17) / 0.37); wg.rotateX(Math.PI / 2); // lezi, nabeh dopredu (+z)
  return Array.from({ length: n }, (_, i) => {
    const wrap = new THREE.Group(), tip = new THREE.Group(), m = new THREE.Mesh(src.geometry, mat), w = [1, -1].map(s => { const g = new THREE.Group(), a = new THREE.Mesh(wg, wm); a.scale.x = s; a.castShadow = true; g.position.set(s * 0.12, 0.1, 0.1); g.add(a); tip.add(g); return g; }); m.rotation.x = 0.62; m.castShadow = true; tip.add(m); wrap.add(tip); wrap.rotation.order = 'YXZ'; wrap.scale.setScalar(1.5 + (i % 3) * 0.25);
    let ph = i * 1.7; src.geometry.boundingBox || src.geometry.computeBoundingBox(); const low = -src.geometry.boundingBox.min.y;
    return { wrap, o: [(i % 2 ? 1 : -1) * (7.5 + i % 3 * 3.5), (i * 2.3) % 5 - 0.5, (i * 5.3) % 17 - 1], i, vx: 0, vz: 1, yaw: 0, rest: 5 + i * 4, g: 0,
      // pristane v snehu, poskakuje a zanechava stopy; ked pride hrac blizko, odleti
      ground(dt, t, G) { // G = { ok, p, spot, floor, print }
        this.rest -= dt; const p = wrap.position; if (!this.dn) { if (G.ok && this.rest < 0 && this.on) { const a = Math.random() * 6.283, r = 7 + Math.random() * 7, s = G.spot(G.p.x + Math.cos(a) * r, G.p.z + Math.sin(a) * r); this.dn = { ...s, t: 0, st: 'down', left: 7 + Math.random() * 6 }; } return !!this.dn && this.ground(dt, t, G); }
        const D = this.dn, sc = wrap.scale.x; D.t += dt; const foot = low * sc - 0.02;
        if ((D.st === 'hop' && (!G.here || D.left < 0)) || (D.st !== 'up' && Math.hypot(G.p.x - p.x, G.p.z - p.z) < 4.6)) { const n = Math.hypot(G.p.x - p.x, G.p.z - p.z); this.yaw = (n < 12 ? Math.atan2(p.x - G.p.x, p.z - G.p.z) : this.yaw) + (Math.random() - 0.5) * 0.9; D.st = 'up'; D.t = 0; D.wait = 0.04 + Math.random() * 0.22; D.v = 0; G.fly(); }
        if (D.st === 'up') { // prikrci sa, odrazi a s mavanim odleti prec od hraca
          const u = D.t - D.wait; if (u > 0) { D.v += (9.5 - D.v) * Math.min(1, dt * 2.6); p.x += Math.sin(this.yaw) * D.v * dt; p.z += Math.cos(this.yaw) * D.v * dt; p.y = Math.max(p.y + (2.6 + Math.min(1, u) * 2.6) * dt, G.floor(p.x, p.z) + foot); this.yaw += Math.sin(i * 2 + 1) * 0.35 * dt; }
          this.g += ((u > 0 ? 0 : 1) - this.g) * Math.min(1, dt * 16); ph += dt * 26; this.fold(this.g, Math.sin(ph) * 1.0 * (1 - this.g)); wrap.rotation.set(u > 0 ? -0.35 * Math.max(0, 1 - u / 2.5) : 0.2, this.yaw, 0); tip.position.y = u > 0 ? 0 : -0.06;
          if (u > 2.6) { this.dn = null; this.rest = 8 + Math.random() * 14; this.vx = Math.sin(this.yaw) * D.v; this.vz = Math.cos(this.yaw) * D.v; } return true; }
        if (D.st === 'down') { const dx = D.x - p.x, dz = D.z - p.z, dy = D.y + foot - p.y, l = Math.hypot(dx, dy, dz), m = Math.min(l, dt * Math.min(13, 1.5 + l * 1.4)); if (l > 0.03) { p.x += dx / l * m; p.y += dy / l * m; p.z += dz / l * m; if (Math.hypot(dx, dz) > 0.3) this.yaw = Math.atan2(dx, dz); } else { D.st = 'hop'; D.t = 0; D.n = 0.4; this.two(G); } }
        else { D.left -= dt; if (D.h > 0) { D.h -= dt; const s = 1.5 * dt * sc; const nx = p.x + Math.sin(this.yaw) * s, nz = p.z + Math.cos(this.yaw) * s; if (G.free(nx, nz)) { p.x = nx; p.z = nz; } else this.yaw += 2; if (D.h <= 0) this.two(G); } else if ((D.n -= dt) < 0) { D.n = 0.1 + Math.random() * (Math.random() < 0.3 ? 1.6 : 0.3); D.h = 0.2; this.yaw += (Math.random() - 0.5) * 0.9; }
          p.y = G.floor(p.x, p.z) + foot + (D.h > 0 ? Math.sin(D.h / 0.2 * Math.PI) * 0.16 : 0); }
        const on = D.st === 'hop' ? 1 : 0; this.g += (on - this.g) * Math.min(1, dt * 8); ph += dt * 15; const a = Math.sin(ph) * 0.8 * (1 - this.g); this.fold(this.g, a); wrap.rotation.set(0, this.yaw, 0); tip.position.y = 0; return true; },
      two(G) { const p = wrap.position; for (const s of [-1, 1]) G.print(p.x + Math.cos(this.yaw) * 0.13 * s, p.z - Math.sin(this.yaw) * 0.13 * s, this.yaw, 0.62); },
      fold(g, a) { m.rotation.x = 0.62 * (1 - g); [1, -1].forEach((s, j) => { w[j].rotation.set(0, s * 1.25 * g, s * (a - 0.35 * g)); w[j].scale.setScalar(1 - 0.3 * g); }); },
      update(dt, t, A) { // A = vodca kŕdla
        if (this.g > 0.01) { this.g *= Math.exp(-dt * 8); this.fold(this.g, 0); } else if (this.g) { this.g = 0; this.fold(0, 0); }
        const s = Math.sin(A.yaw), c = Math.cos(A.yaw), ox = this.o[0] + Math.sin(t * 0.5 + i) * 3, oz = this.o[2] + Math.cos(t * 0.37 + i * 2) * 4, x = A.x + c * ox + s * oz, z = A.z - s * ox + c * oz, y = A.y + this.o[1] + Math.sin(t * 0.8 + i * 1.3) * 1.2;
        const p = wrap.position; if (!this.on || Math.hypot(x - p.x, z - p.z) > 170) { this.on = true; p.set(x, y, z); } const far = Math.hypot(x - p.x, y - p.y, z - p.z), mx = A.ride ? 40 : 12, k = Math.min(1 - Math.exp(-dt * 2.2), far > 0.01 ? mx * dt / far : 1), dx = (x - p.x) * k, dy = (y - p.y) * k, dz = (z - p.z) * k; p.x += dx; p.y += dy; p.z += dz; if (dt > 0) { const f = 1 - Math.exp(-dt * 5); this.vx += (dx / dt - this.vx) * f; this.vz += (dz / dt - this.vz) * f; }
        const sp = Math.hypot(this.vx, this.vz), yaw = sp > 0.5 ? Math.atan2(this.vx, this.vz) : this.yaw, d = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)); this.yaw += d * Math.min(1, dt * 5); wrap.rotation.set(0, this.yaw, Math.max(-0.7, Math.min(0.7, -d * 2)));
        const g = Math.sin(t * 0.9 + i * 2.1) > 0.45 ? 0.15 : 1; this.f = (this.f ?? 1) + (g - (this.f ?? 1)) * Math.min(1, dt * 5); ph += dt * (12 + i % 3); const a = Math.sin(ph) * 0.75 * this.f + 0.15; if (!this.g) { w[0].rotation.z = a; w[1].rotation.z = -a; } tip.position.y = -Math.sin(ph) * 0.05 * this.f;
      } };
  });
}
