/* Ce que partagent les tests qui ouvrent le site : un petit serveur local et un navigateur sans fenêtre (Playwright). */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const CANDIDATS = { arthaud: 'Arthaud', attal: 'Attal', glucksmann: 'Glucksmann', 'le-pen': 'Le Pen', lisnard: 'Lisnard', melenchon: 'Mélenchon', philippe: 'Philippe', roussel: 'Roussel', villepin: 'Villepin', zemmour: 'Zemmour' };
const ORDINATEUR = { width: 1280, height: 800 }, TELEPHONE = { width: 390, height: 844 };

function serveur() {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
      const f = path.join(RACINE, u);
      if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }).listen(0, '127.0.0.1', () => ok(s));
  });
}

async function ouvrirSite() {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { throw new Error('Ces tests ont besoin de Playwright (déjà présent dans Claude Code en ligne). Ailleurs : npm install --no-save playwright, puis npx playwright install chromium.'); }
  const s = await serveur(), nav = await chromium.launch(), base = 'http://127.0.0.1:' + s.address().port + '/';
  /* Ouvre une page dans un contexte neuf. o.taille ; o.reglages : { l, e } gardés ; o.avant(page) : à faire avant le chargement ; o.sansRegle : sans la règle de sécurité (pour axe) ; o.mouvement : avec les animations.
     page.erreurs : tout ce que la page a signalé comme erreur.
     page.toucher(sélecteur) : amène l'élément au milieu de l'écran, attend que l'en-tête ait fini de se montrer ou de se cacher, puis clique. Sans cela, il peut recouvrir le bouton en plein clic. */
  async function page(adresse, o = {}) {
    const cx = await nav.newContext({ viewport: o.taille || ORDINATEUR, reducedMotion: o.mouvement ? 'no-preference' : 'reduce', bypassCSP: !!o.sansRegle }), p = await cx.newPage();
    p.erreurs = []; p.on('pageerror', e => p.erreurs.push(e.message)); p.on('console', m => { if (m.type() === 'error') p.erreurs.push(m.text()); });
    if (o.reglages) await p.addInitScript(r => { if (!sessionStorage.getItem('crash-test-reglages')) sessionStorage.setItem('crash-test-reglages', JSON.stringify(r)); }, o.reglages);
    if (o.avant) await o.avant(p);
    await p.goto(base + adresse); await calme(p); p.fermer = () => cx.close();
    p.toucher = async sel => { const l = p.locator(sel).first(); await l.evaluate(e => new Promise(ok => { e.scrollIntoView({ block: 'center' }); requestAnimationFrame(() => requestAnimationFrame(ok)); })); await l.click(); };
    return p;
  }
  return { base, page, fermer: async () => { await nav.close(); await new Promise(ok => { s.close(ok); s.closeAllConnections(); }); } };
}
// attend la fin des calculs en direct
const calme = async p => { await p.waitForFunction(() => !/calcul en cours/i.test(document.body.innerText), null, { timeout: 60000 }); await p.waitForTimeout(250); };
const texte = (p, sel) => p.locator(sel).first().innerText().then(t => t.replace(/\s+/g, ' ').trim());
// exécute f sur chaque élément, n à la fois
async function enParallele(liste, f, n = 4) { const file = liste.slice(); await Promise.all(Array.from({ length: n }, async () => { while (file.length) await f(file.shift()); })); }

module.exports = { RACINE, CANDIDATS, ORDINATEUR, TELEPHONE, ouvrirSite, calme, texte, enParallele };
