/* Mesure la vitesse des pages sur un téléphone moyen simulé (processeur ralenti 4 fois, 1,6 Mbit/s, 150 ms par aller-retour, fichiers compressés).
   node outils/mesurer-vitesse.js [dossier du site] [nombre d'essais]     Sans rien d'autre en marche : la mesure y est sensible.
   Pour comparer deux versions, lancer les deux dans la même séance. Demande Playwright, comme les tests. */
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const { chromium, devices } = require('playwright');
const RACINE = path.resolve(process.argv[2] || path.join(__dirname, '..')), ESSAIS = +process.argv[3] || 3;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp' };
if (!fs.existsSync(path.join(RACINE, 'index.html'))) { console.error('Pas de index.html dans ' + RACINE); process.exit(2); }
const milieu = a => a.slice().sort((x, y) => x - y)[a.length >> 1];

const serveur = http.createServer((q, r) => {
  const f = path.join(RACINE, decodeURIComponent(q.url.split('?')[0])), ext = path.extname(f);
  if (!f.startsWith(RACINE + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const brut = fs.readFileSync(f), compresse = ext !== '.woff2', corps = compresse ? zlib.gzipSync(brut) : brut;
  r.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'content-length': corps.length, ...(compresse ? { 'content-encoding': 'gzip' } : {}) }); r.end(corps);
});

async function essai(navigateur, adresse) {
  const cx = await navigateur.newContext({ ...devices['Pixel 5'] }), p = await cx.newPage(), c = await cx.newCDPSession(p);
  await c.send('Network.enable');
  await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let octets = 0; c.on('Network.loadingFinished', e => { octets += e.encodedDataLength; });
  await p.addInitScript(() => { window.__fige = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { window.__fige += Math.max(0, e.duration - 50); })).observe({ type: 'longtask', buffered: true }); });
  const reponse = await p.goto(adresse, { waitUntil: 'load' }); if (!reponse.ok()) throw new Error(adresse + ' : ' + reponse.status());
  await p.waitForTimeout(700);
  const m = await p.evaluate(() => {
    const curseur = document.querySelector('#cv input[type=range]'), temps = [0];
    const r = { charge: performance.getEntriesByType('navigation')[0].loadEventEnd, fige: window.__fige };
    if (curseur) for (const v of [.2, .4, .6, .8, .5]) { curseur.value = +curseur.min + (curseur.max - curseur.min) * v; const t = performance.now(); curseur.dispatchEvent(new Event('input', { bubbles: true })); document.body.offsetHeight; temps.push(performance.now() - t); }
    return { ...r, curseurs: Math.max(...temps) };
  });
  if (/comparer/.test(adresse) && !m.curseurs) throw new Error('Curseurs introuvables sur ' + adresse);
  await cx.close(); return { ...m, ko: octets / 1024 };
}

(async () => {
  await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + serveur.address().port + '/', navigateur = await chromium.launch();
  for (const page of ['index.html', 'index.html#melenchon', 'pour-vous.html', 'comparer.html', 'expliquer.html', 'labo.html']) {
    const essais = []; for (let i = 0; i < ESSAIS; i++) essais.push(await essai(navigateur, base + page));
    const v = k => Math.round(milieu(essais.map(e => e[k])));
    console.log(`${page} : chargée en ${v('charge')} ms, ${v('ko')} Ko, figée ${v('fige')} ms` + (page === 'comparer.html' ? `, curseurs ${v('curseurs')} ms` : ''));
  }
  await navigateur.close(); serveur.close();
})();
