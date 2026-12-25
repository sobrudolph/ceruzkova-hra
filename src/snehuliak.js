// Snehuliak podla kresby: huňata ciapka s brmbolcom na boku, mrkva, licka, pasikavy sal, tri gombiky, konarove ruky s rukavicami a vysoke cizmy s kozusinkou.
// Ked sa doma roztopi, ostane z neho len mrkva, sal, cizmy, rukavice a ciapka.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pencil } from './pencil.js';
import { MELT } from './sim.js';
const S = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function makeSnehuliak() {
  const wrap = new THREE.Group(), tip = new THREE.Group(), M = (t, tint, scale = 0.7) => pencil(t, { local: true, scale, ...(tint && { tint }) }), snow = M(1.75, null, 0.9), fur = M(1.6, null, 1.2), coal = M(0.05), dark = M(0.3, null, 1), black = M(0.12, null, 1), mitt = M(0.62, null, 1), stick = M(0.25), cheek = M(0.5), carrot = pencil(1, { tint: '#ef7d1a', local: true, scale: 0.9 });
  const put = (G, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; G.add(o); return o; }, grp = (P, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); P.add(g); return g; };
  const ball = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b), fluff = (R, r, n, h = 1) => mergeGeometries(Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return ball(r * (0.9 + 0.2 * ((i * 7) % 3) / 2), 8, 6).scale(1, h, 1).translate(Math.cos(a) * R, ((i * 5) % 3 - 1) * r * 0.12, Math.sin(a) * R); })); // kozusina z guliciek
  wrap.add(tip);
  const body = grp(tip, 0, 0.62, 0); put(body, ball(0.6).scale(1, 1.14, 0.95), snow, 0, 0.62, 0);
  for (const [y, z] of [[0.94, 0.5], [0.66, 0.575], [0.38, 0.525]]) put(body, ball(0.062, 10, 8).scale(1, 1, 0.6), coal, 0, y, z);
  // hlava vacsia ako na bezneho snehuliaka, tak ako na kresbe
  const head = grp(tip, 0, 1.82, 0); put(head, ball(0.6).scale(1, 0.95, 0.95), snow, 0, 0.5, 0);
  for (const s of [-1, 1]) { put(head, ball(0.068, 12, 10).scale(0.85, 1.15, 0.6), coal, s * 0.13, 0.63, 0.545); put(head, ball(0.02, 6, 5), snow, s * 0.13 + 0.02, 0.665, 0.588); put(head, ball(0.1, 12, 8).scale(1, 1, 0.3), cheek, s * 0.27, 0.37, 0.48, 0.1, s * 0.5, 0); }
  put(head, new THREE.TorusGeometry(0.17, 0.018, 5, 16, 2.5).rotateZ(-2.82), coal, 0, 0.33, 0.55, 0.28); // usmev
  const nose = grp(head, 0, 0.48, 0.55); put(nose, new THREE.ConeGeometry(0.075, 0.46, 9).rotateX(Math.PI / 2), carrot, 0, 0, 0.2); nose.rotation.set(0.06, -0.28, 0);
  // ciapka sa ohyba nabok a na konci visi brmbolec
  const hat = grp(head, 0, 0.78, 0); put(hat, fluff(0.52, 0.125, 18, 1.05), fur); { const g = new THREE.CylinderGeometry(0.02, 0.53, 1, 20, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i) + 0.5, r = Math.sqrt(Math.max(0, 1 - v * v * 0.93)), x = P.getX(i), z = P.getZ(i), l = Math.hypot(x, z) || 1, a = v * v * 0.95; P.setXYZ(i, x / l * 0.53 * r * (l > 0.001 ? 1 : 0) + a, 0.62 * Math.sin(Math.min(1, v * 1.25) * 1.5) - v ** 5 * 0.55, z / l * 0.5 * r); } g.computeVertexNormals(); put(hat, g, dark); }
  const pom = grp(hat, 0.95, 0.02, 0); put(pom, fluff(0.07, 0.115, 6), fur); put(pom, fluff(0.04, 0.11, 4), fur, 0, 0.09, 0); put(pom, fluff(0.04, 0.1, 4), fur, 0, -0.09, 0);
  // sal: striedavo tmavy a svetly dielik
  const scarf = grp(tip, 0, 1.86, 0), G2 = [[], []], add = (i, g) => G2[i % 2].push(g.index ? g.toNonIndexed() : g); for (let i = 0; i < 18; i++) add(i, new THREE.TorusGeometry(0.45, 0.125, 8, 3, 6.284 / 18).scale(1, 1, 1.05).rotateX(Math.PI / 2).rotateY(i / 18 * 6.283));
  const neck = grp(scarf, 0, 0, 0); G2.forEach((g, i) => put(neck, mergeGeometries(g), i ? fur : mitt)); const tails = [[0.13, 0.42, 0.05, 0.8], [0.36, 0.3, 0.5, 1]].map(([x, z, rz, l]) => { const T = grp(scarf, x, -0.04, z), H = [[], []]; for (let i = 0; i < 6; i++) H[i % 2].push(new THREE.BoxGeometry(0.23, 0.125 * l, 0.055).translate(0, -0.07 - i * 0.125 * l, 0.06)); H.forEach((g, i) => put(T, mergeGeometries(g), i ? fur : mitt)); put(T, mergeGeometries([0, 1, 2, 3, 4].map(i => new THREE.CylinderGeometry(0.011, 0.011, 0.17, 4).translate((i - 2) * 0.05, -0.07 - 5.5 * 0.125 * l - 0.08, 0.06))), stick); T.rotation.z = T.userData.z = rz; return T; });
  // ruky su konare s odnozami, na konci rukavica s krizikom
  const arms = [-1, 1].map(s => { const g = grp(tip, s * 0.52, 1.42, 0.02), wood = grp(g, 0, 0, 0); put(wood, new THREE.CylinderGeometry(0.035, 0.055, 0.66, 6), stick, 0, -0.3, 0); put(wood, new THREE.CylinderGeometry(0.02, 0.035, 0.24, 5), stick, s * 0.09, -0.36, 0, 0, 0, s * 0.8); put(wood, new THREE.CylinderGeometry(0.02, 0.03, 0.18, 5), stick, -s * 0.07, -0.24, 0, 0, 0, -s * 0.9);
    const m = grp(g, 0, -0.62, 0); put(m, new THREE.CylinderGeometry(0.095, 0.105, 0.13, 12), fur); put(m, ball(0.15, 14, 10).scale(1, 1.25, 0.62), mitt, 0, -0.2, 0); put(m, ball(0.07, 10, 8).scale(1, 1.35, 0.8), mitt, -s * 0.13, -0.13, 0.02, 0, 0, -s * 0.5); for (const a of [-0.7, 0.7]) for (const z of [-1, 1]) put(m, new THREE.BoxGeometry(0.018, 0.15, 0.012), coal, 0, -0.2, z * 0.093, 0, 0, a); return { g, wood, m }; });
  const legs = [-1, 1].map(s => { const g = grp(wrap, s * 0.27, 0.74, 0); put(g, fluff(0.12, 0.1, 9), fur, 0, -0.08, 0); put(g, new THREE.CylinderGeometry(0.145, 0.155, 0.56, 12), black, 0, -0.38, 0); put(g, ball(0.17, 14, 10).scale(0.95, 0.62, 1.5), black, 0, -0.63, 0.13); return g; });
  const hand = put(arms[1].g, ball(0.24, 12, 10), snow, 0, -0.95, 0.05), pool = put(wrap, new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), M(1.3, '#a9cbe6', 0.5), 0, 0.03, 0); pool.castShadow = false; hand.visible = pool.visible = false;
  const melts = [body, ...head.children.filter(o => o !== hat && o !== nose), arms[0].wood, arms[1].wood];
  // kam co dopadne: [vec, x, z, vyska, otocenie]
  const items = [[hat, 0.45, -0.85, 0.13, [0.15, 0.4, 0]], [nose, -0.15, 0.75, 0.08, [0, -1.1, 0]], [scarf, 0.55, 0.45, 0.13, [0, 0.5, 0]], [legs[0], -1.0, 0.05, 0.16, [Math.PI / 2, 0.2, 0.5]], [legs[1], -0.55, -0.45, 0.74, [0, 0.4, 0]], [arms[0].m, -0.6, 0.95, 0.1, [Math.PI / 2, 0, 0.7]], [arms[1].m, 1.35, 0.1, 0.1, [Math.PI / 2, 0, -0.9]]];
  let ph = 0, step = 0, up = 0, fall = null; const Q = new THREE.Quaternion(), Eu = new THREE.Euler();
  const melt = k => { // k = 0 cely, 1 = ostali len veci
    if (!fall) { legs.forEach(l => { l.rotation.set(0, 0, 0); }); wrap.updateMatrixWorld(true); fall = items.map(([o, x, z, y, r]) => { wrap.attach(o); return { o, p: o.position.clone(), q: o.quaternion.clone(), to: new THREE.Vector3(x, y, z), tq: new THREE.Quaternion().setFromEuler(Eu.set(...r)) }; }); for (const m of melts) m.userData.s = m.scale.clone(); body.userData.y = body.position.y; head.userData.y = head.position.y; }
    const a = S(k, 0, 0.85); body.scale.set(1 + a * 0.5, Math.max(0.02, 1 - a), 1 + a * 0.5); body.position.y = body.userData.y * (1 - a) + 0.02; head.position.y = head.userData.y * (1 - a) + 0.02; head.scale.set(1 + a * 0.2, Math.max(0.02, 1 - a), 1 + a * 0.2); for (const m of [body, head, arms[0].wood, arms[1].wood]) m.visible = k < 0.86; tip.scale.set(1, 1, 1); arms.forEach(q => { q.g.position.y = 1.42 * (1 - a) + 0.05; q.g.scale.setScalar(Math.max(0.02, 1 - S(k, 0.3, 0.8))); });
    fall.forEach((f, i) => { const s = S(k, 0.05 + i * 0.03, 0.72 + i * 0.04); f.o.position.lerpVectors(f.p, f.to, s); f.o.quaternion.copy(f.q).slerp(f.tq, s); }); pool.visible = k > 0.05; pool.scale.setScalar(0.3 + 1.25 * S(k, 0.05, 1));
    if (k > 0.5) neck.scale.set(1, 1 - 0.3 * S(k, 0.5, 0.9), 1); tails.forEach((t, i) => { t.rotation.x = -1.45 * S(k, 0.3, 0.85); t.rotation.y = 0; t.position.y = -0.04 - 0.02 * i; });
  };
  return { wrap, melt, update(dt, m, t) { // vrati true pri kazdom kroku
    if (m.st === 'melt' || m.st === 'left') { melt(m.st === 'left' ? 1 : Math.min(1, m.t / MELT)); return false; }
    const sit = m.st === 'ride', wave = m.st === 'stay', warm = m.st === 'warm', run = Math.min(1, m.sp / 7); ph += dt * (m.sp > 0.2 ? 4 + m.sp * 1.1 : 0); const s = Math.sin(ph) * (m.sp > 0.2 ? 0.35 + run * 0.35 : 0), th = m.st === 'throw', a = th ? m.t < 0.45 ? -2.9 * Math.min(1, m.t / 0.2) : -2.9 + 2.3 * Math.min(1, (m.t - 0.45) / 0.12) : 0;
    up += (a - up) * (1 - Math.exp(-dt * 30)); legs.forEach((l, i) => { l.rotation.set(sit ? -1.25 : i ? -s : s, sit ? (i ? 0.45 : -0.45) : 0, 0); });
    // na kresbe drzi ruky veselo hore
    const lift = sit ? 1.1 : 2.05, w = Math.sin(t * (wave ? 7 : 2)) * (wave ? 0.3 : 0.05); arms[0].g.rotation.set(-s * 0.5, 0, -lift - w); arms[1].g.rotation.set(s * 0.5 + up, 0, lift * (1 + up / 3) + w); hand.visible = th && m.t < 0.45;
    const pop = m.st === 'walk' && m.t < 0.4 ? 1 - Math.exp(-m.t * 9) * Math.cos(m.t * 22) : 1; tip.position.y = Math.abs(Math.cos(ph)) * 0.07 * run; tip.rotation.set(run * 0.1, 0, Math.sin(ph) * 0.09 * (m.sp > 0.2 ? 1 : 0) + (warm ? Math.sin(t * 22) * 0.03 : 0)); tip.scale.set(2 - pop, pop + Math.sin(t * 2.2) * 0.008, 2 - pop); head.rotation.set(0, Math.sin(t * 0.7) * 0.15, -tip.rotation.z * 0.6); tails.forEach((q, i) => { q.rotation.set(-run * 0.6 + Math.sin(t * 5 + i) * 0.05 - (sit ? 0.4 : 0.05), i * 0.5, q.userData.z); }); pom.rotation.z = Math.sin(t * 4) * 0.12 + s * 0.3;
    const k = Math.floor(ph / Math.PI), r = k !== step; step = k; return r && m.sp > 0.2; } };
}
