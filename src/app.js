// Ikonka na ploche a automaticke aktualizacie (len ked hra bezi z internetu).
export function app({ $, state, sim }) {
  const web = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  // po aktualizacii vratime ziskane hviezdy a mince
  try { const s = JSON.parse(sessionStorage.getItem('ceruzkaStav')); sessionStorage.removeItem('ceruzkaStav'); if (s) sim.load(s); } catch { /* nevadi */ }
  if (!web) return;
  const swOK = 'serviceWorker' in navigator; if (swOK) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  let last = 0; const check = async () => {
    if (['play', 'end', 'score'].includes(state()) || Date.now() - last < 5000) return; last = Date.now();
    try {
      const { v } = await (await fetch('verzia.json?t=' + Date.now(), { cache: 'no-store' })).json(); if (!v || v === VERZIA || ['play', 'end', 'score'].includes(state()) || sessionStorage.getItem('ceruzkaSkusene') === v) return;
      sessionStorage.setItem('ceruzkaSkusene', v); sessionStorage.setItem('ceruzkaStav', JSON.stringify(sim.save())); location.reload();
    } catch { /* bez internetu hrame dalej */ }
  };
  check(); setInterval(check, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); $('pause').addEventListener('click', check);
  // ponuka na pridanie na plochu
  const on = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone, b = $('install'), t = $('ios'); if (on) return;
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) t.hidden = false;
  let ask; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; }); b.onclick = () => { ask?.prompt(); ask = null; b.hidden = true; }; addEventListener('appinstalled', () => { b.hidden = true; });
}
