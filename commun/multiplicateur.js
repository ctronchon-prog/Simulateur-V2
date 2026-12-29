/* Généré par outils/calibrer-multiplicateur.js : ne pas modifier à la main.
   Curseur « multiplicateur de la dépense publique, la première année » (lecture centrale, réglages par défaut). */
(function () {
const TABLE = [[-1,0.376],[-0.95,0.404],[-0.9,0.432],[-0.85,0.461],[-0.8,0.491],[-0.75,0.521],[-0.7,0.551],[-0.65,0.582],[-0.6,0.614],[-0.55,0.646],[-0.5,0.679],[-0.45,0.713],[-0.4,0.747],[-0.35,0.781],[-0.3,0.817],[-0.25,0.853],[-0.2,0.889],[-0.15,0.927],[-0.1,0.965],[-0.05,1.004],[0,1.043],[0.05,1.073],[0.1,1.103],[0.15,1.133],[0.2,1.162],[0.25,1.192],[0.3,1.222],[0.35,1.252],[0.4,1.283],[0.45,1.315],[0.5,1.347],[0.55,1.381],[0.6,1.415],[0.65,1.451],[0.7,1.487],[0.75,1.524],[0.8,1.563],[0.85,1.604],[0.9,1.646],[0.95,1.689],[1,1.733],[1.05,1.767],[1.1,1.803],[1.15,1.839],[1.2,1.877],[1.25,1.917],[1.3,1.959],[1.35,2.002],[1.4,2.048],[1.45,2.095],[1.5,2.145],[1.55,2.197],[1.6,2.252]];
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
const MIN = Math.ceil(TABLE[0][1] * 20) / 20, MAX = Math.floor(TABLE[TABLE.length - 1][1] * 20) / 20, DEFAUT = 1.043;
window.MULTIPLICATEUR = { TABLE, versReglages, mesurer, MIN, MAX, DEFAUT };
})();
