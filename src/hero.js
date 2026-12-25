// Krokodil: model z Higgsfieldu, kostru hybe kod (ziadne hotove animacie netreba).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { pencil } from './pencil.js';
import glb from '../podklady/krokodil.glb';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
// Automaticka kostra nema chvost (hybal sa s nohou) - doplnime tri kosti a prepiseme vahy.
function tail(m, bones) {
  const P = m.geometry.attributes.position, SI = m.geometry.attributes.skinIndex, SW = m.geometry.attributes.skinWeight, sk = m.skeleton, hips = bones.hips; if (!hips) return;
  const v = new THREE.Vector3(), W = []; let H = 0; for (let i = 0; i < P.count; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); W.push(v.clone()); H = Math.max(H, v.y); }
  const hp = hips.getWorldPosition(new THREE.Vector3()), zMin = Math.min(...W.filter(w => w.y < H * 0.5).map(w => w.z)), z0 = hp.z - 0.13 * H, L = z0 - zMin; bones.info = { H, hp: hp.toArray(), zMin, L }; if (L < 0.05) return;
  const at = [0, 0.38, 0.7].map(f => { const z = z0 - L * f, n = W.filter(w => w.y < H * 0.5 && Math.abs(w.z - z) < L * 0.08), c = new THREE.Vector3(0, hp.y, z); if (n.length) { c.x = n.reduce((a, w) => a + w.x, 0) / n.length; c.y = n.reduce((a, w) => a + w.y, 0) / n.length; } return c; });
  let par = hips; const base = sk.bones.length; at.forEach((c, i) => { const b = new THREE.Bone(); b.name = 'tail' + (i + 1); par.updateWorldMatrix(true, false); b.position.copy(par.worldToLocal(c.clone())); par.add(b); b.updateWorldMatrix(true, false); bones[b.name] = b; sk.bones.push(b); sk.boneInverses.push(b.matrixWorld.clone().invert().multiply(hips.matrixWorld).multiply(sk.boneInverses[sk.bones.indexOf(hips)])); par = b; });
  const S = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, hi = sk.bones.indexOf(hips);
  for (let i = 0; i < P.count; i++) { const w = W[i]; if (w.y > H * 0.5) continue; const f = (z0 - w.z) / L; if (f < -0.12) continue; const t = S(f, -0.12, 0.12), a = S(f, 0.3, 0.46), b = S(f, 0.62, 0.78); if (t < 0.05) continue; SI.setXYZW(i, hi, base, base + 1, base + 2); SW.setXYZW(i, 1 - t, t * (1 - a), t * a * (1 - b), t * a * b); }
  SI.needsUpdate = SW.needsUpdate = true; sk.init();
}
export async function loadHero() {
  const buf = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), g = await new GLTFLoader().parseAsync(buf, ''), root = g.scene, wrap = new THREE.Group(), body = new THREE.Group(); body.add(root); wrap.add(body);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3(); const bones = {};
  root.traverse(o => { if (o.isBone) bones[o.name.toLowerCase().replace(/[^a-z0-9]/g, '')] = o; });
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = pencil(0.8, { map: o.material.map, local: true, scale: 1.6 }); if (o.isSkinnedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } else box.expandByObject(o); } });
  root.traverse(o => { if (o.isSkinnedMesh) tail(o, bones); });
  const k = 1.75 / (box.max.y - box.min.y); root.scale.multiplyScalar(k); root.position.y -= box.min.y * k;
  root.updateMatrixWorld(true);
  for (const b of Object.values(bones)) { if (!b.isBone) continue; b.userData.r = b.quaternion.clone(); b.userData.p = b.position.clone(); b.userData.w = b.parent.getWorldQuaternion(new THREE.Quaternion()); }
  // otocenie kosti okolo osi postavy (x = predklon, y = krutenie, z = uklon)
  const rot = (n, x = 0, y = 0, z = 0) => { const b = bones[n]; if (!b) return; q.setFromAxisAngle(X, x); q2.setFromAxisAngle(Y, y); q.multiply(q2); q2.setFromAxisAngle(Z, z); q.multiply(q2); const w = b.userData.w; b.quaternion.copy(w).invert().multiply(q).multiply(w).multiply(b.userData.r); };
  const cur = {}; let phase = 0;
  const pose = (dt, T, rate = 14) => { for (const n in T) { const c = cur[n] ||= [0, 0, 0], f = 1 - Math.exp(-dt * rate); for (let i = 0; i < 3; i++) c[i] += ((T[n][i] || 0) - c[i]) * f; } for (const n in cur) if (n !== 'body') rot(n, ...cur[n]); };
  return {
    wrap, body, bones,
    update(dt, p, t, dance) {
      const sp = Math.hypot(p.vx, p.vz), run = Math.min(1, sp / 8); let step = false; const o = Math.floor(phase / Math.PI);
      phase += dt * (sp > 0.4 ? 5 + run * 10 : 0); if (p.on && sp > 1 && Math.floor(phase / Math.PI) !== o) step = true;
      const s = Math.sin(phase), c = Math.cos(phase); let T, spin = 0, lift = 0, tilt = 0;
      if (dance) { const d = Math.sin(t * 9); T = { leftarm: [0, 0, 1.5 + d * 0.3], rightarm: [0, 0, -1.5 + d * 0.3], leftupleg: [-0.2 - d * 0.35], rightupleg: [-0.2 + d * 0.35], leftleg: [0.3], rightleg: [0.3], spine: [0, d * 0.25, 0], head: [-0.1, 0, d * 0.15] }; lift = Math.abs(d) * 0.18; }
      else if (p.mode === 'ride') { const w = Math.sin(t * 3); T = { leftupleg: [-1.25, 0, 0.75], rightupleg: [-1.25, 0, -0.75], leftleg: [1.1], rightleg: [1.1], leftarm: [-0.75 + w * 0.06, 0, 0.1], rightarm: [-0.75 - w * 0.06, 0, -0.1], leftforearm: [-0.4], rightforearm: [-0.4], spine: [0.15 + w * 0.03], head: [-0.05, w * 0.08, 0] }; }
      else if (!p.on) {
        if (p.mode === 'pound') T = { leftarm: [-0.6, 0, 0.5], rightarm: [-0.6, 0, -0.5], leftupleg: [-1.5], rightupleg: [-1.5], leftleg: [1.7], rightleg: [1.7], spine: [0.3], head: [0.1] };
        else if (p.mode === 'long') { T = { leftarm: [1.1, 0, 0.3], rightarm: [1.1, 0, -0.3], leftupleg: [-0.9], rightupleg: [-0.6], leftleg: [0.5], rightleg: [0.4], spine: [0.2], head: [-0.35] }; tilt = 0.6; }
        else T = p.vy > 0 ? { leftarm: [-1.6, 0, 0.9], rightarm: [0.5, 0, -0.3], leftupleg: [-1.0], rightupleg: [0.35], leftleg: [1.2], rightleg: [0.7], spine: [0.05], head: [-0.15] } : { leftarm: [0, 0, 1.0 + Math.sin(t * 24) * 0.2], rightarm: [0, 0, -1.0 - Math.sin(t * 24) * 0.2], leftupleg: [-0.5], rightupleg: [-0.1], leftleg: [0.6], rightleg: [0.5], spine: [0.1], head: [0.12] };
        if (p.mode === 'triple' || p.mode === 'flip') { this.sp = (this.sp || 0) + dt * 9.5; spin = Math.min(Math.PI * 2, this.sp) * (p.mode === 'flip' ? -1 : 1); }
        if (p.mode === 'pound' && p.pound > 0) spin = (1 - p.pound / 0.22) * Math.PI * 2;
      } else if (sp > 0.4) {
        const a = 0.35 + run * 0.6; T = { leftupleg: [-s * a - 0.15], rightupleg: [s * a - 0.15], leftleg: [Math.max(0, c) * a * 1.5 + 0.1], rightleg: [Math.max(0, -c) * a * 1.5 + 0.1], leftfoot: [0], rightfoot: [0], leftarm: [s * a * 1.1, 0, -0.35], rightarm: [-s * a * 1.1, 0, 0.35], leftforearm: [-0.5 * run], rightforearm: [-0.5 * run], spine: [-0.02 - run * 0.04, s * 0.15, 0], head: [-0.1 * run, -s * 0.1, 0], hips: [0, -s * 0.1, 0] }; lift = Math.abs(c) * 0.07 * run;
      } else { const b = Math.sin(t * 2.2); T = { leftupleg: [0], rightupleg: [0], leftleg: [0], rightleg: [0], leftarm: [b * 0.05, 0, -0.4 + b * 0.05], rightarm: [-b * 0.05, 0, 0.4 - b * 0.05], leftforearm: [0], rightforearm: [0], spine: [b * 0.03, 0, 0], head: [b * 0.04, Math.sin(t * 0.7) * 0.25, 0], hips: [0] }; }
      if (p.on) this.sp = 0;
      if (p.crouch) { T = { ...T, leftupleg: [-1.2 + (T.leftupleg[0] || 0) * 0.4], rightupleg: [-1.2 + (T.rightupleg[0] || 0) * 0.4], leftleg: [1.5], rightleg: [1.5], spine: [0.45], head: [-0.4] }; lift = -0.14; }
      { const w = Math.sin(sp > 0.4 ? phase : t * 1.8), a = sp > 0.4 ? 0.28 : 0.16, up = p.on ? 0 : p.vy > 0 ? -0.35 : 0.4; T.tail1 = [up * 0.6, w * a, 0]; T.tail2 = [up * 0.5, Math.sin((sp > 0.4 ? phase : t * 1.8) - 0.7) * a, 0]; T.tail3 = [up * 0.4, Math.sin((sp > 0.4 ? phase : t * 1.8) - 1.4) * a * 1.3, 0]; }
      pose(dt, T, p.on ? 22 : 13);
      this.lift = (this.lift || 0) + (lift - (this.lift || 0)) * Math.min(1, dt * 20); this.tilt = (this.tilt || 0) + (tilt - (this.tilt || 0)) * Math.min(1, dt * 12);
      body.rotation.x = spin + this.tilt; const h = 0.85; body.position.set(0, h - h * Math.cos(spin) + this.lift, -h * Math.sin(spin));
      return step;
    },
  };
}
