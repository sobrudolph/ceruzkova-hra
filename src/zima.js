// Zimny ostrov: sneh, zasnezene jedle, snehuliaci, padajuce vlocky a slapaje.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pencil, uni } from './pencil.js';
import { ICE, iceGround } from './world.js';
export function makeZima(scene, add, world) {
  const S = ICE.r * 2 + 24, n = 180, g = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, iceGround(p.getX(i) + ICE.x, p.getZ(i) + ICE.z)); g.computeVertexNormals(); add(g, pencil(1, { scale: 0.07 }), ICE.x, 0, ICE.z).castShadow = false;
  const snow = pencil(1, { scale: 0.2 }), dark = pencil(0.42), coal = pencil(0.08), carrot = pencil(1, { tint: '#ef7d1a', local: true, scale: 0.9 });
  // les je zlepeny do troch velkych tvarov, aby kreslenie ostalo rychle
  const G3 = [[], [], []], at3 = (i, geo, x, y, z) => G3[i].push(geo.translate(x - ICE.x, y, z - ICE.z));
  for (const f of world.firs) { const k = f.k; at3(0, new THREE.CylinderGeometry(0.26 * k, 0.38 * k, 2.6 * k, 7), f.x, f.y + 1.2 * k, f.z);
    for (const [y, r, h] of [[2.1, 1.75, 2.2], [3.5, 1.35, 1.9], [4.7, 0.92, 1.7]]) { at3(1, new THREE.ConeGeometry(r * k, h * k, 10), f.x, f.y + (y + h / 2) * k, f.z); at3(2, new THREE.ConeGeometry(r * 0.72 * k, h * 0.74 * k, 10), f.x, f.y + (y + h * 0.68) * k, f.z); } }
  [dark, pencil(0.5), snow].forEach((m, i) => add(mergeGeometries(G3[i]), m, ICE.x, 0, ICE.z));
  for (const m of world.snowmen) { const k = m.k, G = new THREE.Group(), put = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
    put(new THREE.SphereGeometry(1, 18, 14), snow, 0, 0.75, 0); put(new THREE.SphereGeometry(0.72, 18, 14), snow, 0, 1.95, 0); put(new THREE.SphereGeometry(0.5, 16, 12), snow, 0, 2.85, 0); put(new THREE.ConeGeometry(0.09, 0.6, 7).rotateX(Math.PI / 2), carrot, 0, 2.82, 0.72);
    for (const s of [-1, 1]) { put(new THREE.SphereGeometry(0.07, 6, 5), coal, s * 0.18, 3, 0.44); const a = put(new THREE.CylinderGeometry(0.04, 0.06, 1.2, 5), dark, s * 1.1, 2.25, 0); a.rotation.z = -s * 1; } for (let i = 0; i < 3; i++) put(new THREE.SphereGeometry(0.075, 6, 5), coal, 0, 1.65 + i * 0.27, 0.68 - Math.abs(i - 1) * 0.05);
    put(new THREE.CylinderGeometry(0.42, 0.34, 0.5, 10), dark, 0, 3.45, 0).rotation.z = 0.12; G.position.set(m.x, m.y, m.z); G.rotation.y = m.a; G.scale.setScalar(k); scene.add(G); }
  for (const r of world.iceRocks) { const o = add(new THREE.DodecahedronGeometry(r.s, 0), pencil(0.6), r.x, r.y + 0.1, r.z); o.rotation.set(r.a, r.a * 1.7, 0); add(new THREE.SphereGeometry(r.s * 0.75, 10, 6, 0, 6.3, 0, 1.4), snow, r.x, r.y + r.s * 0.45, r.z); }
  // vlocky: cele v grafickej karte, stale okolo kamery
  const N = 4000, B = 44, pos = new Float32Array(N * 3), sd = new Float32Array(N); for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * B; pos[i * 3 + 1] = Math.random() * B; pos[i * 3 + 2] = Math.random() * B; sd[i] = Math.random(); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fg.setAttribute('sd', new THREE.BufferAttribute(sd, 1));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: uni.uTime, k: { value: 0 }, H: { value: 800 }, c: { value: new THREE.Vector3() } },
    vertexShader: `attribute float sd; uniform float uTime, k, H; uniform vec3 c; varying float a, r; const float B = ${B}.;
      void main(){ vec3 q = position; q.y -= uTime * (2. + sd * 1.8); q.x += sin(uTime * (.6 + sd) + sd * 40.) * .7 + uTime * .8; q.z += cos(uTime * (.5 + sd) + sd * 70.) * .7; q = mod(q - c, B) - B * .5; vec4 m = viewMatrix * vec4(q + c, 1.); gl_Position = projectionMatrix * m;
        float d = -m.z; a = step(sd, k) * smoothstep(B * .5, B * .35, length(q)) * smoothstep(.8, 2.5, d); r = sd * 6.; gl_PointSize = clamp(H * (.17 + .13 * fract(sd * 7.)) / max(d, .5), 3., H * .045); if (a <= 0.) gl_PointSize = 0.; }`,
    fragmentShader: `varying float a, r; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float l = length(p), t = atan(p.y, p.x) + r; float s = .62 + .22 * cos(t * 6.); if (l > s + .14) discard; float ink = smoothstep(s - .16, s - .02, l); gl_FragColor = vec4(mix(vec3(1.), vec3(.2,.2,.24), ink * .8), a * .95); }` });
  const flakes = new THREE.Points(fg, fm); flakes.frustumCulled = false; scene.add(flakes);
  // slapaje: posledne kroky ostanu v snehu, najstarsie sneh zasype. Kazdy ma svoje: krokodil, vtaky a Gulko.
  const foot = new THREE.Shape(); foot.moveTo(0, -0.24); foot.bezierCurveTo(0.13, -0.24, 0.13, -0.08, 0.15, 0.02); foot.bezierCurveTo(0.2, 0.06, 0.25, 0.16, 0.2, 0.25); foot.bezierCurveTo(0.14, 0.24, 0.09, 0.18, 0.08, 0.13); foot.bezierCurveTo(0.09, 0.2, 0.06, 0.32, 0, 0.36); foot.bezierCurveTo(-0.06, 0.32, -0.09, 0.2, -0.08, 0.13); foot.bezierCurveTo(-0.09, 0.18, -0.14, 0.24, -0.2, 0.25); foot.bezierCurveTo(-0.25, 0.16, -0.2, 0.06, -0.15, 0.02); foot.bezierCurveTo(-0.13, -0.08, -0.13, -0.24, 0, -0.24); foot.closePath();
  const toe = (a, l, w) => { const s = new THREE.Shape(), c = Math.cos(a), n = Math.sin(a), P = (x, y) => [x * c + y * n, y * c - x * n]; s.moveTo(...P(-w, 0)); s.lineTo(...P(-w * 0.7, l * 0.8)); s.lineTo(...P(0, l)); s.lineTo(...P(w * 0.7, l * 0.8)); s.lineTo(...P(w, 0)); s.closePath(); return s; }, claw = [toe(0, 0.36, 0.035), toe(0.6, 0.3, 0.035), toe(-0.6, 0.3, 0.035), toe(Math.PI, 0.2, 0.03)];
  const sole = new THREE.Shape(); sole.absellipse(0, 0.12, 0.17, 0.22, 0, 6.283); const heel = new THREE.Shape(); heel.absellipse(0, -0.24, 0.13, 0.1, 0, 6.283);
  const D = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), nn = new THREE.Vector3(), q = new THREE.Quaternion();
  const layer = (shape, M) => { const F = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape, 5).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0x4a4a52, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, side: THREE.DoubleSide }), M); F.frustumCulled = false; F.renderOrder = 1; D.scale.setScalar(0); D.updateMatrix(); for (let i = 0; i < M; i++) F.setMatrixAt(i, D.matrix); scene.add(F); return { F, M, at: 0, old: [] }; };
  const kinds = { croc: layer(foot, 260), bird: layer(claw, 180), boot: layer([sole, heel], 180) };
  const print = (x, z, yaw, s = 1, kind = 'croc') => { if (Math.hypot(x - ICE.x, z - ICE.z) > ICE.r - 3) return; const K = kinds[kind], e = 0.3, y = iceGround(x, z); nn.set(iceGround(x - e, z) - iceGround(x + e, z), 2 * e, iceGround(x, z - e) - iceGround(x, z + e)).normalize(); K.old[K.at] = { x, y: y + 0.045, z, s, l: 75, q: new THREE.Quaternion().setFromUnitVectors(up, nn).multiply(q.setFromAxisAngle(up, yaw)) }; K.at = (K.at + 1) % K.M; };
  return { print, prints: (kind = 'croc') => kinds[kind].old.filter(o => o && o.l > 0).length, F: kinds.croc.F,
    update(dt, cam, h) { const d = Math.hypot(cam.position.x - ICE.x, cam.position.z - ICE.z), k = Math.max(0, Math.min(1, 1 - (d - ICE.r - 5) / 45)); fm.uniforms.k.value = k; fm.uniforms.H.value = h; fm.uniforms.c.value.copy(cam.position); flakes.visible = k > 0;
      for (const { F, M, old } of Object.values(kinds)) { F.visible = d < ICE.r + 70; if (F.visible) { for (let i = 0; i < M; i++) { const o = old[i]; if (!o || o.l <= -1) continue; o.l -= dt; const s = o.s * Math.max(0, Math.min(1, o.l / 12)); if (o.l <= 0) o.l = -1; D.position.set(o.x, o.y, o.z); D.quaternion.copy(o.q); D.scale.set(s, 1, s); D.updateMatrix(); F.setMatrixAt(i, D.matrix); } F.instanceMatrix.needsUpdate = true; } } return k; } };
}
