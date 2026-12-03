/* Calibrage du curseur « multiplicateur de la dépense publique, la première année ».
   Un seul nombre t déplace ensemble les réglages qui font le multiplicateur :
   - t < 0 (multiplicateur bas, lecture « Haut Conseil ») : coefficients des deux lectures vers 0,3, éviction dans les deux lectures jusqu'à 0,8 ;
   - t > 0 (multiplicateur haut, lecture keynésienne) : coefficients des deux lectures vers 2,5 et au-delà, éviction de la lecture offre vers 0.
   On mesure, pour chaque t, l'effet sur le PIB la première année de 1 % du PIB de dépense de fonctionnement en plus (lecture centrale),
   et on écrit la table dans commun/multiplicateur.js. À relancer si le moteur change : node outils/calibrer-multiplicateur.js */
'use strict';
const path = require('path'), fs = require('fs');
const C = path.join(__dirname, '..', 'commun');
const E = require(path.join(C, 'moteur.js'));
const D0 = E.defaultParams();
function regle(t) {
  if (t <= 0) return { kappa: 1.3 + t * 1.0, kappaS: 0.8 + t * 0.5, evict: 0.35 - t * 0.45, evictD: -t * 0.8 };
  return { kappa: 1.3 + t * 1.2, kappaS: 0.8 + t * 1.7, evict: Math.max(0, 0.35 * (1 - t)), evictD: 0 };
}
function mesure(over, lever) {
  const P = Object.assign({}, D0, over), B = E.baseline(P), t = E.YEARS.indexOf(2028);
  const dose = 0.01 * B.Yn[t];
  const R = E.simulate(P, B, E.buildImpulses(P, B, { measures: [{ lever: lever || 'gfonct', value: dose, start: 2028, ramp: 1 }] }, [], null, 'central'), {});
  return R.y[t];
}
const pts = [];
for (let t = -1; t <= 1.6001; t += 0.05) { const r = regle(t); pts.push({ t: +t.toFixed(2), m: +mesure(r).toFixed(3), tr: +mesure(r, 'univ').toFixed(3) }); }
let mono = true; for (let i = 1; i < pts.length; i++) if (pts[i].m <= pts[i - 1].m) mono = false;
console.log('monotone :', mono, '| défaut :', mesure({}).toFixed(3));
pts.filter((p, i) => i % 4 === 0).forEach(p => console.log('t', p.t.toFixed(2), '→ dépense', p.m.toFixed(2), ' transfert', p.tr.toFixed(2)));
const js = `/* Généré par outils/calibrer-multiplicateur.js : ne pas modifier à la main.
   Curseur « multiplicateur de la dépense publique, la première année » (lecture centrale, réglages par défaut). */
(function () {
const TABLE = ${JSON.stringify(pts.map(p => [p.t, p.m]))};
function regle(t) {
  if (t <= 0) return { kappa: 1.3 + t * 1.0, kappaS: 0.8 + t * 0.5, evict: 0.35 - t * 0.45, evictD: -t * 0.8 };
  return { kappa: 1.3 + t * 1.2, kappaS: 0.8 + t * 1.7, evict: Math.max(0, 0.35 * (1 - t)), evictD: 0 };
}
// valeur cible du multiplicateur → réglages du moteur
function versReglages(m) {
  if (m <= TABLE[0][1]) return regle(TABLE[0][0]);
  for (let i = 1; i < TABLE.length; i++) if (m <= TABLE[i][1]) { const a = TABLE[i - 1], b = TABLE[i]; return regle(a[0] + (m - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
  return regle(TABLE[TABLE.length - 1][0]);
}
// multiplicateurs effectifs avec les réglages en cours (dépense de fonctionnement et transfert forfaitaire, +1 % du PIB, première année)
function mesurer(E, P) {
  const B = E.baseline(P), t = E.YEARS.indexOf(2028), dose = 0.01 * B.Yn[t];
  const un = lever => E.simulate(P, B, E.buildImpulses(P, B, { measures: [{ lever, value: dose, start: 2028, ramp: 1 }] }, [], null, 'central'), {}).y[t];
  // consommation : +1 % de revenu disponible pour chaque dixième, écart de consommation après un an et après cinq ans
  const I = E.newImp(), rdb = E.D.dec.rdb;
  for (let k = t; k < E.YEARS.length; k++) { let m0 = 0; for (let d = 0; d < 10; d++) { const m = 0.01 * rdb[d] * E.D.RDB * B.nom[k]; I.hh[d][k] += m; m0 += m; } I.hhA[k] += 0.7 * m0; I.hhR[k] += 0.3 * m0; }
  const niv = g => { let l = 1; return g.map(x => (l *= 1 + x / 100)); }, c1 = niv(E.simulate(P, B, I, {}).cG), c0 = niv(E.simulate(P, B, E.newImp(), {}).cG);
  const ec = j => (c1[t + j] / c0[t + j] - 1) * 100;
  return { depense: un('gfonct'), transfert: un('univ'), conso: [ec(0), ec(4)] };
}
const MIN = Math.ceil(TABLE[0][1] * 20) / 20, MAX = Math.floor(TABLE[TABLE.length - 1][1] * 20) / 20, DEFAUT = ${mesure({}).toFixed(3)};
window.MULTIPLICATEUR = { TABLE, versReglages, mesurer, MIN, MAX, DEFAUT };
})();
`;
fs.writeFileSync(path.join(C, 'multiplicateur.js'), js);
console.log('écrit commun/multiplicateur.js ; plage', pts[0].m.toFixed(2), 'à', pts[pts.length - 1].m.toFixed(2));
