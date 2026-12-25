// Zostavi hru a da jej nove cislo verzie, podla ktoreho si ju telefony samy aktualizuju.
import { build } from 'esbuild'; import { createHash } from 'crypto'; import fs from 'fs';
const o = { entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', loader: { '.glb': 'binary', '.mp3': 'binary' }, write: false };
const h = createHash('sha1').update((await build({ ...o, define: { VERZIA: '"0"' } })).outputFiles[0].contents);
const page = fs.readFileSync('index.html', 'utf8').replace(/hra\.js(\?v=\w+)?"/, 'hra.js"'); h.update(page).update(fs.readFileSync('src/sw.js')).update(fs.readFileSync('manifest.webmanifest'));
for (const f of fs.readdirSync('ikony').sort()) h.update(fs.readFileSync('ikony/' + f));
const v = h.digest('hex').slice(0, 10), r = await build({ ...o, define: { VERZIA: JSON.stringify(v) } });
fs.writeFileSync('hra.js', r.outputFiles[0].contents); fs.writeFileSync('index.html', page.replace('hra.js"', `hra.js?v=${v}"`));
fs.writeFileSync('sw.js', fs.readFileSync('src/sw.js', 'utf8').replace('__VERZIA__', v)); fs.writeFileSync('verzia.json', JSON.stringify({ v }));
console.log('verzia', v, (r.outputFiles[0].contents.length / 1e6).toFixed(1), 'MB');
