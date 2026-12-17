/* Précalcul des deux curseurs de la page « Comparer » (commun/curseurs.js).
   Pour chaque candidat, le moteur tourne sur une grille de combinaisons :
   - lecture de l'économie : 0 (l'offre décide) à 1 (la demande décide), réglage demLed du modèle ;
   - efficacité des mesures : −1 (scénario pessimiste du modèle) à +1 (scénario optimiste), 0 = comme annoncé.
     Entre les deux, les réglages du scénario (rendement, surcoût, effets d'offre, marchés, efficacité des mesures
     contre la fraude) sont dosés en proportion.
   La page interpole entre les points de la grille. La fourchette complète d'un candidat est le minimum et le maximum de la grille.
   À relancer après outils/precalculer.js, quand le modèle ou un programme change : node outils/precalculer-curseurs.js */
'use strict';
const path = require('path'), fs = require('fs');
const C = path.join(__dirname, '..', 'commun');
const E = require(path.join(C, 'moteur.js')), PG = require(path.join(C, 'programmes.js'));
const P = E.defaultParams(), RDB = E.D.dec.rdb;
const LECTURES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], EFFICACITES = [-1, -0.5, 0, 0.5, 1];
const ANNEES = E.YEARS.filter(a => a >= 2027);
const GROUPES = { bas10: [0, 1], bas50: [0, 5], haut10: [9, 10] };
// indicateur : décimales gardées
const CLES = { dE: 0, bas10: 1, bas50: 1, haut10: 1, y: 2, def: 2, debt: 1, infl: 2, wsh: 1 };
const lire = (R, k, t) => {
  if (!GROUPES[k]) return R[k][t];
  let n = 0, w = 0; for (let d = GROUPES[k][0]; d < GROUPES[k][1]; d++) { n += RDB[d] * R.dec[d][t]; w += RDB[d]; } return n / w;
};
// réglages du scénario dosés par e ; e = 0 : scénario central
function simuler(prog, l, e) {
  const Q = Object.assign({}, P, { demLed: l }), a = Math.abs(e), s = e < 0 ? 'pess' : 'opt';
  ['Yield', 'Cost', 'Supply', 'Mkt'].forEach(k => { Q[s + k] = 1 + (P[s + k] - 1) * a; });
  const mesures = prog.measures.map(m => !m.custom ? m : Object.assign({}, m, { eff: (f => [f[1] + (f[0] - f[1]) * a, f[1], f[1] + (f[2] - f[1]) * a])(m.eff || [50, 100, 100]) }));
  const B = E.baseline(Q);
  return E.simulate(Q, B, E.buildImpulses(Q, B, { measures: mesures }, [], null, e === 0 ? 'central' : s), {});
}
module.exports = { simuler, lire, CLES, LECTURES, EFFICACITES, ANNEES, E, PG };
if (require.main === module) {
  const progs = PG.exampleProgs().slice(2).filter(p => p.id !== 'avantgarde'), out = { lectures: LECTURES, efficacites: EFFICACITES, annees: ANNEES, p: {} };
  progs.forEach(p => {
    const o = out.p[p.id] = {}; Object.keys(CLES).forEach(k => o[k] = []);
    EFFICACITES.forEach(e => LECTURES.forEach(l => { const R = simuler(p, l, e);
      Object.keys(CLES).forEach(k => ANNEES.forEach(a => { const v = +lire(R, k, E.YEARS.indexOf(a)).toFixed(CLES[k]); if (!isFinite(v)) throw new Error(p.id + ' ' + k + ' ' + a); o[k].push(v === 0 ? 0 : v); })); }));
  });
  const js = '/* Fichier généré par outils/precalculer-curseurs.js : ne pas modifier à la main. */\nwindow.CURSEURS = ' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(path.join(C, 'curseurs.js'), js);
  console.log('curseurs.js :', (js.length / 1024).toFixed(0), 'Ko,', progs.length, 'programmes,', LECTURES.length * EFFICACITES.length, 'combinaisons');
}
