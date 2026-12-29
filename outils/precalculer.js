/* Précalcul des résultats affichés par le site (commun/resultats.js).
   À relancer quand le modèle ou un programme change :
     node outils/precalculer.js
   Ce que contient le fichier :
   - séries 2026-2037 de la référence et de chaque programme, les deux curseurs au milieu ;
   - fourchette complète de chaque indicateur clé : minimum et maximum de 135 calculs : les 45 réglages de la page « Comparer »
     (9 lectures de l'économie × 5 efficacités des mesures), chacun avec 0, 30 ou 60 % des hausses de salaires prises sur les marges. Jusqu'au 17 décembre 2026, elle ne comptait que cinq calculs,
     qui ne croisaient jamais les deux hypothèses ;
   - seulement ce que les pages lisent : ajouter une donnée ici alourdit la page de chaque visiteur ;
   - apport de chaque mesure : résultat du programme complet moins résultat sans cette mesure.
     Les apports ne s'additionnent pas exactement (les mesures interagissent) : l'écart est publié à part. */
'use strict';
const path = require('path'), fs = require('fs');
const C = path.join(__dirname, '..', 'commun');
const E = require(path.join(C, 'moteur.js')), K = require(path.join(C, 'calcul.js'));
const { LECTURES, EFFICACITES, MARGES } = require('./precalculer-curseurs.js');
const YEARS = E.YEARS, RDB = E.D.dec.rdb, { r2, vals, pack } = K;

const ref = K.contexte(0.5, 0).ref, VK = Object.keys(vals(ref, 0));
const out = { genere: new Date().toISOString().slice(0, 10), annees: YEARS, groupes: K.GROUPES, cles: VK, anneesApport: K.ANNEES_APPORT,
  menages: RDB.map(sh => Math.round(E.D.RDB * 1e9 * sh / 3.1e6)),
  secteurs: E.SECTORS.map(s => ({ id: s.id, nom: s.nom, va: s.va, emp: s.emp })),
  tailles: E.SIZES.map(s => ({ id: s.id, nom: s.nom, va: s.va, emp: s.emp })),
  reference: pack(ref), programmes: [] };

const t0 = Date.now(), progs = K.programmes(), bandes = {};
MARGES.forEach(m => EFFICACITES.forEach(e => LECTURES.forEach(l => progs.forEach(p => {
  const R = K.simuler(p.measures, l, e, m), b = bandes[p.id] = bandes[p.id] || {};
  YEARS.forEach((_, t) => { const v = vals(R, t); VK.forEach(k => { const x = (b[k] = b[k] || YEARS.map(() => [Infinity, -Infinity]))[t]; x[0] = Math.min(x[0], v[k]); x[1] = Math.max(x[1], v[k]); }); });
}))));
progs.forEach(p => {
  const bande = {}; VK.filter(k => /^(y|u|def|debt|d\d+)$/.test(k)).forEach(k => bande[k] = bandes[p.id][k].map(x => x.map(r2)));
  const it = K.apports(p, 0.5, 0); let x; do x = it.next(); while (!x.done);
  out.programmes.push({ id: p.id, flou: Math.round(p.measures.reduce((s, m) => s + (m.flou || 0), 0)), central: pack(K.simuler(p.measures, 0.5, 0)), bande, mesures: x.value.mesures, interactions: x.value.interactions });
});
const js = '/* Fichier généré par outils/precalculer.js le ' + out.genere + ' : ne pas modifier à la main. */\nwindow.RESULTATS = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(C, 'resultats.js'), js);
console.log('resultats.js :', (js.length / 1024).toFixed(0), 'Ko,', out.programmes.length, 'programmes,', ((Date.now() - t0) / 1000).toFixed(1), 's');
