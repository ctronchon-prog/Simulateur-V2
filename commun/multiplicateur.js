/* Généré par outils/calibrer-multiplicateur.js : ne pas modifier à la main.
   Curseur « multiplicateur de la dépense publique, la première année » (lecture centrale, réglages par défaut). */
(function () {
const TABLE = [[-1,0.362],[-0.95,0.392],[-0.9,0.422],[-0.85,0.452],[-0.8,0.483],[-0.75,0.515],[-0.7,0.547],[-0.65,0.58],[-0.6,0.613],[-0.55,0.647],[-0.5,0.682],[-0.45,0.717],[-0.4,0.753],[-0.35,0.79],[-0.3,0.827],[-0.25,0.865],[-0.2,0.904],[-0.15,0.944],[-0.1,0.984],[-0.05,1.025],[0,1.067],[0.05,1.098],[0.1,1.13],[0.15,1.162],[0.2,1.193],[0.25,1.225],[0.3,1.257],[0.35,1.289],[0.4,1.323],[0.45,1.357],[0.5,1.393],[0.55,1.429],[0.6,1.467],[0.65,1.506],[0.7,1.546],[0.75,1.587],[0.8,1.631],[0.85,1.676],[0.9,1.722],[0.95,1.771],[1,1.821],[1.05,1.86],[1.1,1.9],[1.15,1.943],[1.2,1.987],[1.25,2.034],[1.3,2.082],[1.35,2.133],[1.4,2.187],[1.45,2.244],[1.5,2.303],[1.55,2.366],[1.6,2.432]];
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
  return { depense: un('gfonct'), transfert: un('univ') };
}
const MIN = Math.ceil(TABLE[0][1] * 20) / 20, MAX = Math.floor(TABLE[TABLE.length - 1][1] * 20) / 20, DEFAUT = 1.067;
window.MULTIPLICATEUR = { TABLE, versReglages, mesurer, MIN, MAX, DEFAUT };
})();
