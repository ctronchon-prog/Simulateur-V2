/* Précalcul des deux curseurs de la page « Comparer » (commun/curseurs.js).
   Pour chaque candidat, le moteur tourne sur une grille de combinaisons :
   - lecture de l'économie : 0 (l'offre décide) à 1 (la demande décide), réglage demLed du modèle ;
   - efficacité des mesures : −1 (scénario pessimiste du modèle) à +1 (scénario optimiste), 0 = comme annoncé.
     Entre les deux, les réglages du scénario sont dosés en proportion (voir commun/calcul.js).
   La page interpole entre les points de la grille. La fourchette complète d'un candidat est le minimum et le maximum de la grille.
   À relancer quand le modèle ou un programme change, avec outils/precalculer.js : node outils/precalculer-curseurs.js */
'use strict';
const path = require('path'), fs = require('fs');
const C = path.join(__dirname, '..', 'commun');
const K = require(path.join(C, 'calcul.js'));
const LECTURES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], EFFICACITES = [-1, -0.5, 0, 0.5, 1];
const ANNEES = K.YEARS.filter(a => a >= 2027);
// indicateur : décimales gardées, et décimales affichées par la page (-1 : en dizaines)
const CLES = { dE: [0, -1], bas10: [1, 1], bas50: [1, 1], haut10: [1, 1], y: [2, 1], def: [2, 1], debt: [1, 0], infl: [2, 1], wsh: [1, 1] };
module.exports = { LECTURES, EFFICACITES, ANNEES, CLES };
if (require.main === module) {
  const progs = K.programmes(), out = { lectures: LECTURES, efficacites: EFFICACITES, annees: ANNEES, p: {} };
  progs.forEach(p => { out.p[p.id] = {}; Object.keys(CLES).forEach(k => out.p[p.id][k] = []); });
  EFFICACITES.forEach(e => LECTURES.forEach(l => progs.forEach(p => {
    const R = K.simuler(p.measures, l, e), V = ANNEES.map(a => K.vals(R, K.YEARS.indexOf(a)));
    Object.keys(CLES).forEach(k => V.forEach(x => { const v = K.ranger(x[k], CLES[k][0], [CLES[k][1]]); if (!isFinite(v)) throw new Error(p.id + ' ' + k); out.p[p.id][k].push(v === 0 ? 0 : v); }));
  })));
  const js = '/* Fichier généré par outils/precalculer-curseurs.js : ne pas modifier à la main. */\nwindow.CURSEURS = ' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(path.join(C, 'curseurs.js'), js);
  console.log('curseurs.js :', (js.length / 1024).toFixed(0), 'Ko,', progs.length, 'programmes,', LECTURES.length * EFFICACITES.length, 'combinaisons');
}
