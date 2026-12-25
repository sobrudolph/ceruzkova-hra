// Ikonka na ploche a automaticke aktualizacie (len ked hra bezi z internetu).
export function app({ $, state, sim }) {
  const web = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  // po aktualizacii vratime ziskane hviezdy a mince
  try { const s = JSON.parse(sessionStorage.getItem('ceruzkaStav')); sessionStorage.removeItem('ceruzkaStav'); if (s) for (const [k, n] of [['stars', 'nStars'], ['coins', 'nCoins']]) if (s[k].length <= sim[k].length) s[k].forEach((g, i) => { if (g) { sim[k][i].got = true; sim[n]++; } }); s?.cats?.forEach((g, i) => { if (g && sim.enemies[i]) sim.enemies[i].gone = true; }); if (s?.isle) sim.arrive(1); sim.ev.length = 0; } catch { /* nevadi */ }
  if (!web) return;
  const swOK = 'serviceWorker' in navigator; if (swOK) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  let last = 0; const check = async () => {
    if (state() === 'play' || Date.now() - last < 5000) return; last = Date.now();
    try {
      const { v } = await (await fetch('verzia.json?t=' + Date.now(), { cache: 'no-store' })).json(); if (!v || v === VERZIA || state() === 'play' || sessionStorage.getItem('ceruzkaSkusene') === v) return;
      sessionStorage.setItem('ceruzkaSkusene', v); sessionStorage.setItem('ceruzkaStav', JSON.stringify({ stars: sim.stars.map(s => !!s.got), coins: sim.coins.map(s => !!s.got), cats: sim.enemies.map(e => !!e.gone), isle: sim.p.mode === 'ride' || sim.isle(sim.p.x, sim.p.z) === 1 ? 1 : 0 })); location.reload();
    } catch { /* bez internetu hrame dalej */ }
  };
  check(); setInterval(check, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); $('pause').addEventListener('click', check);
  // ponuka na pridanie na plochu
  const on = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone, b = $('install'), t = $('ios'); if (on) return;
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) t.hidden = false;
  let ask; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; }); b.onclick = () => { ask?.prompt(); ask = null; b.hidden = true; }; addEventListener('appinstalled', () => { b.hidden = true; });
}
