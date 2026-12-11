/* Précalcul des résultats affichés par les pistes de design.
   Lance le moteur du site actuel (copie conforme dans commun/), pour la référence et chaque programme,
   et écrit commun/resultats.js. À relancer quand le modèle ou un programme change :
     node outils/precalculer.js
   Ce que contient le fichier :
   - séries 2026-2037 de la référence et de chaque programme (résultat central) ;
   - fourchette de chaque indicateur clé : minimum et maximum des cinq calculs du site
     (central, rendement pessimiste, rendement optimiste, lecture offre, lecture demande) ;
   - apport de chaque mesure : résultat du programme complet moins résultat sans cette mesure.
     Les apports ne s'additionnent pas exactement (les mesures interagissent) : l'écart est publié à part. */
'use strict';
const path = require('path'), fs = require('fs');
const C = path.join(__dirname, '..', 'commun');
const E = require(path.join(C, 'moteur.js'));
const PG = require(path.join(C, 'programmes.js'));

const P = E.defaultParams(), B = E.baseline(P);
const YEARS = E.YEARS, N = E.N;
const r2 = x => Math.round(x * 100) / 100;
const arr = a => Array.from(a, r2);

// Dixièmes regroupés, comme sur le site actuel : pondération par le revenu disponible de chaque dixième
const RDB = E.D.dec.rdb;
const GROUPES = { bas10: [0, 1], bas50: [0, 5], bas90: [0, 9], haut10: [9, 10] };
const grp = (R, t, g) => { let n = 0, w = 0; for (let d = g[0]; d < g[1]; d++) { n += RDB[d] * R.dec[d][t]; w += RDB[d]; } return n / w; };

const SERIES = ['y', 'gdpG', 'gdpN', 'u', 'empK', 'dE', 'def', 'debt', 'debtMd', 'infl', 'pa', 'paLvl', 'wsh', 'margin', 'bal', 'ca',
  'spread', 'oat', 'int', 'intPct', 'recMd', 'depMd', 'cG', 'ieG', 'xG', 'mG', 's80', 'rdbA', 'rdbR', 'dPriv', 'sfHh', 'sfFirm', 'sfRow', 'solde', 'po', 'depPct', 'cac'];
function pack(R) {
  const o = {}; SERIES.forEach(k => o[k] = arr(R[k]));
  o.dec = R.dec.map(arr);
  o.grp = {}; Object.keys(GROUPES).forEach(g => o.grp[g] = YEARS.map((_, t) => r2(grp(R, t, GROUPES[g]))));
  o.size = {}; E.SIZES.forEach(s => o.size[s.id] = { va: arr(R.size[s.id].va), emp: arr(R.size[s.id].emp), inv: arr(R.size[s.id].inv), margin: arr(R.size[s.id].margin) });
  o.sec = {}; E.SECTORS.forEach(s => o.sec[s.id] = { va: arr(R.sec[s.id].va), emp: arr(R.sec[s.id].emp) });
  o.trv = {}; E.TRANSV.forEach(s => o.trv[s.id] = { va: arr(R.trv[s.id].va), emp: arr(R.trv[s.id].emp) });
  o.sub = {}; ['etat', 'ct', 'secu'].forEach(k => o.sub[k] = { dep: arr(R.sub[k].dep), rec: arr(R.sub[k].rec), solde: arr(R.sub[k].solde) });
  o.recI = {}; Object.keys(R.recI).forEach(k => o.recI[k] = arr(R.recI[k]));
  o.depN = {}; Object.keys(R.depN).forEach(k => o.depN[k] = arr(R.depN[k]));
  o.alertes = R.alerts.map(a => a.map(x => ({ lvl: x.lvl, txt: x.txt })));
  return o;
}

// Variables résumées par une fourchette et par l'apport des mesures
const CLES = ['y', 'u', 'dE', 'def', 'debt', 'infl', 'wsh', 'margin', 'bal'];
const vals = (R, t) => {
  const o = {}; CLES.forEach(k => o[k] = R[k][t]);
  Object.keys(GROUPES).forEach(g => o[g] = grp(R, t, GROUPES[g]));
  for (let d = 0; d < 10; d++) o['d' + (d + 1)] = R.dec[d][t];
  return o;
};
const VK = Object.keys(vals(E.simulate(P, B, E.newImp(), {}), 0));
const ANNEES_APPORT = [2027, 2028, 2029, 2030, 2031, 2032, 2037];

const sim = (p, scen, Q) => { const PP = Q || P, BB = Q ? E.baseline(Q) : B; return E.simulate(PP, BB, E.buildImpulses(PP, BB, p, [], null, scen), {}); };

const ref = E.simulate(P, B, E.newImp(), {});
const out = { genere: new Date().toISOString().slice(0, 10), annees: YEARS, groupes: GROUPES, cles: VK, anneesApport: ANNEES_APPORT,
  menages: RDB.map(sh => Math.round(E.D.RDB * 1e9 * sh / 3.1e6)),
  secteurs: E.SECTORS.map(s => ({ id: s.id, nom: s.nom, va: s.va, emp: s.emp })),
  tailles: E.SIZES.map(s => ({ id: s.id, nom: s.nom, va: s.va, emp: s.emp })),
  reference: pack(ref), programmes: [] };

const progs = PG.exampleProgs().slice(2).filter(p => p.id !== 'avantgarde'); // LFI, RN, Philippe, Lisnard, Villepin, Glucksmann, Roussel, Arthaud (repère Avant-garde retiré le 3 décembre 2026)
const t0 = Date.now();
progs.forEach(p => {
  const runs = { central: sim(p, 'central'), pess: sim(p, 'pess'), opt: sim(p, 'opt'),
    offre: sim(p, 'central', Object.assign({}, P, { demLed: 0 })), dem: sim(p, 'central', Object.assign({}, P, { demLed: 1 })) };
  const R = runs.central;
  const bande = {};
  VK.forEach(k => bande[k] = YEARS.map((_, t) => { const v = Object.keys(runs).map(s => vals(runs[s], t)[k]); return [r2(Math.min.apply(null, v)), r2(Math.max.apply(null, v))]; }));
  // mesures, rubrique propagée
  let rub = '';
  const mesures = p.measures.map((m, i) => {
    if (m.sec) rub = m.sec;
    const sans = sim({ measures: p.measures.map((x, j) => j === i ? Object.assign({}, x, { off: true }) : x) }, 'central');
    const apport = {};
    ANNEES_APPORT.forEach(a => { const t = YEARS.indexOf(a), v1 = vals(R, t), v0 = vals(sans, t); apport[a] = VK.map(k => r2(v1[k] - v0[k])); });
    return { nom: m.nom || (m.lever && E.LEV[m.lever] ? E.LEV[m.lever].nom : 'Mesure'), rubrique: rub, src: m.src || 'e', debut: m.start, apport };
  });
  // écart entre l'effet total du programme (programme moins référence) et la somme des apports : les interactions.
  // Corrigé le 11 décembre 2026 : pour les variables en niveau (chômage, déficit, dette, inflation…), le total était le niveau, pas l'écart.
  const interactions = {};
  ANNEES_APPORT.forEach(a => { const t = YEARS.indexOf(a), v = vals(R, t), v0 = vals(ref, t); interactions[a] = VK.map((k, j) => r2(v[k] - v0[k] - mesures.reduce((s, m) => s + m.apport[a][j], 0))); });
  out.programmes.push({ id: p.id, nom: p.name, desc: p.desc, central: pack(R), bande, mesures, interactions });
});
const js = '/* Fichier généré par outils/precalculer.js le ' + out.genere + ' : ne pas modifier à la main. */\nwindow.RESULTATS = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(C, 'resultats.js'), js);
console.log('resultats.js :', (js.length / 1024).toFixed(0), 'Ko,', out.programmes.length, 'programmes,', ((Date.now() - t0) / 1000).toFixed(1), 's');
