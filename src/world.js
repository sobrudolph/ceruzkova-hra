// Skusobne ihrisko: sivy "blockout". Skutocny svet pride podla kresby.
const S = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const RADIUS = 58, SEA = -5;
export function ground(x, z) { // vyska terenu; za okrajom ostrova pada do mora
  const r = Math.hypot(x, z);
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
  return { blocks, rocks, trees, stars, coins, enemies, start: { x: 0, z: 10, yaw: Math.PI } };
}
