// Meno hraca a tabulka casov. Po kazdom leveli sa ulozi cas; tabulka ma styri pohlady: 1., 2. a 3. level a spolu.
// Vzdy sa uklada do tohto zariadenia; ked je v src/online.js vyplnena databaza, casy su spolocne pre vsetkych.
// Meno patri jednemu zariadeniu: databaza si k nemu pamata tajne cislo zariadenia a k casom dopise meno sama.
import { DB } from './online.js';
const K = 'ceruzkaTabulka2', get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sukromne okno */ } };
export const clean = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const name = v => { if (v !== undefined) set('ceruzkaMeno', clean(v)); return clean(get('ceruzkaMeno', '')); };
const mark = v => set('ceruzkaMenoStav', v); // ok = meno je nase, obsadene = ma ho iny, inak este neoverene (bez internetu)
export const mine = () => get('ceruzkaMenoStav', '') === 'ok' && !!name(), taken = () => get('ceruzkaMenoStav', '') === 'obsadene'; try { localStorage.removeItem('ceruzkaTabulka'); } catch { /* stare casy pred vynulovanim */ }
const device = () => { let d = get('ceruzkaZariadenie', ''); if (typeof d !== 'string' || d.length < 20) { d = [...crypto.getRandomValues(new Uint8Array(20))].map(x => x.toString(16).padStart(2, '0')).join(''); set('ceruzkaZariadenie', d); } return d; };
export const newId = () => globalThis.crypto?.randomUUID?.() || 'x' + Date.now() + Math.random().toString(36).slice(2);
export const fmt = (s, d = true) => { const t = Math.floor(s * 10 + 1e-6) / 10, m = Math.floor(t / 60), r = t - m * 60, h = Math.floor(m / 60), x = d ? r.toFixed(1).replace('.', ',') : String(Math.floor(r)); return (h ? h + ':' + String(m % 60).padStart(2, '0') : m) + ':' + (r < 10 ? '0' : '') + x; };
// zaznam: { id, n: meno, t: casy hotovych levelov (1 az 3), ok: kolko levelov uz je v databaze }
const sum = r => r.t[0] + r.t[1] + r.t[2], val = (r, v) => v ? r.t[v - 1] : sum(r), has = v => r => r.t.length >= (v || 3), best = (a, v) => a.filter(has(v)).sort((x, y) => val(x, v) - val(y, v));
const one = a => a.filter((r, i) => a.findIndex(x => x.n === r.n) === i); // kazdy hrac len raz, so svojim najlepsim casom
const good = r => r && typeof r.id === 'string' && Array.isArray(r.t) && r.t.length > 0 && r.t.length < 4 && r.t.every(x => Number.isFinite(x) && x >= 0);
const local = () => { const a = get(K, []); return Array.isArray(a) ? a.filter(good) : []; };
const api = (q, o = {}) => fetch(`${DB.url}/rest/v1/${q}`, { ...o, signal: AbortSignal.timeout(8000), headers: { apikey: DB.key, ...(DB.key.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + DB.key }), 'Content-Type': 'application/json', ...o.headers } });
const rpc = (f, o) => api('rpc/' + f, { method: 'POST', body: JSON.stringify(o) });
export async function claim(n = name()) { // 'ok' | 'taken' | 'offline'
  name(n); if (!DB) { mark('ok'); return 'ok'; }
  try { const q = await rpc('zaber_meno', { p_meno: clean(n), p_zar: device() }); if (!q.ok) throw 0; const m = await q.json(); if (!m) { mark('obsadene'); return 'taken'; } name(m); mark('ok'); try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch { /* nevadi */ } return 'ok'; } catch { mark(''); return 'offline'; }
}
let busy = null; const send = () => busy ||= (async () => { // co sa nepodarilo poslat (bez internetu), posle sa nabuduce
  if (!local().some(r => (r.ok || 0) < r.t.length) || !mine() && await claim() !== 'ok') return;
  for (const r of local()) for (let v = (r.ok || 0) + 1; v <= r.t.length; v++) { const row = { p_id: r.id, p_uroven: v, p_zar: device(), p_l1: r.t[0], p_l2: v > 1 ? r.t[1] : null, p_l3: v > 2 ? r.t[2] : null }; let q = await rpc('pridaj_cas', row); if (q.status === 403 && await claim() === 'ok') q = await rpc('pridaj_cas', row); /* 403 = databaza uz meno nepozna, prihlasime ho znova */ if (!q.ok && q.status !== 400 && q.status !== 409) return; /* 400 = databaza cas odmietla, znova ho neposielaj */ set(K, local().map(x => x.id === r.id ? { ...x, ok: v } : x)); }
})().catch(() => {}).finally(() => { busy = null; });
export function save(id, t) { // t = casy hotovych levelov
  const a = local(), old = a.find(r => r.id === id), r = { id, n: name() || 'Hráč', t: t.map(x => Math.round(x * 100) / 100), ok: old?.ok || 0 }, all = [...a.filter(r => r.id !== id), r];
  const keep = new Set([r, ...all.slice(-20), ...[0, 1, 2, 3].flatMap(v => best(all, v).slice(0, 15))]); set(K, all.filter(r => keep.has(r))); return r;
}
export async function list(v = 0) { // v = 0 spolu, 1 az 3 = level; vrati { v, rows, online }
  const mine = { v, rows: one(best(local(), v)).slice(0, 10), online: false }; if (!DB) return mine;
  try { await send(); const q = await rpc('najlepsie', { p_v: v }); if (!q.ok) throw 0; return { v, rows: (await q.json()).map(r => ({ id: r.id, n: clean(r.meno) || 'Hráč', t: [r.l1, r.l2, r.l3].filter(x => x !== null).map(Number) })).filter(good).filter(has(v)), online: true }; } catch { return { ...mine, fail: true }; }
}
export function draw(el, { v, rows, online, fail }, me) {
  const tr = (cells, tag = 'td', cls = '') => { const r = document.createElement('tr'); if (cls) r.className = cls; for (const c of cells) { const d = document.createElement(tag); d.textContent = c; r.append(d); } return r; };
  const line = (r, i) => tr([i, r.n, ...(v ? [] : r.t.map(x => fmt(x, false))), fmt(val(r, v))], 'td', me && r.n === me.n ? 'me' : '');
  const t = document.createElement('table'); t.append(tr(['', 'meno', ...(v ? ['čas'] : ['1. level', '2. level', '3. level', 'spolu'])], 'th')); rows.forEach((r, i) => t.append(line(r, i + 1 + '.'))); const extra = me && has(v)(me) && !rows.some(r => r.n === me.n); if (extra) t.append(line(me, '…'));
  const p = document.createElement('p'), some = rows.length || extra; p.textContent = !some ? 'Zatiaľ tu nie je žiadny čas. Buď prvý!' : online ? 'Najlepšie časy všetkých hráčov.' : fail ? 'Spoločná tabuľka sa nedá načítať, toto sú časy z tohto zariadenia.' : 'Najlepšie časy na tomto zariadení.'; el.replaceChildren(...(some ? [t, p] : [p]));
}
