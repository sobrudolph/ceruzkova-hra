// Snehuliak Gulko: vlastna postavicka hry, nakreslena priamo z jednoduchych tvarov (hrniec na hlave, sal, palciaky, gumaky).
import * as THREE from 'three';
import { pencil } from './pencil.js';
export function makeGulko() {
  const wrap = new THREE.Group(), tip = new THREE.Group(), M = (t, tint, scale = 0.6) => pencil(t, { local: true, scale, ...(tint && { tint }) }), snow = M(1.75, null, 0.9), coal = M(0.08), pot = M(0.85, '#7f9fc4'), red = M(0.9, '#c8453c', 1), yel = M(0.95, '#e3b23c'), boot = M(0.3);
  const put = (G, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; G.add(o); return o; }, grp = (P, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); P.add(g); return g; };
  const ball = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b); wrap.add(tip); wrap.scale.setScalar(0.82);
  put(tip, ball(0.82).scale(1, 0.92, 0.95), snow, 0, 0.98, 0); // jedno velke gulate brucho
  for (const [x, y] of [[-0.16, 1.12], [0.16, 1.12]]) put(tip, new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10).rotateX(Math.PI / 2), yel, x, y, 0.79); // dva gombiky vedla seba
  put(tip, new THREE.TorusGeometry(0.44, 0.13, 8, 22).rotateX(Math.PI / 2), red, 0, 1.74, 0); const tail = grp(tip, -0.34, 1.7, 0.34); put(tail, new THREE.BoxGeometry(0.22, 0.62, 0.07), red, 0, -0.32, 0.04); // sal
  const head = grp(tip, 0, 1.78, 0); put(head, ball(0.52), snow, 0, 0.42, 0);
  put(head, new THREE.CylinderGeometry(0.47, 0.42, 0.46, 18), pot, 0, 0.92, 0); put(head, new THREE.TorusGeometry(0.47, 0.045, 6, 22).rotateX(Math.PI / 2), pot, 0, 0.72, 0); for (const s of [-1, 1]) put(head, new THREE.TorusGeometry(0.12, 0.035, 6, 12), pot, s * 0.53, 0.95, 0); // hrniec s uskami
  for (const s of [-1, 1]) { put(head, ball(0.062, 10, 8), coal, s * 0.17, 0.5, 0.485); put(head, ball(0.09, 10, 8).scale(1, 0.6, 0.35), red, s * 0.31, 0.33, 0.4); }
  put(head, ball(0.085, 12, 10), red, 0, 0.4, 0.53); put(head, new THREE.TorusGeometry(0.15, 0.022, 5, 12, Math.PI).rotateZ(Math.PI), coal, 0, 0.31, 0.485, 0.2); // gombikovy nos, maly usmev
  const arm = [-1, 1].map(s => { const g = grp(tip, s * 0.66, 1.42, 0.05); put(g, new THREE.CapsuleGeometry(0.13, 0.36, 4, 10), snow, 0, -0.26, 0); put(g, ball(0.19, 12, 10), yel, 0, -0.58, 0.02); put(g, ball(0.08, 8, 6), yel, -s * 0.13, -0.5, 0.12); return g; });
  const leg = [-1, 1].map(s => { const g = grp(wrap, s * 0.34, 0.32, 0); put(g, new THREE.CylinderGeometry(0.17, 0.2, 0.34, 10), boot, 0, -0.14, 0); put(g, ball(0.22, 12, 8).scale(1, 0.55, 1.4), boot, 0, -0.22, 0.14); return g; });
  const hand = put(arm[1], ball(0.24, 12, 10), snow, 0, -0.8, 0.05); hand.visible = false; let ph = 0, step = 0, up = 0;
  return { wrap, update(dt, m, t) { // vrati true pri kazdom kroku
    const run = Math.min(1, m.sp / 7); ph += dt * (m.sp > 0.2 ? 4 + m.sp * 1.1 : 0); const s = Math.sin(ph) * (m.sp > 0.2 ? 0.4 + run * 0.4 : 0), th = m.st === 'throw', a = th ? m.t < 0.45 ? -2.9 * Math.min(1, m.t / 0.2) : -2.9 + 2.3 * Math.min(1, (m.t - 0.45) / 0.12) : 0;
    up += (a - up) * (1 - Math.exp(-dt * 30)); leg[0].rotation.x = s; leg[1].rotation.x = -s; arm[0].rotation.set(-s * 0.8, 0, -0.55 - Math.sin(t * 2) * 0.04); arm[1].rotation.set(s * 0.8 + up, 0, 0.55 * (1 + up / 3.2)); hand.visible = th && m.t < 0.45;
    const pop = m.st === 'walk' && m.t < 0.4 ? 1 - Math.exp(-m.t * 9) * Math.cos(m.t * 22) : 1; tip.position.y = Math.abs(Math.cos(ph)) * 0.07 * run; tip.rotation.set(run * 0.1, 0, Math.sin(ph) * 0.09 * (m.sp > 0.2 ? 1 : 0)); tip.scale.set(2 - pop, pop + Math.sin(t * 2.2) * 0.008, 2 - pop); head.rotation.set(0, Math.sin(t * 0.7) * 0.15, -tip.rotation.z * 0.6); tail.rotation.x = run * 0.7 + Math.sin(t * 5) * 0.06;
    const k = Math.floor(ph / Math.PI), r = k !== step; step = k; return r && m.sp > 0.2; } };
}
