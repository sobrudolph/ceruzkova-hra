// Skraba: model z Higgsfieldu (podla kresby), kosti a pohyb robi kod.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { pencil } from './pencil.js';
import { E } from './sim.js';
import glb from '../podklady/skraba.glb';
const S = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, SCALE = 1.36, FLOOR = 0.883;
// kosti v suradniciach modelu: [rodic, x, y, z]
const BONES = { body: [null, 0, 0.55, 0], head: ['body', 0, 0.7, 0.36], fl: ['body', -0.17, 0.27, 0.29], fr: ['body', 0.2, 0.27, 0.12], hl: ['body', -0.22, 0.24, -0.25], hr: ['body', 0.19, 0.28, -0.58], t1: ['body', -0.05, 0.92, -0.72], t2: ['t1', -0.05, 1.2, -0.68], t3: ['t2', -0.05, 1.5, -0.7] };
const FEET = { fl: [-0.117, 0.267], fr: [0.21, 0.159], hl: [-0.232, -0.247], hr: [0.191, -0.607] }, IX = Object.keys(BONES);
function weights(g) {
  const P = g.attributes.position, N = g.attributes.normal, si = new Uint16Array(P.count * 4), sw = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = {};
    if (z < -0.5 && y > 0.86) { const f = y > 1.12 ? 1 : S(-z, 0.66, 0.72) * S(y, 0.88, 1), b = S(y, 1.12, 1.3), c = S(y, 1.42, 1.58); w.t1 = f * (1 - b); w.t2 = f * b * (1 - c); w.t3 = f * b * c; }
    else { w.head = S(0.903 * (z - 0.455 - 0.18 * x) + 0.43 * (y - 0.705), -0.13, -0.03);
      if (w.head < 0.01 && y < 0.32 && (N.getY(i) > -0.62 || y < 0.1)) { let n = null, d = 0.22; for (const k in FEET) { const l = Math.hypot(x - FEET[k][0], z - FEET[k][1]); if (l < d) { d = l; n = k; } } if (n) w[n] = 1 - S(y, 0.19, 0.31); } }
    let sum = 0, k = 1; for (const n in w) if (w[n] > 0.001 && k < 4) { si[i * 4 + k] = IX.indexOf(n); sw[i * 4 + k++] = w[n]; sum += w[n]; } sw[i * 4] = Math.max(0, 1 - sum);
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
}
export async function loadSkraba() {
  const gl = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), ''); let src; gl.scene.traverse(o => { if (o.isMesh) src = o; });
  const geo = src.geometry; geo.translate(0, FLOOR, 0); weights(geo); const mat = pencil(0.8, { map: src.material.map, local: true, scale: 1.3 });
  const arc = new THREE.TorusGeometry(0.75, 0.035, 4, 14, 1.9), ink = new THREE.MeshBasicMaterial({ color: 0x1b1a1d, side: THREE.DoubleSide });
  // koruna pre velku Skrabu: obruc, sest hrotov s gulickami a drahokamy
  const crown = () => { const G = new THREE.Group(), gold = pencil(1, { tint: '#f0b800', local: true, scale: 1.4, side: THREE.DoubleSide }), gem = pencil(1, { tint: '#d8323c', local: true, scale: 1.4 }), put = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; }, n = 6, R = 0.2, g = new THREE.CylinderGeometry(R * 1.22, R, 0.2, n * 8, 1, true), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { const k = Math.abs(((i % (n * 8 + 1)) / 8) % 1 - 0.5) * 2; P.setY(i, 0.02 + 0.17 * k); } g.computeVertexNormals(); put(g, gold, 0, 0.1, 0); put(new THREE.TorusGeometry(R, 0.022, 6, 30).rotateX(Math.PI / 2), gold);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; put(new THREE.SphereGeometry(0.032, 8, 6), gem, Math.sin(a) * R * 1.24, 0.31, Math.cos(a) * R * 1.24); put(new THREE.OctahedronGeometry(0.03), gem, Math.sin(a) * R * 1.07, 0.075, Math.cos(a) * R * 1.07); } return G; };
  return boss => {
    const B = {}, wrap = new THREE.Group(), tip = new THREE.Group(), list = []; wrap.add(tip); tip.scale.setScalar(SCALE);
    for (const n of IX) { const [p, x, y, z] = BONES[n], b = new THREE.Bone(), o = p ? BONES[p] : [0, 0, 0, 0]; b.position.set(x - o[1], y - o[2], z - o[3]); b.userData.p = b.position.clone(); B[n] = b; list.push(b); if (p) B[p].add(b); }
    const m = new THREE.SkinnedMesh(geo, mat); m.add(B.body); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(list)); m.castShadow = true; m.frustumCulled = false; tip.add(m);
    if (boss) { const c = crown(); c.position.set(0.02, 0.36, 0.06); c.rotation.set(-0.08, 0.6, 0.1); B.head.add(c); }
    const claw = [0, 1].map(s => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(arc, ink); a.position.z = 0; a.position.x = (i - 1) * 0.24; a.rotation.set(0, Math.PI / 2, 0); a.rotation.order = 'YXZ'; g.add(a); } g.rotation.z = s ? 0.2 : -0.2; g.visible = false; wrap.add(g); return g; });
    const cur = {}, v = (n, to, dt, k = 14) => (cur[n] = (cur[n] ?? to) + (to - (cur[n] ?? to)) * (1 - Math.exp(-dt * k))); let ph = Math.random() * 6;
    return { wrap, B,
      update(dt, e, t) {
        const run = Math.min(1, e.sp / E.speed), st = e.st, k = e.t; ph += dt * (e.sp > 0.2 ? 5 + e.sp * 2 : 0); const s = Math.sin(ph), c = Math.cos(ph), mv = e.sp > 0.2 ? 0.45 + run * 0.45 : 0, br = Math.sin(t * 2.4 + e.id);
        let pitch = 0, hop = Math.abs(c) * 0.1 * run, sy = 1 + br * 0.012, sw = 1, roll = s * 0.07 * mv, hx = run * 0.12, arm = 0, hy = st === 'idle' ? Math.sin(t * 0.6 + e.id * 2) * 0.4 : 0, hz = 0, tail = 1, wag = st === 'idle' || st === 'back' ? 0.18 : 0.4, rate = 14;
        const L = { fl: [s * mv, 1], fr: [-s * mv, 1], hl: [-s * mv, 1], hr: [s * mv, 1] }; claw[0].visible = claw[1].visible = false;
        if (st === 'alert') { const q = Math.min(1, k / 0.55); hop = Math.sin(q * Math.PI) * 0.45; sy = 1.1; tail = 1.25; hx = -0.25; hz = Math.sin(t * 40) * 0.06; L.fl[0] = L.fr[0] = -0.5; L.hl[0] = L.hr[0] = 0.5; }
        else if (st === 'scratch') { // predok hore, potom lava a prava packa sekne
          const up = S(k, 0, E.wind * 0.8) * (1 - S(k, E.wind + 0.36, E.dur)); pitch = -0.5 * up; arm = up; hx = 0.25 * up; tail = 1.2; rate = 40; L.hl[0] = L.hr[0] = 0.45 * up; hz = Math.sin(t * 34) * 0.04 * up;
          ['fl', 'fr'].forEach((n, i) => { const h = E.wind + i * 0.24, a = S(k, h - 0.05, h + 0.09); L[n] = [-(2.35 * (1 - a) + 0.75 * a) * up, 1 + 1.25 * up]; if (k > h - 0.02 && k < h + 0.2) { const g = claw[i], f = (k - h + 0.02) / 0.22; g.visible = true; g.position.set(i ? 0.35 : -0.35, 0.95 - f * 0.25, 1.55); g.scale.setScalar((0.75 + f * 0.35) * 1.05); g.children.forEach(a => { a.rotation.x = 0.6 - f * 0.9; a.scale.z = Math.max(0.05, 1.6 * (1 - f)); }); } });
        } else if (st === 'throw') { // naprah a hod klbkom
          const q = Math.max(0, k - 0.15) % 0.4 / 0.4, u = S(k, 0, 0.25); pitch = -0.42 * u; arm = u; hx = 0.2 * u; tail = 1.2; rate = 40; L.hl[0] = L.hr[0] = 0.4 * u; L.fl[0] = -0.7 * u; L.fr = [-(2.6 - 1.9 * S(q, 0.75, 1)) * u, 1 + 0.9 * u];
        } else if (st === 'prep') { const q = S(k, 0, 0.2); sy = 1 - 0.3 * q; sw = 1 + 0.12 * q; hx = -0.3 * q; hop = 0; rate = 30; hz = 0; L.fl[0] = L.fr[0] = -0.35 * q; L.hl[0] = L.hr[0] = 0.35 * q; wag = 0.7; // prikrci sa
        } else if (st === 'air') { const u = Math.max(-1, Math.min(1, e.vy / 11)); pitch = -0.45 * u; hop = 0; sy = 1.1; sw = 0.95; hx = 0.2 * u; L.fl[0] = -1 - 0.2 * u; L.fr[0] = -0.8 - 0.2 * u; L.hl[0] = 0.5 + 0.4 * u; L.hr[0] = 0.7 + 0.4 * u; tail = 1.2; // let
        } else if (st === 'land') { sy = 0.72; sw = 1.14; hop = 0; rate = 40; L.fl[0] = L.fr[0] = -0.4; L.hl[0] = L.hr[0] = 0.4;
        } else if (st === 'dodge') { hop = Math.sin(Math.min(1, k / 0.36) * Math.PI) * 0.55; sy = 0.95; roll = 0.35; rate = 40; tail = 1.3; L.fl[0] = L.hl[0] = -0.7; L.fr[0] = L.hr[0] = 0.7; // uhne nabok
        } else if (st === 'pant') { const q = Math.sin(t * 16); sy = 0.86 + q * 0.05; sw = 1.06 - q * 0.03; hx = 0.3; hop = 0; wag = 0.2; L.fl[0] = L.fr[0] = -0.3; L.hl[0] = L.hr[0] = 0.3; // lape dych
        } else if (st === 'stun') { const q = Math.min(1, k / 1.1); sy = 1 - 0.55 * Math.exp(-q * 5) * Math.cos(q * 20); sw = 1 + (1 - sy) * 0.5; hy = Math.sin(t * 9) * 0.35; hz = Math.cos(t * 9) * 0.2; wag = 0.7; rate = 40; }
        else if (st === 'dead') { const f = S(k, 0, 0.12); sy = 1 - 0.84 * f; sw = 1 + 0.3 * f; hz = 0.3; rate = 40; const o = 1 - S(k, 0.8, 1.1); sy *= Math.max(0.02, o); sw *= Math.max(0.02, o); L.fl[0] = L.fr[0] = -1; L.hl[0] = L.hr[0] = 1; }
        B.head.rotation.set(v('hx', hx, dt, rate), -0.6 + v('hy', hy, dt, 8), v('hz', hz, dt, rate)); for (const n in L) { B[n].rotation.x = v(n, L[n][0], dt, st === 'scratch' ? 60 : 24); B[n].scale.y = v(n + 'l', L[n][1], dt, 40); }
        const ar = v('arm', arm, dt, 40); for (const [n, x] of [['fl', -0.3], ['fr', 0.3]]) { const b = B[n], o = b.userData.p; b.position.set(o.x + (x - o.x) * ar, o.y + 0.33 * ar, o.z + (0.55 - o.z) * ar); } // pri skrabani packy vystrelia pred telo
        const w = i => Math.sin(t * (wag > 0.3 ? 8 : 2.6) - i * 0.8) * wag; B.t1.rotation.set(-run * 0.35, 0, w(0) * 0.7); B.t2.rotation.set(run * 0.15, 0, w(1)); B.t3.rotation.set(0, w(2) * 0.6, w(2)); B.t1.scale.setScalar(v('tail', tail, dt, 12));
        const ax = v('pitch', pitch, dt, 30), pz = -0.55 * SCALE; tip.rotation.set(ax, 0, v('roll', roll, dt)); tip.position.set(0, hop + Math.sin(-ax) * -pz, pz - Math.cos(ax) * pz); tip.scale.set(SCALE * v('sw', sw, dt, 40), SCALE * v('sy', sy, dt, 40), SCALE * cur.sw);
      } };
  };
}
