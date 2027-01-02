/* Ce qui transforme le moteur en résultats affichés. Partagé par les précalculs (outils/) et par les pages,
   qui recalculent en direct quand le visiteur garde ses réglages sur tout le site.
   Deux réglages : l = lecture de l'économie (0 l'offre décide, 1 la demande décide) ;
                   e = efficacité des mesures (−1 scénario pessimiste du modèle, 0 comme annoncé, +1 scénario optimiste).
   Une troisième hypothèse ne sert qu'aux fourchettes : m = part des hausses de salaires que les entreprises prennent sur leurs marges (0 à 0,6 ; 0,3 partout ailleurs). */
(function (root) {
'use strict';
const noeud = typeof module !== 'undefined' && module.exports;
const E = noeud ? require('./moteur.js') : root.ENGINE, PG = noeud ? require('./programmes.js') : root.PROGRAMMES;
const YEARS = E.YEARS, RDB = E.D.dec.rdb;
// Arrondi de rangement, à d décimales, qui ne décale jamais le chiffre affiché ensuite avec moins de décimales (aff ; -1 : en dizaines).
// Arrondir deux fois peut changer le dernier chiffre : 1,549 rangé 1,55 s'afficherait 1,6. Dans ce cas, on garde une décimale de plus.
const affiche = (x, n) => n < 0 ? Math.round(Math.abs(x) / 10) : +Math.abs(x).toFixed(n);
const ranger = (x, d, aff) => { for (; d < 10; d++) { const p = Math.pow(10, d), v = Math.round(x * p) / p; if (aff.every(n => affiche(v, n) === affiche(x, n))) return v; } return x; };
const arrondi = x => Math.round(x * 100) / 100; // apport des mesures : les plus petits s'affichent avec leurs deux décimales
const r2 = x => ranger(x, 2, [1, 0, -1]), arr = a => Array.from(a, r2);

// Dixièmes regroupés, comme sur le site actuel : pondération par le revenu disponible de chaque dixième
const GROUPES = { bas10: [0, 1], bas50: [0, 5], haut10: [9, 10] };
const grp = (R, t, g) => { let n = 0, w = 0; for (let d = g[0]; d < g[1]; d++) { n += RDB[d] * R.dec[d][t]; w += RDB[d]; } return n / w; };
// seulement ce que les pages lisent : ces résultats sont téléchargés par chaque visiteur
const SERIES = ['y', 'u', 'dE', 'def', 'debt', 'infl', 'wsh', 'margin'];
const CROIT = (() => { const y = E.baseline(E.defaultParams()).Yn, n = y.length; return y[n - 1] / y[n - 2] - 1; })(); // croissance de long terme de la France sans changement, prix compris
function pack(R) {
  const o = {}; SERIES.forEach(k => o[k] = arr(R[k]));
  o.dec = R.dec.map(arr);
  o.grp = {}; Object.keys(GROUPES).forEach(g => o.grp[g] = YEARS.map((_, t) => r2(grp(R, t, GROUPES[g]))));
  o.size = {}; E.SIZES.forEach(s => o.size[s.id] = { va: arr(R.size[s.id].va), margin: arr(R.size[s.id].margin) });
  o.sec = {}; E.SECTORS.forEach(s => o.sec[s.id] = { va: arr(R.sec[s.id].va), emp: arr(R.sec[s.id].emp) });
  o.sub = {}; ['etat', 'ct', 'secu'].forEach(k => o.sub[k] = { solde: arr(R.sub[k].solde) });
  // en fin de mandat : ce qu'il manque par an pour que la dette cesse de monter (Md€ : déficit au-delà de celui qui stabilise la dette, avec la même croissance de long terme pour tous, sinon une poussée des prix d'une seule année le fausse), prêts publics et entreprises achetées (points de PIB)
  const t = YEARS.indexOf(2032); o.fin = { manque: Math.round((R.def[t] - R.debt[t - 1] * CROIT / (1 + CROIT)) / 100 * R.gdpN[t]), prets: r2(R.prets[t]), nat: r2(R.nat[t]) };
  return o;
}

// Variables résumées par une fourchette et par l'apport des mesures
const CLES = ['y', 'u', 'dE', 'def', 'debt', 'infl', 'wsh'];
const vals = (R, t) => {
  const o = {}; CLES.forEach(k => o[k] = R[k][t]);
  Object.keys(GROUPES).forEach(g => o[g] = grp(R, t, GROUPES[g]));
  for (let d = 0; d < 10; d++) o['d' + (d + 1)] = R.dec[d][t];
  return o;
};
const ANNEES_APPORT = [2030, 2032, 2037];

/* ---------- Les deux réglages ---------- */
// efficacité : les réglages du scénario pessimiste ou optimiste, dosés par e
const scenario = e => e < 0 ? 'pess' : e > 0 ? 'opt' : 'central';
function doserReglages(P, e) {
  const Q = Object.assign({}, P); if (!e) return Q;
  const s = scenario(e), a = Math.abs(e);
  ['Yield', 'Cost', 'Supply', 'Mkt'].forEach(k => { Q[s + k] = 1 + (P[s + k] - 1) * a; });
  return Q;
}
// les mesures contre la fraude ont leur propre efficacité [basse, centrale, haute], dosée de la même façon
const doserMesures = (mesures, e) => { const a = Math.abs(e); return mesures.map(m => !m.custom ? m : Object.assign({}, m, { eff: (f => [f[1] + (f[0] - f[1]) * a, f[1], f[1] + (f[2] - f[1]) * a])(m.eff || [50, 100, 100]) })); };

const MARGE = E.defaultParams().margePrix;
let memo = null; // réglages en cours et leur France sans changement
function contexte(l, e, m) {
  if (m === undefined) m = MARGE;
  if (memo && memo.l === l && memo.e === e && memo.m === m) return memo;
  const Q = doserReglages(Object.assign(E.defaultParams(), { demLed: l, margePrix: m }), e), B = E.baseline(Q);
  return memo = { l, e, m, Q, B, ref: E.simulate(Q, B, E.newImp(), {}) };
}
function simuler(mesures, l, e, m) {
  const c = contexte(l, e, m);
  return E.simulate(c.Q, c.B, E.buildImpulses(c.Q, c.B, { measures: doserMesures(mesures, e) }, [], null, scenario(e)), {});
}

/* ---------- Pourquoi ce résultat : l'apport de chaque mesure ----------
   Résultat du programme complet moins résultat sans la mesure. Étape par étape, pour ne pas figer la page. */
function* apports(p, l, e) {
  const R = simuler(p.measures, l, e), ref = contexte(l, e).ref;
  const T = ANNEES_APPORT.map(a => YEARS.indexOf(a)), V1 = T.map(t => vals(R, t)), VK = Object.keys(V1[0]), mesures = [];
  let rub = '';
  for (let i = 0; i < p.measures.length; i++) {
    const m = p.measures[i]; if (m.sec) rub = m.sec; // rubrique propagée
    const sans = simuler(p.measures.map((x, j) => j === i ? Object.assign({}, x, { off: true }) : x), l, e), apport = {};
    ANNEES_APPORT.forEach((a, n) => { const v0 = vals(sans, T[n]); apport[a] = VK.map(k => arrondi(V1[n][k] - v0[k])); });
    mesures.push({ nom: m.nom || (m.lever && E.LEV[m.lever] ? E.LEV[m.lever].nom : 'Mesure'), rubrique: rub, src: m.src || 'e', debut: m.start, apport });
    yield;
  }
  // écart entre l'effet total du programme (programme moins référence) et la somme des apports : les interactions.
  // Corrigé le 11 décembre 2026 : pour les variables en niveau (chômage, déficit, dette, inflation…), le total était le niveau, pas l'écart.
  const interactions = {};
  ANNEES_APPORT.forEach((a, n) => { const v0 = vals(ref, T[n]); interactions[a] = VK.map((k, j) => arrondi(V1[n][k] - v0[k] - mesures.reduce((s, m) => s + m.apport[a][j], 0))); });
  return { mesures, interactions };
}

// Arthaud, Attal, Glucksmann, Le Pen, Lisnard, Mélenchon, Philippe, Roussel, Villepin, Zemmour (repère Avant-garde retiré le 3 décembre 2026)
const programmes = () => PG.exampleProgs().slice(2).filter(p => p.id !== 'avantgarde');
const API = { GROUPES, YEARS, ANNEES_APPORT, ranger, r2, pack, vals, scenario, doserReglages, doserMesures, contexte, simuler, apports, programmes };
if (noeud) module.exports = API; else if (E && PG) root.CALCUL = API; // s'il manque un fichier du modèle, pas de CALCUL : les pages le disent
})(typeof globalThis !== 'undefined' ? globalThis : this);
