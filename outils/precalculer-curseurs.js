/* Précalcul des deux curseurs de la page « Comparer » (commun/curseurs.js).
   Pour chaque candidat, le moteur tourne sur une grille de combinaisons :
   - lecture de l'économie : 0 (l'offre décide) à 1 (la demande décide), réglage demLed du modèle ;
   - efficacité des mesures : −1 (scénario pessimiste du modèle) à +1 (scénario optimiste), 0 = comme annoncé.
     Entre les deux, les réglages du scénario sont dosés en proportion (voir commun/calcul.js).
   La page interpole entre les points de la grille.
   La fourchette complète (b) va du minimum au maximum de 135 calculs : la grille, refaite avec trois réponses à « qui paie les hausses de salaires ? »
   (part prise sur les marges des entreprises : 0, 30 ou 60 %). x : en 2032, les réglages qui donnent le minimum et le maximum.
   À relancer quand le modèle ou un programme change, avec outils/precalculer.js : node outils/precalculer-curseurs.js */
'use strict';
const path = require('path'), fs = require('fs');
const C = path.join(__dirname, '..', 'commun');
const K = require(path.join(C, 'calcul.js'));
const LECTURES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], EFFICACITES = [-1, -0.5, 0, 0.5, 1], MARGES = [0, 0.3, 0.6];
const ANNEES = K.YEARS.filter(a => a >= 2027);
// indicateur : décimales gardées, et décimales affichées par la page (-1 : en dizaines)
const CLES = { dE: [0, -1], bas10: [1, 1], bas50: [1, 1], haut10: [1, 1], y: [2, 1], def: [2, 1], debt: [1, 0], infl: [2, 1], wsh: [1, 1] };
module.exports = { LECTURES, EFFICACITES, MARGES, ANNEES, CLES };
if (require.main === module) {
  const progs = K.programmes(), out = { lectures: LECTURES, efficacites: EFFICACITES, marges: MARGES, annees: ANNEES, p: {}, b: {}, x: {} };
  const T32 = ANNEES.indexOf(2032), NC = LECTURES.length * EFFICACITES.length;
  progs.forEach(p => { out.p[p.id] = {}; out.b[p.id] = {}; out.x[p.id] = {}; Object.keys(CLES).forEach(k => { out.p[p.id][k] = []; out.b[p.id][k] = ANNEES.map(() => [Infinity, -Infinity]); out.x[p.id][k] = [0, 0]; }); });
  MARGES.forEach((m, a) => EFFICACITES.forEach((e, j) => LECTURES.forEach((l, i) => progs.forEach(p => {
    const R = K.simuler(p.measures, l, e, m), c = a * NC + j * LECTURES.length + i, V = ANNEES.map(a => K.vals(R, K.YEARS.indexOf(a)));
    Object.keys(CLES).forEach(k => V.map(x => { const v = K.ranger(x[k], CLES[k][0], [CLES[k][1]]); if (!isFinite(v)) throw new Error(p.id + ' ' + k); return v === 0 ? 0 : v; }).forEach((v, t) => {
      if (m === 0.3) out.p[p.id][k].push(v);
      const b = out.b[p.id][k][t]; if (v < b[0]) { b[0] = v; if (t === T32) out.x[p.id][k][0] = c; } if (v > b[1]) { b[1] = v; if (t === T32) out.x[p.id][k][1] = c; } }));
  }))));
  const js = '/* Fichier généré par outils/precalculer-curseurs.js : ne pas modifier à la main. */\nwindow.CURSEURS = ' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(path.join(C, 'curseurs.js'), js);
  console.log('curseurs.js :', (js.length / 1024).toFixed(0), 'Ko,', progs.length, 'programmes,', NC * MARGES.length, 'combinaisons');
}
