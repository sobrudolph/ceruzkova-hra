// Skusobne ihrisko: sivy "blockout". Skutocny svet pride podla kresby.
const S = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const RADIUS = 58, SEA = -5;
// druhy ostrov: zimny (stred, polomer); leti sa nan na Palome
export const ICE = { x: 120, z: 195, r: 42 };
export const ISLES = [{ x: 0, z: 0, r: RADIUS, name: 'Domov' }, { x: ICE.x, z: ICE.z, r: ICE.r, name: 'Zimný ostrov' }];
export function iceGround(x, z) {
  const u = x - ICE.x, v = z - ICE.z, r = Math.hypot(u, v);
  let h = 0.5 + Math.sin(u * 0.11) * Math.cos(v * 0.1) * 0.6;
  h += 9 * (1 - S(Math.hypot(u - 13, v - 11), 3, 21)); // zasnezeny kopec
  h += 2.6 * (1 - S(Math.hypot(u + 18, v - 13), 4, 13));
  return h - 14 * S(r, ICE.r - 6, ICE.r + 6);
}
export function ground(x, z) { // vyska terenu; za okrajom ostrova pada do mora
  const r = Math.hypot(x, z); if (r > 110) return Math.hypot(x - ICE.x, z - ICE.z) < ICE.r + 12 ? iceGround(x, z) : -14.5;
  let h = Math.sin(x * 0.09) * Math.cos(z * 0.08) * 0.7;
  h += 11 * (1 - S(Math.hypot(x - 22, z + 26), 4, 25)); // kopec
  h += 3 * (1 - S(Math.hypot(x + 32, z - 20), 5, 14));  // kopcek
  h *= S(r, 4, 14) * 0.9 + 0.1;
  return h - 14 * S(r, RADIUS - 6, RADIUS + 6);
}
export function makeWorld() {
  const blocks = [], b = (x, top, z, w, d, h = 1, o = {}) => blocks.push({ x, y: top, z, w, d, h, ...o });
  // schody z plosiniek
  b(-12, 1.6, -10, 4, 4, 3); b(-17, 3.2, -14, 4, 4, 5); b(-23, 4.8, -16, 4, 4, 7); b(-28, 6.4, -20, 5, 5, 9);
  // pohyblive plosinky k veze
  b(-28, 7.2, -27.6, 3.5, 3.5, 0.6, { move: { x: 5, y: 0, z: 0, per: 6 } });
  b(-28, 8.6, -35.4, 6, 6, 13);
  // sachta na odrazanie od stien
  b(14, 12, 20, 1.5, 7, 15); b(18.6, 12, 20, 1.5, 7, 15); b(16.3, 8, 25, 6.1, 3, 11);
  // dlhy skok
  b(-8, 3, 28, 4, 4, 5); b(-8, 1.7, 23, 4, 4, 4); b(3, 3, 28, 4, 4, 5);
  const trees = [];
  for (const [x, z, k] of [[9, 9, 1], [-9, 14, 1.2], [-22, 4, 1], [30, 6, 1.3], [36, -6, 1], [5, -24, 1.1], [-6, -34, 1], [25, 34, 1.2], [-20, 36, 1.1], [-42, 6, 1], [-40, -14, 1.2], [12, -42, 1], [-5, 42, 1], [42, 14, 1], [8, -16, 0.9]]) {
    let y = ground(x, z), g = y; for (let i = 0; i < 48; i++) { const a = i * 0.785, r = (1 + i % 3) * (1.8 * k + 1.2) / 3; g = Math.max(g, ground(x + Math.cos(a) * r, z + Math.sin(a) * r)); }
    const up = Math.max(0, g + 2.6 - y - 2.5 * k); y += up; trees.push({ x, y, z, k, up }); // na svahu dlhsi kmen, aby sa pod korunu zmestili postavy
    const o = { x, z, tree: true, round: true }; // kmen a koruna su pevne
    blocks.push({ ...o, y: y + 3 * k, w: 0.8 * k, d: 0.8 * k, h: 3 * k + 1 + up, low: true }, { ...o, y: y + 5.5 * k, w: 3.6 * k, d: 3.6 * k, h: 3 * k, dome: 1.6 * k });
  }
  const top = (x, z) => ground(x, z) + 1.1;
  const stars = [
    { x: 22, y: top(22, -26) + 0.3, z: -26, name: 'Vrchol kopca' }, { x: -28, y: 9.9, z: -35.4, name: 'Veža' },
    { x: 16.3, y: 9.3, z: 25, name: 'Šachta' }, { x: 3, y: 4.3, z: 28, name: 'Dlhý skok' }, { x: -32, y: top(-32, 20) + 3.4, z: 20, name: 'Trojskok' },
  ];
  const coins = [], c = (x, z, up = 0) => coins.push({ x, y: top(x, z) - 0.3 + up, z });
  for (let i = 0; i < 8; i++) c(Math.cos(i * Math.PI / 4) * 6, Math.sin(i * Math.PI / 4) * 6);
  for (let i = 0; i < 8; i++) c(6 + i * 2, -7 - i * 2.4);
  for (let i = 0; i < 6; i++) c(-14 - i * 3, 8 + i * 1.8);
  for (const k of blocks.slice(0, 4)) coins.push({ x: k.x, y: k.y + 0.8, z: k.z });
  const enemies = [{ x: 20, z: 8 }, { x: -21, z: 14 }, { x: 9, z: -33 }]; // kde byvaju Skraby
  // kamene (pevne)
  const rocks = []; let sd = 4711; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60 && rocks.length < 14; i++) { const a = rnd() * 6.283, r = 16 + rnd() * 34, s = 0.35 + rnd() * 0.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocks.some(b => Math.hypot(b.x - x, b.z - z) < 5) || enemies.some(e => Math.hypot(e.x - x, e.z - z) < 5) || coins.some(c => Math.hypot(c.x - x, c.z - z) < 1.8) || stars.some(c => Math.hypot(c.x - x, c.z - z) < 4)) continue;
    const y = ground(x, z); rocks.push({ x, y, z, s, a: rnd() * 6 }); blocks.push({ x, z, y: y + 0.1 + s * 0.8, w: s * 1.75, d: s * 1.75, h: s * 0.8 + 1, tree: true, round: true, low: true }); }
  // ---- zimny ostrov ----
  const X = ICE.x, Z = ICE.z, ig = (u, v) => iceGround(X + u, Z + v), solid = { tree: true, round: true }, firs = [], snowmen = [], iceRocks = [];
  for (const [u, v, k] of [[-8, 6, 1.2], [-27, -4, 1], [-14, 27, 1.1], [27, -9, 1.2], [3, 31, 1], [31, 12, 1.1], [14, -27, 1], [-31, 10, 1.1], [-5, -8, 0.9], [22, -22, 0.9], [-22, 23, 0.9]]) {
    const x = X + u, z = Z + v, y = ig(u, v) - 0.2; firs.push({ x, y, z, k });
    blocks.push({ ...solid, x, z, y: y + 2.4 * k, w: 0.8 * k, d: 0.8 * k, h: 2.4 * k + 1, low: true });
    for (const [t, w, h] of [[3.5, 3, 1.4], [4.7, 2.2, 1.2], [6, 1.2, 1.3]]) blocks.push({ ...solid, x, z, y: y + t * k, w: w * k, d: w * k, h: h * k }); // poschodia jedle
  }
  for (const [u, v, k] of [[-12, -17, 1], [8, -14, 0.8], [-18, 13, 1.25]]) { const x = X + u, z = Z + v, y = ig(u, v); snowmen.push({ x, y, z, k, a: Math.atan2(-u, -v) }); blocks.push({ ...solid, x, z, y: y + 1.35 * k, w: 1.9 * k, d: 1.9 * k, h: 1.35 * k + 1, low: true }, { ...solid, x, z, y: y + 3.1 * k, w: 1.2 * k, d: 1.2 * k, h: 1.8 * k, low: true }); }
  for (const [u, v, s] of [[-24, -14, 0.8], [18, -4, 0.7], [-2, 17, 0.8], [30, 3, 0.7], [-10, 33, 0.7]]) { const y = ig(u, v); iceRocks.push({ x: X + u, y, z: Z + v, s, a: u }); blocks.push({ ...solid, x: X + u, z: Z + v, y: y + 0.1 + s * 0.8, w: s * 1.75, d: s * 1.75, h: s * 0.8 + 1, low: true }); }
  for (const [u, v, up, w] of [[0, -20, 1.6, 4], [5, -23, 3.2, 3.6], [1, -28, 4.8, 3.6]]) b(X + u, ig(u, v) + up, Z + v, w, w, up + 3, { ice: true }); // ladove schody
  const L = blocks[blocks.length - 1]; stars.push({ x: X + 13, y: ig(13, 11) + 1.4, z: Z + 11, name: 'Snehový kopec', ice: true }, { x: L.x, y: L.y + 1.2, z: L.z, name: 'Ľadové schody', ice: true }, { x: X - 18, y: ig(-18, 13) + 5.3, z: Z + 13, name: 'Snehuliak', ice: true });
  // obrie ceruzky v mori (Paloma ich obleti)
  const pencils = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.4, r = 82 + rnd() * 25; pencils.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, L: 26 + rnd() * 18, rx: (rnd() - 0.5) * 0.4, ry: rnd(), rz: (rnd() - 0.5) * 0.4 }); }
  return { blocks, rocks, trees, firs, snowmen, iceRocks, pencils, stars, coins, enemies, start: { x: 0, z: 10, yaw: Math.PI } };
}
