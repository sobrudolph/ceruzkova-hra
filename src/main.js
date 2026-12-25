import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Sim } from './sim.js';
import { makeWorld, ground, RADIUS, SEA, ICE, ISLES } from './world.js';
import { uni, initPencil, pencil, Post } from './pencil.js';
import { loadHero } from './hero.js';
import { loadSkraba } from './skraba.js';
import { loadPaloma, loadVtaky } from './paloma.js';
import { makeZima } from './zima.js';
import { app } from './app.js';
import { sfx, unlock, toggleMute, isMuted } from './audio.js';
const $ = id => document.getElementById(id);
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; initPencil(R);
const post = new Post(R), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, 0.3, 260);
scene.background = new THREE.Color(0.93, 0.915, 0.885);
scene.add(new THREE.AmbientLight(0xffffff, 1.15)); const sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.normalBias = 0.06; scene.add(sun, sun.target);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const add = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sh; scene.add(o); return o; };

// ---- svet ----
let sea, world = makeWorld(), sim = new Sim(world); const blockM = [], coinM = [], starM = [], boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
{
  const n = 150, S = RADIUS * 2 + 24, g = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const t = add(g, pencil(0.93, { scale: 0.13 })); t.castShadow = false;
  sea = add(new THREE.RingGeometry(0.5, 245, 200, 100).rotateX(-Math.PI / 2), pencil(0.7, { scale: 0.09, wave: true }), 0, SEA, 0); sea.castShadow = sea.frustumCulled = false;
  for (const b of sim.blocks) { if (b.tree) { blockM.push(null); continue; } const m = new THREE.Group(); const a = new THREE.Mesh(boxG(b.w, b.h, b.d), b.ice ? pencil(1, { tint: '#8fbfe6', scale: 0.3 }) : pencil(b.move ? 0.5 : 0.72)); a.position.y = -b.h / 2; const l = new THREE.Mesh(boxG(b.w + 0.24, 0.32, b.d + 0.24), pencil(b.move ? 0.8 : 0.96)); l.position.y = -0.155; for (const o of [a, l]) { o.castShadow = o.receiveShadow = true; m.add(o); } m.position.set(b.x, b.y, b.z); scene.add(m); blockM.push(m); }
  for (const t of world.trees) { const k = t.k; add(new THREE.CylinderGeometry(0.28 * k, 0.42 * k, 3.4 * k + t.up, 7), pencil(0.42), t.x, t.y + 1.4 * k - t.up / 2, t.z); for (const [dx, dy, dz, r] of [[0, 4.1, 0, 1.5], [0.9, 3.5, 0.4, 1.05], [-0.9, 3.6, -0.3, 1.1], [0.1, 3.4, -0.9, 1]]) add(new THREE.IcosahedronGeometry(r * k, 2), pencil(0.66), t.x + dx * k, t.y + dy * k, t.z + dz * k); }
  // trava, kamene, obrie ceruzky
  const blade = new THREE.ConeGeometry(0.05, 0.5, 3), tuft = mergeGeometries([0, 1, 2, 3].map(i => blade.clone().translate(0, 0.25, 0).rotateZ((i - 1.5) * 0.3).rotateY(i * 1.7).translate(Math.cos(i * 1.6) * 0.09, 0, Math.sin(i * 1.6) * 0.09))), G = new THREE.InstancedMesh(tuft, pencil(0.45), 650), D = new THREE.Object3D();
  for (let i = 0; i < 650; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (RADIUS - 7), x = Math.cos(a) * r, z = Math.sin(a) * r; D.position.set(x, ground(x, z) - 0.03, z); D.rotation.y = rnd() * 6; D.scale.setScalar(sim.blocks.some(b => Math.abs(b.x - x) < b.w / 2 + 0.2 && Math.abs(b.z - z) < b.d / 2 + 0.2) ? 0.001 : 0.7 + rnd() * 0.9); D.updateMatrix(); G.setMatrixAt(i, D.matrix); } G.receiveShadow = true; G.frustumCulled = false; scene.add(G);
  for (const k of world.rocks) { const o = add(new THREE.DodecahedronGeometry(k.s, 0), pencil(0.6), k.x, k.y + 0.1, k.z); o.rotation.set(k.a, k.a * 1.7, 0); }
  world.pencils.forEach(({ x, z, L, rx, ry, rz }, i) => { const P = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, L, 6), pencil(0.8, { tint: i % 3 ? null : '#d9a400' })), w = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5, 6), pencil(0.95)), t = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 6), pencil(0.12)); b.position.y = L / 2; w.position.y = L + 2.5; t.position.y = L + 4.15; P.add(b, w, t); P.position.set(x, SEA - 4, z); P.rotation.set(rx, ry, rz); scene.add(P); });
}
const zima = makeZima(scene, add, world), clouds = [], FL = Math.hypot(ICE.x, ICE.z); for (let i = 0; i < 25; i++) { const g = new THREE.Group(), a = rnd() * 6.283, r = 45 + rnd() * 60; for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + rnd() * 1.8, 2), pencil(1)); m.position.set((j - 2) * 2.5, rnd() * 1.4 - Math.abs(j - 2) * 0.5, rnd() * 2); m.scale.y = 0.75; g.add(m); } if (i < 9) g.position.set(Math.cos(a) * r, 24 + rnd() * 13, Math.sin(a) * r); else { const f = (40 + (i - 9) / 15 * (FL - 105)) / FL, o = (i % 2 ? 1 : -1) * (25 + rnd() * 24); g.position.set(ICE.x * f + ICE.z / FL * o, 7 + rnd() * 22, ICE.z * f - ICE.x / FL * o); } g.userData.x = g.position.x; // oblaky aj popri ceste na zimny ostrov
  g.rotation.y = rnd() * 6; scene.add(g); clouds.push(g); }
const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.36 : 0.8, a = i * Math.PI / 5 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 1 }).translate(0, 0, -0.08); })(), coinG = new THREE.CylinderGeometry(0.34, 0.34, 0.1, 18).rotateX(Math.PI / 2), yel = pencil(1, { tint: '#f0b800', local: true, scale: 0.9 });
for (const s of sim.stars) starM.push(add(starG, yel, s.x, s.y, s.z)); for (const c of sim.coins) coinM.push(add(coinG, yel, c.x, c.y, c.z));
const heartG = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.6); s.bezierCurveTo(-0.95, 0.05, -0.6, 0.75, 0, 0.3); s.bezierCurveTo(0.6, 0.75, 0.95, 0.05, 0, -0.6); return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 2 }).translate(0, 0, -0.1); })(), red = pencil(1, { tint: '#d8323c', local: true, scale: 0.9 }), heartM = [];
const blob = add(new THREE.RingGeometry(0.4, 0.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x222226, transparent: true, opacity: 0.75, depthWrite: false }), 0, 0, 0, false);
// ustrizky tuhy
const parts = [], PG = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.12), pencil(0.35), 80), PD = new THREE.Object3D(); PG.frustumCulled = false; scene.add(PG);
const puff = (x, y, z, n, v = 3) => { for (let i = 0; i < n; i++) { if (parts.length >= 80) parts.shift(); const a = Math.random() * 6.283; parts.push({ x, y: y + 0.1, z, vx: Math.cos(a) * v * Math.random(), vy: 1 + Math.random() * v, vz: Math.sin(a) * v * Math.random(), l: 0.6 }); } };

// ---- ovladanie ----
const keys = {}, press = { j: false, c: false }, look = { x: 0, y: 0, idle: 9 }, touch = { x: 0, y: 0, j: false, c: false }; let state = 'menu', padJ = false, padC = false, padS = false;
const J = ['Space', 'KeyK'], C = ['ShiftLeft', 'ShiftRight', 'KeyC', 'KeyL'];
addEventListener('keydown', e => { if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter') && state !== 'play') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) { if (J.includes(e.code)) press.j = true; if (C.includes(e.code)) press.c = true; if (e.code === 'Escape' && state === 'play') pause(); } keys[e.code] = true; });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const turn = (dx, dy, k) => { look.x -= dx * k; look.y += dy * k; look.idle = 0; };
let drag = null; $('c').addEventListener('pointerdown', e => { if (state !== 'play') return; if (e.pointerType === 'mouse') lock(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (state !== 'play') return; if (document.pointerLockElement) return turn(e.movementX, e.movementY, 0.0026); if (drag && drag.id === e.pointerId) { turn(e.clientX - drag.x, e.clientY - drag.y, 0.006); drag.x = e.clientX; drag.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (drag?.id === e.pointerId) drag = null; });
const lock = () => { try { $('c').requestPointerLock?.()?.catch?.(() => {}); } catch { /* bez zamku mysi funguje tahanie */ } };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state === 'play' && wasLocked) pause(); wasLocked = !!document.pointerLockElement; }); let wasLocked = false;
// ---- dotyk: lava polovica = pohyb (joystick sa zjavi pod prstom), prava = kamera a tlacidla ----
const setTouch = on => document.body.classList.toggle('touch', on);
setTouch(matchMedia('(pointer: coarse)').matches);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(true); }, true); addEventListener('keydown', () => setTouch(false));
const st = $('stick'), kn = $('knob'); let sid = null, sx = 0, sy = 0, crouchTill = 0;
const freeStick = () => { sid = null; touch.x = touch.y = 0; kn.style.transform = st.style.transform = ''; };
const freeTouch = () => { freeStick(); touch.j = touch.c = false; crouchTill = 0; drag = null; for (const b of ['tj', 'tc']) $(b).classList.remove('on'); };
$('zone').onpointerdown = e => { if (state !== 'play' || sid !== null) return; sid = e.pointerId; try { $('zone').setPointerCapture(sid); } catch { /* nevadi */ } const b = st.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; st.style.transform = `translate(${sx - b.left - b.width / 2}px,${sy - b.top - b.height / 2}px)`; };
$('zone').onpointermove = e => { if (e.pointerId !== sid) return; const R = st.offsetWidth * 0.38; let x = (e.clientX - sx) / R, y = (e.clientY - sy) / R; const l = Math.hypot(x, y), k = l < 0.14 ? 0 : l > 1 ? 1 / l : 1; x *= k; y *= k; touch.x = x; touch.y = y; kn.style.transform = `translate(${x * R}px,${y * R}px)`; };
$('zone').onpointerup = $('zone').onpointercancel = e => { if (e.pointerId === sid) freeStick(); };
for (const [id, k] of [['tj', 'j'], ['tc', 'c']]) { const b = $(id); b.onpointerdown = e => { e.preventDefault(); if (state !== 'play') return; b.classList.add('on'); touch[k] = press[k] = true; }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { b.classList.remove('on'); if (k === 'c' && touch.c) crouchTill = performance.now() + 450; touch[k] = false; }; } // drep chvilu doznieva, aby siel dlhy skok jednym palcom
for (const n of ['contextmenu', 'gesturestart']) addEventListener(n, e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
function input(dt) {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.x, y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - touch.y, jump = J.some(k => keys[k]) || touch.j, crouch = C.some(k => keys[k]) || touch.c || performance.now() < crouchTill;
  if (keys.KeyQ) turn(-dt * 2.2, 0, 1); if (keys.KeyE) turn(dt * 2.2, 0, 1);
  const g = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected);
  if (g) { const z = v => Math.abs(v || 0) < 0.18 ? 0 : v, B = i => !!g.buttons[i]?.pressed; x += z(g.axes[0]) + (B(15) - B(14)); y -= z(g.axes[1]) + (B(13) - B(12)); const rx = z(g.axes[2]), ry = z(g.axes[3]); if (rx || ry) turn(rx * dt * 3, ry * dt * 2, 1); const a = B(0) || B(1), c = B(6) || B(7) || B(2); if (a && !padJ) press.j = true; if (c && !padC) press.c = true; padJ = a; padC = c; jump ||= a; crouch ||= c; const s = B(9); if (s && !padS) state === 'play' ? pause() : begin(); else if (a && press.j && state !== 'play') { press.j = false; begin(); } padS = s; }
  const f = view.yaw, s = Math.sin(f), c = Math.cos(f), r = { mx: s * y - c * x, mz: c * y + s * x, jump, crouch, jumpP: press.j, crouchP: press.c }; press.j = press.c = false; return r;
}

// ---- kamera okolo postavy ----
const view = { yaw: Math.PI, pitch: 0.34, dist: 8.5, far: 8.5, off: 0, lift: 0, d: 8.5, x: 0, y: 0, z: 0 };
function camera(dt, p) {
  view.yaw += look.x; view.pitch = Math.max(-0.25, Math.min(1.25, view.pitch + look.y)); look.x = look.y = 0; look.idle += dt; const ride = p.mode === 'ride';
  if (ride && state === 'play') { if (look.idle > 0.8) { const a = Math.atan2(Math.sin(p.yaw - view.yaw), Math.cos(p.yaw - view.yaw)); view.yaw += a * (1 - Math.exp(-dt * 1.9)); view.pitch += (0.13 - view.pitch) * (1 - Math.exp(-dt * 1.5)); } }
  else if (look.idle > 1.2 && state === 'play') { const sp = Math.hypot(p.vx, p.vz); if (sp > 2) { const a = Math.atan2(Math.sin(p.yaw - view.yaw), Math.cos(p.yaw - view.yaw)); view.yaw += Math.sin(a) * dt * 0.9 * sp / 8; } }
  const k = 1 - Math.exp(-dt * 14), ky = 1 - Math.exp(-dt * (p.on || ride || p.y < view.y - 1.5 ? 8 : 2.5)); view.x += (p.x - view.x) * k; view.z += (p.z - view.z) * k; view.y += (p.y - view.y) * ky;
  // ked nieco zavadzia, kamera sa zdvihne nad postavu
  const ty = view.y + 1.35, clear = (a, yw = view.yaw) => { if (ride) return view.dist; const sy = Math.sin(yw), cy = Math.cos(yw), h = Math.cos(a), v = Math.sin(a); for (let s = 0.6; s <= view.dist; s += 0.25) { const x = view.x - sy * h * s, y = ty + v * s, z = view.z - cy * h * s, m = Math.min(0.3, s * 0.25); if (y < ground(x, z) + 0.35 || sim.blocks.some(b => !b.tree && Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m && y < b.y + 0.3 && y > b.y - b.h - 0.3)) return Math.max(0.6, s - 0.3); } return view.dist; };
  let best = 0, bd = -1; for (let e = 0; view.pitch + e <= 1.4; e += 0.12) { const d = clear(view.pitch + e); if (d > bd + 0.4) { bd = d; best = e; } if (d >= Math.min(4.5, view.dist)) break; }
  if (bd < 4 && look.idle > 0.4) for (let o = 0.3; o < 3.2; o += 0.3) { const l = clear(view.pitch + 0.2, view.yaw + o), r = clear(view.pitch + 0.2, view.yaw - o); if (Math.max(l, r) >= Math.min(4.5, view.dist)) { view.yaw += (l >= r ? 1 : -1) * dt * 2.2; break; } }
  view.lift += (best - view.lift) * (1 - Math.exp(-dt * 7)); const an = view.pitch + view.lift, far = clear(an), cp = Math.cos(an), dx = -Math.sin(view.yaw) * cp, dy = Math.sin(an), dz = -Math.cos(view.yaw) * cp;
  view.d += (far - view.d) * (far < view.d ? 1 - Math.exp(-dt * 25) : 1 - Math.exp(-dt * 3)); cam.position.set(view.x + dx * view.d, Math.max(ty + dy * view.d, ground(view.x + dx * view.d, view.z + dz * view.d) + 0.4, SEA + 0.8), view.z + dz * view.d); cam.lookAt(view.x, ty, view.z); if (shake > 0) { shake -= dt; cam.position.x += Math.sin(T * 70) * shake * 0.4; cam.position.y += Math.cos(T * 83) * shake * 0.3; }
}

// ---- hra ----
let hero, paloma, birds = [], coo = 3, met = false, lead = { x: 0, y: 24, z: 40, yaw: 0 }, trail = { x: 0, z: 0, s: 1, on: false }, shake = 0, cats = [], last = 0, T = 0, dance = 0, toastT = 0; const say = (t, s = 2.5) => { $('toast').textContent = t; $('toast').style.opacity = 1; toastT = s; };
// 5 srdiecok, kazde sa mina po polovici
const hearts = () => { let h = ''; const d = 'M16 28C3 19 1 11 5 6.500 9 2.500 14 4.500 16 9.500 18.500 4 24 2.500 27.500 7 31 12 28 19.500 16 28Z'; for (let i = 0; i < 5; i++) { const n = Math.max(0, Math.min(2, sim.p.hp - i * 2)); h += `<svg viewBox="0 0 32 32"><path d="${d}" fill="#f7f4ee"/>${n ? `<g style="clip-path:inset(0 ${n === 1 ? 50 : 0}% 0 0)"><path d="${d}" fill="#d8323c"/><path d="M4 15 13 5M6 20 22 4M9 23 28 6M13 25 29 11M17 26 28 16" stroke="#8e1a24" stroke-width="1.100" opacity=".55"/></g>` : ''}${n === 1 ? '<path d="M16 9.500 14.500 14 17.500 18 15 22.500 16 28" fill="none" stroke="#2a292c" stroke-width="1.600"/>' : ''}<path d="${d}" fill="none" stroke="#2a292c" stroke-width="2.300" stroke-linejoin="round"/></svg>`; } return `<div id="hp" role="img" aria-label="Život ${sim.p.hp / 2} z 5">${h}</div>`; };
const hud = () => { $('hud').innerHTML = hearts() + (() => { const l = sim.left(), h = sim.stars.filter(s => !s.ice).length, w = sim.stars.length - h; if (!l.stars && !l.coins && !l.cats && (sim.p.mode === 'ride' || sim.isle(sim.p.x, sim.p.z) === 1)) return `Zimné hviezdy ${sim.stars.filter(s => s.ice && s.got).length}/${w}`; return `Hviezdy ${h - l.stars}/${h}<br>Mince ${sim.nCoins}/${sim.coins.length}<br>Škraby ${sim.enemies.length - l.cats}/${sim.enemies.length}`; })(); };
const rest = () => { const l = sim.left(), a = []; if (l.stars) a.push(l.stars === 1 ? 'hviezda' : `hviezdy (${l.stars})`); if (l.coins) a.push(l.coins === 1 ? 'minca' : `mince (${l.coins})`); if (l.cats) a.push(l.cats === 1 ? 'Škraba' : `Škraby (${l.cats})`); return a.length ? 'Ešte chýba: ' + a.join(', ') : ''; };
function begin() { if (!hero) return; unlock(); state = 'play'; $('menu').hidden = true; $('hud').hidden = $('pause').hidden = false; document.activeElement?.blur(); if (!document.body.classList.contains('touch')) lock(); else if (!document.fullscreenElement) try { document.documentElement.requestFullscreen?.()?.catch?.(() => {}); } catch { /* iPhone celu obrazovku nema */ } look.idle = 9; hud(); }
function pause() { state = 'pause'; freeTouch(); $('menu').hidden = false; $('start').textContent = 'Pokračovať'; document.exitPointerLock?.(); }
$('start').onclick = begin; $('pause').onclick = pause; const mt = () => { $('mute').textContent = isMuted() ? 'zvuk: vyp' : 'zvuk: zap'; }; $('mute').onclick = () => { toggleMute(); mt(); }; mt();
function events() {
  for (const e of sim.ev) { e.g = Math.max(0, 1 - Math.hypot(e.x - sim.p.x, e.z - sim.p.z) / 26); sfx(e);
    if (e.t === 'alert' && !met) { met = true; say('Pozor, Škraba! Skoč jej 3× na chrbát.', 3.5); } if (e.t === 'stomp') { puff(e.x, e.y + 1.4, e.z, 12, 4); say(e.hp > 1 ? `Ešte ${e.hp}×!` : 'Ešte raz!', 1.2); } if (e.t === 'kill') { puff(e.x, e.y + 1, e.z, 20, 5); const r = rest(); say('Škraba je porazená!' + (r ? ' ' + r : ''), 3); } if (e.t === 'catland') puff(e.x, e.y, e.z, 8, 2.5); if (e.t === 'poof') puff(e.x, e.y + 0.4, e.z, 22, 4);
    if (e.t === 'hurt') { puff(e.x, e.y + 0.9, e.z, 10, 4); shake = 0.35; } if (e.t === 'heal') { puff(e.x, e.y, e.z, 12, 3); say('Srdiečko!', 1); } if (e.t === 'die') { shake = 0.5; say('Došli ti srdiečka. Skús znova!', 2.2); } if (e.t === 'land' && e.v > 7) puff(e.x, e.y, e.z, 6, 2); if (e.t === 'slam') puff(e.x, e.y, e.z, 20, 5); if (e.t === 'jump' || e.t === 'wall' || e.t === 'long') puff(e.x, e.y, e.z, 5, 2); if (e.t === 'coin') { puff(e.x, e.y, e.z, 5, 2.5); if (!sim.left().coins) say('Máš všetky mince! ' + rest(), 3); } if (e.t === 'splash') { puff(e.x, SEA, e.z, 26, 7); say('Čľup!', 1); }
    if (e.t === 'star') { dance = 1.6; puff(e.x, e.y, e.z, 24, 5); const w = sim.stars.filter(s => s.ice && !s.got).length, ice = sim.stars.find(s => s.name === e.name)?.ice; if (ice && !w) say('Máš všetky zimné hviezdy! Si majster!', 8); else if (!ice && !sim.left().stars) say('Máš všetky hviezdy! ' + rest(), 4); else say(`Hviezda: ${e.name}`); }
    if (e.t === 'paloma') { view.at = 4.2; say('Letí po teba Paloma!', 4.5); } if (e.t === 'ready') { puff(e.x, e.y, e.z, 1); say('Nasadni na Palomu!', 4); } if (e.t === 'mount') { rideUI(true); say(e.isle ? 'Leť za šípkou na zimný ostrov!' : 'Leť za šípkou domov!', 4); } if (e.t === 'lost') say('Paloma ťa vracia na cestu.', 2.5); if (e.t === 'landed') { rideUI(false); puff(e.x, e.y, e.z, 16, 4); say(e.isle ? 'Vitaj na zimnom ostrove!' : 'Si doma!', 3.5); }
  }
  if (sim.ev.length) hud(); sim.ev.length = 0;
}
const rideUI = on => { $('tj').textContent = on ? 'hore' : 'skok'; $('tc').textContent = on ? 'dole' : 'drep'; };
// sipka: v lete ukazuje ostrov, na zemi cakajucu Palomu
function arrow(p) {
  const b = sim.bird, fly = b.st === 'fly', I = ISLES[b.to], far = b.st === 'wait' && Math.hypot(b.x - p.x, b.z - p.z) > 12, on = state === 'play' && (fly || far); $('sip').hidden = !on; if (!on) return;
  const dx = (fly ? I.x : b.x) - p.x, dz = (fly ? I.z : b.z) - p.z, s = Math.sin(view.yaw), c = Math.cos(view.yaw); $('sipg').setAttribute('transform', `rotate(${(Math.atan2(dz * s - dx * c, dx * s + dz * c) * 57.3 + Math.sin(T * 6) * 2).toFixed(1)}) translate(0 ${(Math.sin(T * 5) * 3).toFixed(1)})`); $('sipt').textContent = `${fly ? I.name : 'Paloma'} ${Math.max(0, Math.round((Math.hypot(dx, dz) - (fly ? I.r : 0)) / 5) * 5)} m`;
}
function frame(dt) {
  T += dt; uni.uTime.value = T; const p = sim.p, inp = input(dt);
  if (state === 'play') { const n = Math.ceil(dt * 90); for (let i = 0; i < n; i++) { sim.step(dt / n, dance > 0 && p.on ? {} : { ...inp, jumpP: inp.jumpP && !i, crouchP: inp.crouchP && !i }); } events(); }
  else if (state === 'menu') { view.yaw = Math.PI + 2.6 + Math.sin(T * 0.25) * 0.35; view.pitch = 0.16; view.dist = 5.2; }
  if (state === 'play') view.dist += ((p.mode === 'ride' ? 12.5 : view.far) - view.dist) * (1 - Math.exp(-dt * 3));
  const off = state === 'menu' && innerWidth > innerHeight ? innerWidth * 0.2 : 0; if (off !== view.off) { view.off = off; off ? cam.setViewOffset(innerWidth, innerHeight, off, 0, innerWidth, innerHeight) : cam.clearViewOffset(); }
  dance = Math.max(0, dance - (p.on ? dt : 0)); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0;
  sim.blocks.forEach((b, i) => blockM[i]?.position.set(b.x, b.y, b.z));
  sim.stars.forEach((s, i) => { starM[i].visible = !s.got; starM[i].rotation.y = T * 2; starM[i].position.y = s.y + Math.sin(T * 2 + i) * 0.12; }); sim.coins.forEach((c, i) => { coinM[i].visible = !c.got && cam.position.distanceTo(coinM[i].position) > 4; coinM[i].rotation.y = T * 3 + i; });
  clouds.forEach((c, i) => { c.position.x += dt * (0.3 + i * 0.05); if (c.position.x > c.userData.x + 40) c.position.x -= 80; });
  if (paloma) { const b = sim.bird, on = b.st !== 'none', d = state === 'pause' ? 0 : dt; paloma.wrap.visible = on; if (on) { paloma.wrap.position.set(b.x, b.y, b.z); paloma.wrap.rotation.y = b.yaw; if (paloma.update(d, b, T) && state === 'play') sfx({ t: 'flap', g: b.st === 'fly' ? 1 : Math.max(0, 1 - Math.hypot(b.x - p.x, b.z - p.z) / 50) }); if (state === 'play' && b.st === 'wait' && (coo -= dt) < 0) { coo = 6 + Math.random() * 5; sfx({ t: 'coo', g: 0.7 * Math.max(0, 1 - Math.hypot(b.x - p.x, b.z - p.z) / 30) }); } }
    // krdel: v lete okolo Palomy, inak kruzi nad ostrovom
    const ride = p.mode === 'ride', I = ISLES[Math.max(0, sim.isle(p.x, p.z))], w = T * 0.16, tx = ride ? p.x + p.vx * 0.6 : I.x + Math.sin(w) * I.r * 0.8, tz = ride ? p.z + p.vz * 0.6 : I.z + Math.cos(w) * I.r * 0.8, ty = ride ? p.y + 1 : 24, dx = tx - lead.x, dy = ty - lead.y, dz = tz - lead.z, l = Math.hypot(dx, dy, dz) || 1, m = Math.min(l, d * (ride ? 24 : 9)); if (l > 260) { lead.x = tx; lead.y = ty; lead.z = tz; } else { lead.x += dx / l * m; lead.y += dy / l * m; lead.z += dz / l * m; } lead.yaw = ride ? sim.bird.yaw : w + Math.PI / 2; for (const k of birds) k.update(d, T, lead); if (ride && state === 'play' && Math.random() < dt * 0.35) sfx({ t: 'chirp' }); }
  arrow(p); { const r = Math.hypot(p.x, p.z), i = Math.hypot(p.x - ICE.x, p.z - ICE.z); if (r < 66) sea.position.set(0, SEA, 0); else if (i < 50) sea.position.set(ICE.x, SEA, ICE.z); else sea.position.set(view.x, SEA, view.z); }
  if (hero) { const down = p.dead > 0 && p.hp <= 0 && p.y > SEA; hero.wrap.visible = (!p.dead || down) && !(p.flash > 0 && !p.dead && T * 12 % 1 < 0.4); hero.wrap.rotation.order = 'YXZ'; hero.wrap.rotation.x = down ? -Math.min(1.5, (1.3 - p.dead) * 6) : 0; hero.wrap.position.set(p.x, p.y, p.z); hero.wrap.rotation.y = p.yaw; hero.wrap.rotation.z = 0; if (p.mode === 'ride' && paloma) { paloma.seat.getWorldPosition(hero.wrap.position); hero.wrap.rotation.x = sim.bird.pitch + 0.12; hero.wrap.rotation.z = sim.bird.roll; }
    const snow = p.on && !p.block && !p.dead && sim.isle(p.x, p.z) === 1; if (hero.update(state === 'pause' ? 0 : dt, p, T, dance > 0 && p.on) && state === 'play') { sfx({ t: snow ? 'snow' : 'step' }); }
    if (snow && state === 'play') { const put = s => zima.print(p.x - Math.cos(p.yaw) * 0.2 * s, p.z + Math.sin(p.yaw) * 0.2 * s, p.yaw), d = Math.hypot(p.x - trail.x, p.z - trail.z); if (!trail.on) { put(1); put(-1); trail.x = p.x; trail.z = p.z; } else if (d > 0.72) { trail.s = -trail.s; put(trail.s); trail.x = p.x; trail.z = p.z; } } trail.on = snow; }
  sim.enemies.forEach((e, i) => { const c = cats[i]; if (!c) return; c.wrap.visible = !e.gone; if (e.gone) return; c.wrap.position.set(e.x, e.y, e.z); c.wrap.rotation.y = e.yaw; c.update(state === 'pause' ? 0 : dt, e, T); });
  sim.hearts.forEach((h, i) => { const m = heartM[i] ||= add(heartG, red, h.x, h.y, h.z); m.visible = !h.got; m.rotation.y = T * 2; m.position.y = h.y + Math.sin(T * 3) * 0.1; });
  const f = sim.floor(p.x, p.z, p.y); blob.position.set(p.x, f + 0.04, p.z); blob.visible = !p.on && !p.dead && f > SEA && p.mode !== 'ride'; blob.scale.setScalar(Math.max(0.5, 1.2 - (p.y - f) * 0.08));
  for (let i = 0; i < 80; i++) { const q = parts[i]; if (q && q.l > 0) { q.l -= dt; q.vy -= 14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; PD.position.set(q.x, q.y, q.z); PD.rotation.set(q.l * 9, q.l * 7, 0); PD.scale.setScalar(Math.max(0.01, Math.min(1, q.l * 3))); } else PD.scale.setScalar(0); PD.updateMatrix(); PG.setMatrixAt(i, PD.matrix); } PG.instanceMatrix.needsUpdate = true; while (parts.length && parts[0].l <= 0) parts.shift();
  camera(dt, p); if (state === 'play' && view.at > 0) { view.at -= dt; const b = sim.bird, a = Math.atan2(b.x - p.x, b.z - p.z) - view.yaw; if (look.idle > 0.5) { view.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 2.5)); view.pitch += (0.02 - view.pitch) * (1 - Math.exp(-dt * 2)); } } post.m.uniforms.sn.value = zima.update(state === 'pause' ? 0 : dt, cam, innerHeight * R.getPixelRatio()); sun.target.position.set(view.x, view.y, view.z); sun.position.set(view.x + 18, view.y + 36, view.z + 14); post.render(scene, cam, T);
}
// Na pomalsom pocitaci sa samo znizi rozlisenie, aby hra ostala plynula.
// Ak to ani po dvoch znizeniach nepomoze (napr. usporny rezim s 30 snimkami), vrati sa ostry obraz.
let q = 1, slow = 0, cnt = 0, was = 0, vain = 0;
function size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const pr = Math.min(devicePixelRatio || 1, 1.75) * q; R.setPixelRatio(pr); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 70 : 55; view.off = -1; cam.updateProjectionMatrix(); post.size(w, h, pr); }
R.setAnimationLoop(t => { const raw = (t - last) / 1000 || 0.016, dt = Math.min(0.05, raw); last = t; frame(dt); if (state === 'play' && raw < 0.25) { slow += raw; if (++cnt === 60) { const av = slow / 60; if (av > 0.021 && q > 0.5 && vain < 2) { vain = was && av > was * 0.93 ? vain + 1 : 0; was = av; q = vain < 2 ? q * 0.85 : 1; size(); } slow = cnt = 0; } } });
$('start').disabled = true; $('start').textContent = 'Načítavam…';
addEventListener('resize', size); size();
view.x = sim.p.x; view.y = sim.p.y; view.z = sim.p.z;
Promise.all([loadHero(), loadSkraba(), loadPaloma(), loadVtaky()]).then(([h, mk, pa, vt]) => { hero = h; paloma = pa; birds = vt; scene.add(pa.wrap, ...vt.map(v => v.wrap)); scene.add(h.wrap); cats = sim.enemies.map(() => { const c = mk(); scene.add(c.wrap); return c; }); $('start').disabled = false; $('start').textContent = 'Hrať'; }).catch(e => { console.error(e); $('start').textContent = 'Postavu sa nepodarilo načítať'; });
app({ $, state: () => state, sim });
window.__hra = { sim, cam, zima, get paloma() { return paloma; }, get birds() { return birds; }, view, frame, keys, press, get hero() { return hero; }, get cats() { return cats; }, get state() { return state; }, R, get q() { return q; } };
