import { Sim, P, E, HP } from '../src/sim.js';
import { makeWorld, ground } from '../src/world.js';
const DT = 1 / 60; let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK  ' : 'ZLE ') + n, x); if (!c) bad++; };
const mk = (x, z, yaw = 0, y) => { const s = new Sim(makeWorld()); Object.assign(s.p, { x, z, yaw, y: y ?? ground(x, z) }); return s; };
const run = (s, t, f) => { let mxy = -99; for (let i = 0; i < t * 60; i++) { s.step(DT, f(i / 60, s) || {}); mxy = Math.max(mxy, s.p.y); } return mxy; };
{ const s = mk(0, 0); const y0 = s.p.y; ok('stoji na zemi', run(s, 1, () => ({})) - y0 < 0.05 && s.p.on); }
{ const s = mk(0, 0), y0 = s.p.y, h = run(s, 1, t => ({ jump: true, jumpP: t === 0 })) - y0; ok('obycajny skok', h > 1.9 && h < 2.6, h.toFixed(2) + ' m'); }
{ const s = mk(0, 8); let prev = false, n = []; const h = run(s, 3.2, () => { const j = s.p.on && !prev && s.t > 0.3; prev = j; return { mz: -1, jump: true, jumpP: j }; }); n = s.ev.filter(e => e.t === 'jump').map(e => e.n); ok('trojskok 0,1,2', n.join().startsWith('0,1,2'), n.join() + ' najvyssie ' + h.toFixed(1)); }
{ const s = mk(-8, 28, Math.PI / 2, 3); s.p.x = -9.3; run(s, 2, () => ({ mx: s.p.x < 3 ? 1 : 0, crouch: s.p.x > -7.6 && s.p.x < -5, jump: s.p.x > -6.4, jumpP: s.p.x > -6.5 && s.p.x < -6 && s.p.on })); ok('hviezda Dlhy skok', s.stars[3].got, `x=${s.p.x.toFixed(1)} y=${s.p.y.toFixed(1)}`); }
{ const s = mk(16.3, 22.3); let dir = 1; run(s, 6, t => { const j = (t === 0) || s.p.wallT > 0; if (s.p.wallT > 0) dir = s.p.wall.x; const up = s.p.y > 8.1; return (process.env.D && console.log("S",s.p.x.toFixed(1),s.p.y.toFixed(1),s.p.z.toFixed(1),s.p.wallT.toFixed(2))), { mx: up ? 0 : dir, mz: up ? 1 : 0, jump: true, jumpP: j && !up }; }); ok("hviezda Sachta (odrazanie od stien)", s.stars[2].got, `y=${s.p.y.toFixed(1)}`); }
{ const s = mk(0, 5); run(s, 8, () => { const dx = 22 - s.p.x, dz = -26 - s.p.z, l = Math.hypot(dx, dz) || 1; return { mx: dx / l, mz: dz / l }; }); ok('hviezda Vrchol kopca (chodza)', s.stars[0].got, `y=${s.p.y.toFixed(1)}`); }
{ const s = mk(-32, 20); run(s, 1.5, t => ({ crouch: true, jump: true, jumpP: Math.abs(t - 0.1) < 0.01 })); ok('hviezda Trojskok (aj salto dozadu)', s.stars[4].got); }
{ // veza: po plosinkach
  const s = mk(-9, -7); const R = [0, 1, 2, 3, 4, 5]; let i = 0, prev = false;
  run(s, 30, () => { const p = s.p, k = R.findIndex(n => s.blocks[n] === p.block); if (k >= 0) i = k + 1; else if (p.on) i = 0; const b = s.blocks[R[Math.min(i, 5)]]; const dx = b.x - p.x, dz = b.z - p.z, l = Math.hypot(dx, dz) || 1;
    const gap = Math.max(Math.abs(dx) - b.w / 2, Math.abs(dz) - b.d / 2); const c = p.block; const edge = !c || Math.max(Math.abs(p.x + dx / l * 0.5 - c.x) - c.w / 2, Math.abs(p.z + dz / l * 0.5 - c.z) - c.d / 2) > 0;
    const wait = b.move && c && Math.abs(dx) > 2; const j = p.on && gap > 0 && edge && gap < 5 && !wait && !prev; prev = j;
    if (process.env.D && Math.floor(s.t*60)%15==0) console.log(s.t.toFixed(2),i,p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1),p.on,!!p.block,'gap',gap.toFixed(2),edge,wait,j); return i > 5 ? { mx: dx / 3, mz: dz / 3 } : wait && edge ? {} : { mx: dx / l * Math.min(1, l), mz: dz / l * Math.min(1, l), jump: true, jumpP: j }; });
  ok('hviezda Veza (plosinky)', s.stars[1].got, `plosinka ${i} y=${s.p.y.toFixed(1)}`); }
{ const s = mk(40, 20); run(s, 6, () => ({ mx: 1 })); ok('pad do mora a navrat', s.ev.some(e => e.t === 'splash') && s.ev.some(e => e.t === 'respawn')); }
const cat = (dx, dz) => { const s = mk(0, 0); s.enemies.length = 1; const e = s.enemies[0]; Object.assign(e, { hx: dx, hz: dz }); s.home(e); return [s, e]; };
{ const [s, e] = cat(0, 8); run(s, 4, () => ({})); const h = s.ev.filter(e => e.t === 'hurt'); ok('Skraba dobehne a skrabne za pol srdiecka', s.ev.some(e => e.t === 'alert') && h.length > 0 && h[0].hp === HP - 1, `zivot ${s.p.hp}/${HP}`); }
{ const [s, e] = cat(0, 5); s.p.hp = 1; run(s, 8, () => ({})); ok('po strate vsetkych srdiecok novy zaciatok s plnym zivotom', s.ev.some(e => e.t === 'die') && s.ev.some(e => e.t === 'respawn') && s.p.hp > 0); }
{ const [s, e] = cat(0, 8); run(s, 3, () => ({ mz: -1 })); ok('pred Skrabou sa da ujst', s.p.hp === HP, `naskok ${Math.hypot(s.p.x - e.x, s.p.z - e.z).toFixed(1)} m`); }
{ const [s, e] = cat(0, 6); let prev = false; run(s, 25, () => { const p = s.p, dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1, j = p.on && !prev && d < 4.5; prev = j; if (e.st === 'dead' || e.gone) return {}; const k = p.on ? 1 : Math.min(1, d); return { mx: dx / d * k, mz: dz / d * k, jump: true, jumpP: j }; }); const n = s.ev.filter(e => e.t === 'stomp').length, k = s.ev.filter(e => e.t === 'kill').length; ok('presne 3 skoky na hlavu a Skraba je porazena', n === 2 && k === 1 && e.gone && s.hearts.length === 1, `zasahy ${n}+${k}, zivot ${s.p.hp}`); }
{ const s = mk(0, 0); s.p.hp = 5; s.hearts.push({ x: 0, y: s.p.y + 0.7, z: 0.5 }); run(s, 0.1, () => ({})); ok('srdiecko vrati cely zivot', s.p.hp === 7); }
{ const [s, e] = cat(-12, 14); s.p.x = -4; s.p.z = 14; let inside = false; run(s, 40, t => { if (s.wallAt(e)) inside = true; s.p.hp = HP; return { mx: Math.cos(t * 0.8), mz: Math.sin(t * 0.8) }; }); ok('Skraba neprejde cez stromy ani do mora', !inside && Math.hypot(e.x, e.z) < 51); }
{ let nan = false, s = mk(0, 10), a = 0; for (let i = 0; i < 60 * 600; i++) { if (i % 20 === 0) a = Math.random() * 7; s.step(DT, { mx: Math.cos(a), mz: Math.sin(a), jump: Math.random() < 0.7, jumpP: Math.random() < 0.08, crouch: Math.random() < 0.2, crouchP: Math.random() < 0.02 }); const p = s.p; if (!isFinite(p.x + p.y + p.z) || (!p.dead && p.y < ground(p.x, p.z) - 0.05)) nan = true; } ok('10 min nahodneho hrania bez prepadnutia', !nan); }
process.exitCode = bad ? 1 : 0;
