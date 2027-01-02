/* « Où passe un euro ? » (page « Expliquer ») : pour huit décisions, ce qui reste d'un euro économisé ou prélevé, dans le modèle du site.
   Chaque décision est prise seule, en 2028, puis lue en 2030 (trois ans après son entrée en vigueur, année comprise) et en 2036 (neuf ans après).
   reste  l'amélioration réelle des comptes publics, hors intérêts de la dette, en centimes par euro gagné sur le papier
   deja   la part d'un salaire ou d'une pension publics qui revenait déjà en cotisations et en CSG
   pib    l'effet sur le PIB, en %            dette  l'effet sur la dette, en points de PIB
   Dans chaque liste : l'offre décide, le milieu du site, la demande décide.
   tresor : le même choc dans le modèle du site (au milieu) et dans Mésange, le modèle du ministère de l'Économie, après 1, 2, 5 et 10 ans : effet sur le PIB en %, et part de l'euro qui coûte vraiment à l'État, en centimes.
     Source : Direction générale du Trésor, « Comparaison des propriétés des modèles macroéconomiques français ThreeME et Mésange », document de travail 2026/1, juillet 2026, tableaux 2 et 3.
     Composition de la dépense, d'après ce document : 8 % d'investissement, 25 % de rémunérations, 9 % de prestations en nature, 12 % d'achats, 46 % de prestations en espèces. Le partage des rémunérations (moitié postes, moitié salaires) et des prestations en espèces (retraites 30, minima 6, famille 6, chômage 4) est une hypothèse du site.
   À relancer quand le modèle change : node outils/precalculer-euro.js */
'use strict';
const path = require('path'), fs = require('fs'), C = path.join(__dirname, '..', 'commun');
const E = require(path.join(C, 'moteur.js')), K = require(path.join(C, 'calcul.js'));
const seule = (lever, value) => ({ lever, value, start: 2028, ramp: 1 }), ANS = [2030, 2036];
const DECISIONS = { postes: seule('gjobs', -100), aides: seule('benlow', -10), pensions: seule('pens', -2), chantiers: seule('ipub', -10), age: seule('age', 1), impot: seule('ir', 10), societes: seule('is', 2), tva: seule('tva', 1) };
const somme = (o, T) => Object.values(o || {}).reduce((s, v) => s + (v && v.length ? v[T] || 0 : typeof v === 'object' ? somme(v, T) : 0), 0);
function calculer() {
  const out = {}, r2 = x => Math.round(x * 100) / 100 || 0;
  for (const id in DECISIONS) {
    const m = DECISIONS[id], essais = [0, .5, 1].map(l => { const c = K.contexte(l, 0); return { c, R: K.simuler([m], l, 0), I: E.buildImpulses(c.Q, c.B, { measures: [m] }, [], null, 'central') }; });
    out[id] = ANS.map(an => { const T = K.YEARS.indexOf(an), o = { reste: [], deja: 0, pib: [], dette: [] };
      essais.forEach(({ c, R, I }) => { const d = k => R[k][T] - c.ref[k][T], dep = -somme(I.spend, T), rec = somme(I.rev, T), direct = dep > 0 ? dep : rec;
        o.reste.push(Math.round((d('recMd') - d('depMd') + d('int')) / direct * 100)); o.deja = dep > 0 ? Math.round(Math.max(0, -rec) / direct * 100) : 0; o.pib.push(r2(d('y'))); o.dette.push(r2(d('debt'))); });
      return o; });
  }
  const P = 31, mix = [['ipub', .08], ['gjobs', .125 / .055], ['gpoint', .125 / 2.4], ['sante', .09], ['gfonct', .12], ['pens', .30 / 4.2], ['benlow', .06], ['benfam', .06], ['chom', .04]].map(([k, part]) => seule(k, part * P)); // 31 Md€ : 1 point de PIB
  const choc = measures => { const c = K.contexte(.5, 0), R = K.simuler(measures, .5, 0), I = E.buildImpulses(c.Q, c.B, { measures }, [], null, 'central'), o = { pib: [], coute: [] };
    [2028, 2029, 2032, 2037].forEach(an => { const T = K.YEARS.indexOf(an), d = k => R[k][T] - c.ref[k][T], dep = somme(I.spend, T), brut = dep > 0 ? dep : -somme(I.rev, T), points = brut / c.ref.gdpN[T] * 100; o.pib.push(r2(d('y') / points)); o.coute.push(Math.round((d('depMd') - d('int') - d('recMd')) / brut * 100)); });
    return o; };
  return { decisions: out, tresor: { depense: { site: choc(mix), mesange: { pib: [.76, 1.01, .88, .54], coute: [53, 34, 53, 68] } }, tva: { site: choc([seule('tva', -P / 8.2)]), mesange: { pib: [.30, .65, .81, .78], coute: [80, 37, 37, 44] } } } };
}
const TEXTE = () => '/* Fichier généré par outils/precalculer-euro.js : ne pas modifier à la main. */\nwindow.EURO = ' + JSON.stringify(calculer()) + ';\n';
module.exports = { TEXTE };
if (require.main === module) { fs.writeFileSync(path.join(C, 'euro.js'), TEXTE()); console.log('euro.js : ce qui reste d\'un euro, pour ' + Object.keys(DECISIONS).length + ' décisions.'); }
