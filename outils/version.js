/* Numéro de version des fichiers de commun/, écrit dans les adresses des pages : commun/site.js?v=1a2b3c4d.
   GitHub Pages laisse le navigateur garder un fichier 10 minutes : sans ce numéro, un visiteur déjà venu peut mélanger
   une nouvelle page et d'anciens scripts. Le numéro est calculé sur le contenu : il change dès qu'un fichier change.
     node outils/version.js              écrit le numéro dans les pages (à lancer avant chaque mise en ligne)
     node outils/version.js --verifier   contrôle seulement
   Les scripts chargés en cours de route reprennent le numéro de la page (REGLAGES.version, dans commun/reglages.js). */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RACINE = path.join(__dirname, '..'), C = path.join(RACINE, 'commun'), PAGES = ['index.html', 'comparer.html', 'pour-vous.html', 'expliquer.html', 'labo.html', 'ecole-hopital.html', 'mentions.html'];
function version() {
  const h = crypto.createHash('sha256');
  fs.readdirSync(C).filter(f => /\.(js|css)$/.test(f)).sort().forEach(f => h.update(f + '\n').update(fs.readFileSync(path.join(C, f), 'utf8').replace(/\r\n/g, '\n')));
  return h.digest('hex').slice(0, 8);
}
const numeroter = (html, v) => html.replace(/((?:src|href)="commun\/[^"?]+\.(?:js|css))(?:\?v=\w*)?"/g, '$1?v=' + v + '"');
const perimees = () => { const v = version(); return PAGES.filter(p => { const s = fs.readFileSync(path.join(RACINE, p), 'utf8'); return numeroter(s, v) !== s; }); };
module.exports = { PAGES, version, perimees };
if (require.main === module) {
  if (process.argv[2] === '--verifier') { const p = perimees(); console.log(p.length ? 'Version à refaire : ' + p.join(', ') + ' (node outils/version.js)' : 'Version à jour.'); process.exit(p.length ? 1 : 0); }
  const v = version(); PAGES.forEach(p => { const f = path.join(RACINE, p), s = fs.readFileSync(f, 'utf8'), n = numeroter(s, v); if (n !== s) fs.writeFileSync(f, n); });
  console.log('Version des fichiers communs :', v);
}
