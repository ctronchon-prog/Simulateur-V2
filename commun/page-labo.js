/* Script de la page labo.html (« Le labo ») : trois essais sur le vrai modèle.
     #crise     provoquer une crise, sur le programme d'un candidat, sur le sien, ou sur la France sans changement
     #changer   retirer, réduire ou doubler les mesures d'un candidat, en ajouter
     #creer     composer son programme, et relever un des trois défis
   L'essai lui-même (crises, montants, programme composé) est gardé par commun/essai.js, que la machine d'« Expliquer » lit aussi. */
(function () {
'use strict';
if (!window.ESSAI) { document.querySelector('#la-corps').hidden = true; return; } // modèle non chargé : la frise le dit et propose de réessayer
const F = FR, E = ENGINE, X = ESSAI.etat, PROG = ESSAI.PROG, A = F.A, T = A.indexOf(2032), FIN = A.indexOf(2037), $ = s => document.querySelector(s);
const S = { porte: 'crise', an: 2032, k: 'y', autres: false, ouvert: null, toutes: false, theme: 0, chez: F.CANDIDATS[0].id, defi: 'debt', dernier: null, annuler: null, form: { lever: E.LEVERS[0].id, value: null, start: 2028, ramp: 1 } };
if (X.neuf) { X.cr = { appro: { level: 2, year: 2029 } }; ESSAI.sauver(); } // première visite : une crise déjà lancée, pour montrer ce que fait la page

/* ---------- Icônes au trait (24 × 24) ---------- */
const TRAITS = {
  crise: '<path d="M13 2.5 5.5 13.5H11L10 21.5 18.5 10H13z"/>', changer: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.4"/><circle cx="8.5" cy="17" r="2.4"/>', creer: '<path d="M14.5 4.5 19.5 9.5 9 20H4v-5z"/><path d="m12 7 5 5"/>',
  appro: '<path d="M3 15h18l-2.4 5H5.4z"/><path d="M6 15v-4h4v4M10 15V7h4v8M14 15v-4h4v4"/>',
  pandemie: '<circle cx="12" cy="12" r="4.6"/><path d="M12 7.4V3.5M12 20.5v-3.9M7.4 12H3.5M20.5 12h-3.9M8.7 8.7 6 6M18 18l-2.7-2.7M15.3 8.7 18 6M6 18l2.7-2.7"/>',
  dette: '<path d="M4 18.5 9.5 12l3.5 3L20 6.5"/><path d="M15 6h5v5"/>', panique: '<path d="M4 5.5 9.5 11l3.5-3L20 17"/><path d="M15 17.5h5v-5"/>',
  ia: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/><path d="M10 3.5v3M14 3.5v3M10 17.5v3M14 17.5v3M3.5 10h3M3.5 14h3M17.5 10h3M17.5 14h3"/><path d="M10.5 13.5 12 10.5l1.5 3"/>',
  energie: '<path d="M12 3.5c3.5 4 5.5 6.7 5.5 10a5.5 5.5 0 0 1-11 0c0-3.3 2-6 5.5-10z"/><path d="M9.5 14.5A2.7 2.7 0 0 0 12 17"/>',
  banque: '<path d="M3.5 9.5 12 4l8.5 5.5z"/><path d="M6 12v5M10 12v5M14 12v5M18 12v5M4 20h16"/>', tarUS: '<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>',
  monde: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>', france: '<path d="M4 10v4h3l8 4.5v-13L7 10z"/><path d="M18 9.5a3.5 3.5 0 0 1 0 5"/>',
  bonne: '<circle cx="12" cy="12" r="4"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"/>',
  croix: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', moins: '<path d="M5 12h14"/>', bas: '<path d="M12 5v14M6 13l6 6 6-6"/>'
};
const ic = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${TRAITS[n]}</svg>`;
const echap = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const RETIRER = '<span class="cache">Retirer : </span>'; // lu à voix haute, invisible à l'écran
const presse = v => `aria-pressed="${!!v}"`, plur = (n, un, des) => n + ' ' + (n > 1 ? des : un);
const de = ESSAI.de;
const nomM = m => m.nom || E.LEV[m.lever].nom;

/* ---------- Les crises, en mots simples ----------
   [identifiant du modèle, force au départ (0 à 2), « Et si… », ce qui se passe, les trois forces, à savoir] */
const CRISES = [
  ['appro', 2, 'Taïwan était bloqué', "Puces, métaux, composants : les usines s'arrêtent faute de pièces, et les prix montent.", ['Des pénuries', 'Comme en 2021', 'Taïwan bloqué']],
  ['pandemie', 1, 'une pandémie revenait', "Confinements et arrêt d'une partie de l'activité.", ['Courte', 'Sévère', 'Comme en 2020']],
  ['dette', 1, 'les marchés doutaient de la France', "L'État emprunte beaucoup plus cher. Les ménages et les entreprises aussi.", ['+1 point de taux', '+2 points', '+4 points']],
  ['panique', 1, "la Bourse s'effondrait", 'Les actions chutent, les banques prêtent moins.', ['−20 %', '−35 %', '−50 %']],
  ['ia', 1, "l'IA remplaçait des emplois", 'Les entreprises produisent autant avec moins de salariés. Les emplois disparaissent en cinq ans.', ['500 000', '1,2 million', '2,5 millions'], "Avec un programme qui réduit le temps de travail et relève beaucoup les salaires, le pays manque de bras. L'IA en remplace une partie : la richesse baisse moins, et peut même monter."],
  ['energie', 2, 'le pétrole et le gaz flambaient', 'Les factures montent pour les ménages et pour les usines.', ['+25 %', '+50 %', 'Prix doublés']],
  ['banque', 1, 'les banques vacillaient', "Elles prêtent moins et plus cher. L'État vient à leur secours.", ['Tensions', 'Comme en 2008', 'Tout le système']],
  ['tarUS', 1, 'les États-Unis taxaient nos produits', 'Nos exportateurs y vendent moins et rognent sur leurs marges.', ['+10 points', '+25 points', '+50 points']]
];
const AUTRES = [
  ['Commerce', 'monde', [
    ['recession', 1, 'le monde entrait en récession', 'Les autres pays achètent moins à la France.', ['−3 %', '−6 %', '−10 %']],
    ['commerce', 1, 'une guerre commerciale éclatait', 'Des taxes aux frontières freinent les exportations.', ['Modérée', 'Forte', 'Totale']],
    ['tarCN', 1, 'la Chine taxait nos produits', 'Elle achète 4 % des biens que la France exporte : avions, luxe, cognac, porc.', ['Quelques produits', '+25 points', '+60 points']],
    ['chine', 1, 'les produits chinois affluaient', 'Voitures, acier, machines : les prix baissent, mais nos usines perdent des clients.', ['Ciblé', 'Large', 'Massif']]]],
  ['Finance et logement', 'panique', [
    ['iabulle', 1, "la bulle de l'IA éclatait", "Les valeurs de l'IA s'effondrent à New York, et les États-Unis entrent en récession.", ['−30 %', '−50 %', 'Comme en 2000']],
    ['immo', 1, 'les prix des logements chutaient', 'On construit moins, et les ménages se sentent moins riches.', ['−10 %', '−20 %', '−30 %']],
    ['qt', 1, 'la BCE revendait la dette des États', 'La Banque centrale européenne vend plus vite la dette qu\'elle possède : emprunter coûte plus cher.', ['3 % du PIB', '6 %', '10 %']]]],
  ['En France et en Europe', 'france', [
    ['social', 1, 'le pays se mettait en grève', 'Une partie de la production est perdue, puis en partie rattrapée.', ['Comme en 1995', 'Gilets jaunes', 'Mai 68'], "Après une révolte ou une grève générale, des aides ou des hausses de salaires soutiennent les achats. L'activité peut alors remonter."],
    ['precau', 1, 'les ménages épargnaient par peur', "Ils mettent plus d'argent de côté, et les commerces vendent moins.", ['+1 point', '+2 points', '+3 points']],
    ['demo', 1, 'la France vieillissait plus vite', 'Moins de personnes travaillent, et les retraites coûtent plus cher.', ['Un peu', 'Nettement', 'Beaucoup'], 'Le chômage peut baisser, parce que moins de personnes cherchent un emploi.'],
    ['climat', 1, 'une catastrophe climatique frappait', 'Des destructions et des récoltes perdues, puis la reconstruction.', ['Une région', 'Majeure', 'Extrême'], "Reconstruire compte comme de l'activité : cela cache une partie des dégâts."],
    ['guerre', 1, "la guerre gagnait l'Europe", "La France dépense plus pour son armée, l'énergie devient chère, les ménages s'inquiètent.", ['Tensions', "Aux portes de l'UE", 'France engagée'], 'Ces dépenses font tourner des usines. Le modèle ne compte ni les morts ni les destructions.']]],
  ['Les bonnes surprises', 'bonne', [
    ['paix', 1, 'la paix revenait en Ukraine', "L'énergie coûte moins cher, et les ménages reprennent confiance.", ['Fragile', 'Durable', 'Avec reconstruction']],
    ['relance', 1, "l'Europe empruntait pour investir", "L'Union européenne verse des subventions : la France investit sans creuser sa dette.", ['20 milliards', '40 milliards', '100 milliards']],
    ['desep', 1, 'les ménages dépensaient leur épargne', "Ils mettent moins d'argent de côté, et les commerces vendent plus.", ['−1 point', '−2 points', '−3 points']],
    ['qe', 1, 'la BCE rachetait la dette des États', 'La Banque centrale européenne achète la dette des États : emprunter coûte moins cher.', ['5 % du PIB', '10 %', '20 %']]]]
];
const INFO = {}; CRISES.forEach(c => INFO[c[0]] = { c, ico: c[0] }); AUTRES.forEach(g => g[2].forEach(c => INFO[c[0]] = { c, ico: g[1], bonne: ESSAI.BONNES.includes(c[0]) }));
// Les variantes : l'IA peut rendre les emplois ou non ; face aux marchés, la BCE peut intervenir ou non (« undefined » : elle ne dit rien)
const VARIANTES = { ia: ['opt', 'Ces emplois reviennent-ils ?', [[0, 'Presque pas'], [1, 'Oui, en trois ans environ']]], dette: ['tpi', 'La Banque centrale européenne aide-t-elle la France ?', [[undefined, 'Elle ne dit rien'], [0, 'Oui, sous conditions'], [1, 'Oui, sans condition'], [2, 'Elle refuse']]] };

/* ---------- Composer : des boutons moins et plus ----------
   [levier, nom, repère, pas, minimum, maximum, façon de l'écrire] ou [levier, nom, repère, liste de [valeur, texte]] */
const md = v => (v > 0 ? '+' : '−') + Math.abs(v) + ' Md€', pc = v => (v > 0 ? '+' : '−') + Math.abs(v) + ' %', mille = v => (v > 0 ? '+' : '−') + Math.abs(v) + ' 000';
const BOUTONS = [
  ['Impôts', [['tva', 'TVA', "20 % aujourd'hui", 1, -3, 3, v => 20 + v + ' %'], ['ir', 'Impôt sur le revenu', 'en plus ou en moins, par an', 5, -20, 20, md], ['isf', 'Impôt sur les grandes fortunes', 'par an', 5, 0, 20, md], ['succ', 'Impôt sur les héritages', 'par an', 5, -10, 15, md]]],
  ['Entreprises', [['is', 'Impôt sur les bénéfices', "25 % aujourd'hui", 2.5, -5, 10, v => F.fmt(25 + v, v % 1 ? 1 : 0) + ' %'], ['prodtax', 'Impôts de production', 'payés même sans bénéfice', 5, -30, 10, md], ['cotall', 'Cotisations des employeurs', 'par an', 5, -20, 20, md], ['subv', 'Aides aux entreprises', 'par an', 5, -30, 20, md]]],
  ['Travail', [['smic', 'SMIC', "en plus de l'inflation", 5, -5, 20, pc], ['hours', 'Durée du travail', "35 heures aujourd'hui", [[-8.6, '32 h'], [-4.3, '33 h 30'], [0, ''], [2.5, '39 h']]], ['age', 'Âge de la retraite', 'en plus ou en moins', 1, -4, 4, v => (v > 0 ? '+' : '−') + plur(Math.abs(v), 'an', 'ans')], ['chom', 'Assurance chômage', 'par an', 5, -15, 15, md], ['migr', 'Immigration', 'arrivées moins départs, par an', 50, -150, 150, mille]]],
  ['Services publics', [['sante', 'Hôpital et santé', 'par an', 5, -10, 25, md], ['educ', 'École et recherche', 'par an', 5, -10, 25, md], ['gjobs', 'Postes de fonctionnaires', 'en plus ou en moins', 50, -200, 200, mille], ['gpoint', 'Paie des fonctionnaires', "en plus de l'inflation", 5, -5, 15, pc], ['def', 'Armée', 'par an', 5, -10, 30, md]]],
  ['Solidarité', [['pens', 'Pensions de retraite', "en plus de l'inflation", 1, -3, 5, pc], ['benlow', 'Aides aux plus modestes', 'par an', 5, -10, 20, md], ['benfam', 'Allocations familiales et logement', 'par an', 5, -10, 20, md]]],
  ['Climat et Europe', [['ipub', 'Grands travaux', 'transports, rénovation, énergie, par an', 5, -10, 40, md], ['accise', "Taxes sur l'énergie", 'par an', 5, -15, 15, md], ['eu', "Contribution à l'Europe", 'par an', 5, -15, 10, md]]]
];
const BT = Object.create(null); BOUTONS.forEach(g => g[1].forEach(([id, nom, note, pas, min, max, dire]) => {
  const pos = Array.isArray(pas) ? pas : []; if (!pos.length) for (let v = min; v <= max; v += pas) pos.push([v, v ? dire(v) : '']);
  BT[id] = { nom, note, pos, zero: pos.findIndex(x => !x[0]) }; }));
const cran = l => X.b[l] === undefined ? BT[l].zero : BT[l].pos.reduce((m, x, i, t) => Math.abs(x[0] - X.b[l]) < Math.abs(t[m][0] - X.b[l]) ? i : m, 0);
Object.keys(X.b).forEach(l => { if (!BT[l] || cran(l) === BT[l].zero) delete X.b[l]; else X.b[l] = BT[l].pos[cran(l)][0]; }); // programme gardé d'une version où les crans étaient différents

/* ---------- Calculs, avec les réglages gardés depuis « Comparer » ---------- */
const lancer = (mesures, crises) => { const e = REGLAGES.e, c = CALCUL.contexte(REGLAGES.l, e);
  return E.simulate(c.Q, c.B, E.buildImpulses(c.Q, c.B, mesures && { measures: CALCUL.doserMesures(mesures, e) }, crises || [], null, CALCUL.scenario(e)), {}); };
let memo = {}; // France sans changement et dix programmes d'origine, sans crise : refaits seulement si les réglages changent
const origine = c => memo[c || 'ref'] || (memo[c || 'ref'] = lancer(c ? PROG[c].measures : null));
const base = () => S.porte === 'creer' ? 'vide' : FRISE.choisi || (S.porte === 'crise' && FRISE.blanche ? 'vide' : null);
const nbCrises = () => Object.keys(X.cr).length, debut = () => Math.min(...Object.values(X.cr).map(c => c.year));
const annee = () => S.porte === 'crise' && nbCrises() && debut() > 2032 ? 2037 : S.an; // crise d'après le mandat : avant, il n'y a rien à voir
let R = {};
function calculer() {
  const b = base(), m = ESSAI.mesures(b), n = ESSAI.changees(b), sans = b && n ? lancer(m) : origine(b === 'vide' ? null : b);
  R = { avec: S.porte === 'crise' && nbCrises() ? lancer(m, ESSAI.crises()) : sans, sans, origine: origine(b === 'vide' ? null : b), ref: origine(null) };
}

/* ================= Provoquer une crise ================= */
function porteCrise() {
  const b = base(), n = nbCrises(), carte = c => `<button type="button" class="crise" data-cr="${c[0]}" ${presse(X.cr[c[0]])}>${ic(c[0])}<b>${c[2].replace('États-Unis', '<span>$&</span>')} ?</b></button>`;
  const regler = id => { const x = X.cr[id], [, , titre, desc, forces, note] = INFO[id].c, v = VARIANTES[id];
    const pris = v && (v[0] === 'opt' ? x.opt || 0 : x.tpi);
    return `<section class="regl${INFO[id].bonne ? ' bonne' : ''}"><div class="rt"><h3>${ic(INFO[id].ico)}Et si ${titre} ?</h3><button type="button" class="x" data-ret="${id}" aria-label="Retirer : ${titre}">${ic('croix')}</button></div><p>${desc}</p>${note ? `<p><b>À savoir.</b> ${note}</p>` : ''}
      <h4>Quelle force ?</h4><div class="la-seg" role="group" aria-label="Force">${forces.map((f, i) => `<button type="button" data-cr-f="${id}" data-v="${i}" ${presse(i === x.level)}>${f}</button>`).join('')}</div>
      <h4>Quand ?</h4><div class="la-seg an" role="group" aria-label="Année">${ESSAI.ANNEES.map(a => `<button type="button" data-cr-a="${id}" data-v="${a}" ${presse(a === x.year)}>${a}</button>`).join('')}</div>
      ${v ? `<h4>${v[1]}</h4><div class="pil" role="group" aria-label="${v[1]}">${v[2].map(o => `<button type="button" data-cr-v="${id}" data-v="${o[0] === undefined ? '' : o[0]}" ${presse(o[0] === pris)}>${o[1]}</button>`).join('')}</div>` : ''}</section>`; };
  const quoi = b === 'vide' ? 'Vous testez <b>votre programme</b>. Pour tester celui d\'un candidat, touchez son portrait en haut de page.'
    : b ? `Vous testez <b>le programme <span>${de(b)}</span></b>${ESSAI.changees(b) ? ', avec vos changements' : ''}.` : 'Vous testez <b>la France sans changement</b>. Touchez un portrait en haut de page pour mettre un candidat à l\'épreuve.';
  return `<section class="bl"><h2>Et si…</h2><p class="sous">${quoi}</p>${b !== 'vide' && ESSAI.taille() ? '<button type="button" class="plus-l" data-mien>Tester plutôt votre programme</button>' : ''}
      <div class="crises">${CRISES.map(carte).join('')}</div>
      <button type="button" class="plus-l" id="la-autres" aria-expanded="${S.autres}">${S.autres ? 'Cacher les autres crises' : 'Voir les 16 autres crises'}</button>
      ${S.autres ? AUTRES.map(g => `<h4>${g[0]}</h4><div class="pil">${g[2].map(c => `<button type="button" data-cr="${c[0]}" ${presse(X.cr[c[0]])}>${c[2]}</button>`).join('')}</div>`).join('') : ''}</section>
    ${n ? Object.keys(X.cr).map(regler).join('') : '<p class="rien">Choisissez une crise pour lancer l\'essai.</p>'}
    ${n > 1 ? `<p class="sous">${n} événements en même temps : leurs effets s'ajoutent. <button type="button" class="plus-l" id="la-calme">Tout retirer</button></p>` : ''}`;
}

/* ================= Ajouter une mesure au montant exact ================= */
const groupes = [...new Set(E.LEVERS.map(l => l.g))];
const aideForm = l => `De ${ESSAI.fmtV(l.min)} à ${ESSAI.fmtV(l.max)} ${l.unit}. Un montant positif augmente l'impôt ou la dépense, un montant négatif les baisse.`;
function formulaire() {
  const f = S.form, l = E.LEV[f.lever];
  return `<div class="la-form" id="la-form"><label class="g">Mesure<select data-f="lever">${groupes.map(g => `<optgroup label="${g}">${E.LEVERS.filter(x => x.g === g).map(x => `<option value="${x.id}"${x === l ? ' selected' : ''}>${x.nom}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label>Montant, en ${l.unit}<input type="number" data-f="value" step="${l.step}" min="${l.min}" max="${l.max}" value="${f.value === null ? '' : f.value}"></label>
    <label>À partir de<select data-f="start">${ESSAI.DEPARTS.map(a => `<option${a === f.start ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
    <label>En place en<select data-f="ramp">${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${n === f.ramp ? ' selected' : ''}>${plur(n, 'an', 'ans')}</option>`).join('')}</select></label>
    <button type="button" class="cta" id="la-ajouter">Ajouter</button><p class="petit" id="la-form-aide" aria-live="polite">${aideForm(l)}</p></div>`;
}
// lignes des mesures ajoutées par le visiteur : montant modifiable et suppression
const ajoutees = (liste, ou) => liste.map((a, i) => `<li class="ajoutee"><span class="mn">${ESSAI.nomAjout(a)}<small>à partir de ${a.start}, en place en ${plur(a.ramp, 'an', 'ans')}</small></span>
  <span class="mt"><input type="number" data-aj="${ou}" data-i="${i}" step="${E.LEV[a.lever].step}" min="${E.LEV[a.lever].min}" max="${E.LEV[a.lever].max}" value="${a.value}" aria-label="Montant : ${E.LEV[a.lever].nom}">${E.LEV[a.lever].unit}</span><button type="button" class="x" data-sup="${ou}" data-i="${i}" aria-label="Supprimer : ${ESSAI.nomAjout(a)}">${ic('croix')}</button></li>`).join('');

/* ================= Changer un programme ================= */
const SRC = { c: 'chiffré par le candidat', m: 'effet calculé par le modèle', e: 'ordre de grandeur du modèle' };
const dit = (m, v) => v === 0 ? 'retirée' : v === m.value / 2 ? 'moitié' : v === m.value * 2 ? 'doublée' : ESSAI.fmtV(v) + ' ' + E.LEV[m.lever].unit;
const effet = v => Math.abs(v) < .05 ? ['', 'presque rien'] : [v > 0 ? 'up' : 'down', F.spct(v)];
// l'effet de chaque mesure : prêt d'avance, ou recalculé si le visiteur a gardé des réglages
function apports(c) {
  if (F.pret(c)) return F.apports(c, 'y', 2032).liste.map(x => x.v);
  F.preparer(c).then(oui => { if (!oui || !(S.porte === 'changer' && base() === c || S.porte === 'creer' && S.theme === 'pioche' && S.chez === c)) return;
    if (!$('#la-travail').contains(document.activeElement) || document.activeElement.type !== 'number') travail(); }); // montant en cours de saisie : la liste attendra
  return null;
}
const parPoids = v => v.map((x, i) => i).sort((a, b) => Math.abs(v[b]) - Math.abs(v[a]));
function porteChanger() {
  const b = base();
  if (!b) return `<section class="bl"><h2>Quel programme ?</h2><p class="sous">Touchez un portrait pour ouvrir ses mesures.</p><div class="la-qui">${F.CANDIDATS.map(c => `<button type="button" data-qui="${c.id}"><span>${F.portrait(c.id)}</span><b>${c.nom}</b></button>`).join('')}</div></section>`;
  const ms = PROG[b].measures, v = apports(b), n = ESSAI.changees(b), tri = v && parPoids(v), change = i => ESSAI.montant(b, i) !== undefined;
  const ligne = i => { const m = ms[i], x = ESSAI.montant(b, i), nom = nomM(m), o = S.ouvert === i, [c, t] = v ? effet(v[i]) : ['', '…'], l = m.lever && E.LEV[m.lever], p = l && ESSAI.plage(l, m);
    const choix = l ? [[0, 'Retirer'], [m.value / 2, 'Moitié'], [null, 'Comme prévu'], [m.value * 2, 'Double']] : [[0, 'Retirer'], [null, 'Comme prévu']];
    return `<li data-m="${i}" class="${x === 0 ? 'off' : x !== undefined ? 'chg' : ''}"><button type="button" class="ml" data-o="${i}" aria-expanded="${o}"><span class="mn">${o ? nom : F.court(nom, 74)}${S.toutes && !o ? `<small>${SRC[m.src] || SRC.e}</small>` : ''}</span><span class="me ${c}">${x === undefined ? t : dit(m, x)}</span></button>
      ${o ? `<div class="md"><div class="la-seg" role="group" aria-label="Que faire de cette mesure ?">${choix.map(([q, mot]) => `<button type="button" data-d="${i}" data-v="${q === null ? '' : q}" ${presse(q === null ? x === undefined : x === q)}>${mot}</button>`).join('')}</div>
        ${l ? `<label class="mt">Montant exact<input type="number" data-m-v="${i}" step="${l.step}" min="${p.min}" max="${p.max}" value="${x === undefined ? m.value : x}">${l.unit}</label>` : ''}
        <p class="petit">${m.start ? `À partir de ${m.start}, ` : ''}${SRC[m.src] || SRC.e}${m.flou ? `, <span class="mot" data-g="flou" tabindex="0">sans mécanisme</span>${l && l.unit === 'Md€' && m.flou < Math.abs(m.value) - .1 ? ` pour ${F.fmt(m.flou, 1)} Md€` : ''}` : ''}.</p></div>` : ''}</li>`; };
  let liste;
  if (S.toutes || !tri) { const rubs = []; let r = 'Mesures'; ms.forEach((m, i) => { if (m.sec) r = m.sec; let g = rubs.find(x => x[0] === r); if (!g) rubs.push(g = [r, []]); g[1].push(i); });
    liste = rubs.map(g => `<h4>${g[0]}</h4><ul class="mesures">${g[1].map(ligne).join('')}</ul>`).join(''); }
  else liste = `<ul class="mesures">${tri.filter((i, r) => r < 7 || change(i)).map(ligne).join('')}</ul>`;
  return `<section class="bl"><h2>Le programme ${de(b)}</h2><p class="sous">Touchez une mesure pour la retirer, la diviser par deux, la doubler ou changer son montant.</p>
      ${n ? '<button type="button" class="plus-l" id="la-raz">Revenir au programme d\'origine</button>' : ''}
      ${(X.aj[b] || []).length ? `<h4>Vos ajouts</h4><ul class="mesures">${ajoutees(X.aj[b], b)}</ul>` : ''}
      <div class="tete"><span>${S.toutes ? `Ses ${ms.length} mesures` : 'Les mesures qui pèsent le plus'}</span><span>Effet sur la richesse en 2032</span></div>${liste}
      <button type="button" class="plus-l" id="la-toutes">${S.toutes ? 'Montrer seulement celles qui pèsent le plus' : `Voir ses ${ms.length} mesures, par thème`}</button></section>
    <section class="bl"><h3>Ajouter une mesure</h3>${formulaire()}</section>`;
}

/* ================= Créer le vôtre ================= */
function porteCreer() {
  const n = ESSAI.taille(), crans = Object.keys(X.b);
  const pioche = () => { const c = S.chez, ms = PROG[c].measures, v = apports(c), tri = v ? parPoids(v) : ms.map((m, i) => i), vus = S.toutes ? tri : tri.filter((i, r) => r < 7 || X.p.includes(c + ':' + i));
    return `<div class="pioche" role="group" aria-label="Chez quel candidat ?">${F.CANDIDATS.map(x => `<button type="button" data-chez="${x.id}" ${presse(x.id === c)}><span>${F.portrait(x.id)}</span>${x.nom}</button>`).join('')}</div>` +
      vus.map(i => { const k = c + ':' + i, on = X.p.includes(k), nom = nomM(ms[i]); return `<div class="prise"><span>${F.court(nom, 84)}</span><button type="button" data-prendre="${k}" ${presse(on)} aria-label="${on ? 'Ajoutée' : 'Ajouter'} : ${echap(nom)}">${on ? 'Ajoutée' : 'Ajouter'}</button></div>`; }).join('') +
      `<button type="button" class="plus-l" id="la-toutes">${S.toutes ? 'Montrer seulement celles qui pèsent le plus' : `Voir ses ${ms.length} mesures`}</button>`; };
  const cranHTML = ([l]) => { const B = BT[l], p = cran(l), on = p !== B.zero;
    return `<div class="bt${on ? ' on' : ''}"><span class="bn"><b>${B.nom}</b><small>${B.note}</small></span><button type="button" data-b="${l}" data-v="-1" aria-disabled="${!p}" aria-label="Moins : ${B.nom}">${ic('moins')}</button><output>${on ? B.pos[p][1] : 'inchangé'}</output><button type="button" data-b="${l}" data-v="1" aria-disabled="${p === B.pos.length - 1}" aria-label="Plus : ${B.nom}">${ic('plus')}</button></div>`; };
  const theme = (i, nom, k) => `<button type="button" data-t="${i}" ${presse(String(S.theme) === String(i))}>${nom}${k ? `<i>${k}</i>` : ''}</button>`;
  return `<section class="bl"><h2>Votre programme</h2><p class="sous">${n ? plur(n, 'mesure', 'mesures') + " pour l'instant." : 'Tout part du budget 2027. Bougez un bouton ou piochez une mesure chez un candidat : le résultat suit.'}</p>
      ${X.perdues ? `<p class="sous">${X.perdues > 1 ? X.perdues + " mesures que vous aviez piochées n'existent plus : elles ont été retirées." : "Une mesure que vous aviez piochée n'existe plus : elle a été retirée."}</p>` : ''}
      <div class="defi" id="la-defi"></div>
      ${n ? `<div class="pil choix">${crans.map(l => `<button type="button" data-ote="${l}">${RETIRER}${BT[l].nom} <b>${BT[l].pos[cran(l)][1]}</b>${ic('croix')}</button>`).join('')}${X.p.map(k => { const [c, i] = k.split(':'), nom = nomM(PROG[c].measures[+i]); return `<button type="button" data-prendre="${k}">${RETIRER}${F.court(nom, 34)} <b>${F.QUI[c].nom}</b>${ic('croix')}</button>`; }).join('')}${X.l.map((a, i) => `<button type="button" data-sup="vide" data-i="${i}">${RETIRER}${F.court(ESSAI.nomAjout(a), 44)}${ic('croix')}</button>`).join('')}</div>` : ''}
      <div class="chips themes" role="group" aria-label="Thèmes">${BOUTONS.map((g, i) => theme(i, g[0], g[1].filter(b => X.b[b[0]] !== undefined).length)).join('')}${theme('pioche', 'Piocher chez les dix', X.p.length)}${theme('exact', 'Au montant exact', X.l.length)}</div>
      <div>${S.theme === 'pioche' ? pioche() : S.theme === 'exact' ? (X.l.length ? `<ul class="mesures">${ajoutees(X.l, 'vide')}</ul>` : '') + formulaire() : BOUTONS[S.theme][1].map(cranHTML).join('')}</div>
      <div><button type="button" class="plus-l" id="la-hasard">Tirer un programme au hasard</button>${n ? '<button type="button" class="plus-l" id="la-vider">Tout effacer</button>' : ''}${S.annuler ? '<button type="button" class="plus-l" id="la-annuler">Annuler</button>' : ''}</div>
      <p class="petit">Votre programme reste dans ce navigateur jusqu'à ce que vous l'effaciez. Il n'est envoyé à personne.</p></section>`;
}
/* Les trois défis. Les seuils viennent des dix programmes, recalculés ici même. Tout est jugé sur les chiffres affichés, arrondis. */
const RDB = E.D.dec.rdb, groupe = (r, a, b, t) => { let n = 0, w = 0; for (let d = a; d < b; d++) { n += RDB[d] * r.dec[d][t]; w += RDB[d]; } return n / w; };
const aff = (x, d) => +x.toFixed(d), calme = d => !d.some((v, i) => i >= T && v > d[i - 1] + .05); // même règle que le ✓ de la dette, partout sur le site
const DEFIS = { debt: 'La dette', y: 'Le PIB', u: 'Le chômage' };
function defis() {
  const a = R.avec, z = R.ref, huit = F.CANDIDATS.map(c => origine(c.id)), y = aff(a.y[T], 1), u = aff(a.u[T], 1), d = aff(a.debt[T], 0);
  const cible = aff(Math.max(...huit.map(r => aff(r.y[T], 1))) + .1, 1), plancher = aff(Math.min(...huit.map(r => aff(r.u[T], 1))) - .1, 1), aucun = huit.every(r => !calme(r.debt));
  const dette = ['Pas plus de dette', d <= aff(z.debt[T], 0)], chom = ['Pas plus de chômage', u <= aff(z.u[T], 1)], pib = ['Pas moins de richesse', y >= 0];
  return { debt: ['Arrêtez la hausse de la dette, sans plus de chômage ni moins de richesse.' + (aucun ? ' Dans ce modèle, aucun des dix programmes n\'arrête cette hausse.' : ''), [['La dette cesse de monter', calme(a.debt)], chom, pib]],
    y: [`Faites mieux que les dix programmes : au moins ${F.spct(cible)} de richesse en 2032, sans plus de dette ni de chômage.`, [[`Au moins ${F.spct(cible)} de richesse`, y >= cible], dette, chom]],
    u: [`Faites mieux que les dix programmes : ${F.pct(plancher)} de chômage ou moins en 2032, sans plus de dette ni moins de richesse.`, [[`${F.pct(plancher)} de chômage ou moins`, u <= plancher], dette, pib]] };
}
function defi() {
  const D = defis(), gagne = k => D[k][1].every(x => x[1]), [texte, l] = D[S.defi], n = l.filter(x => x[1]).length;
  $('#la-defi').innerHTML = `<h3>Le défi<span>${n} sur 3</span></h3><div class="la-seg" role="group" aria-label="Choisir un défi">${Object.keys(DEFIS).map(k => `<button type="button" data-defi="${k}" ${presse(k === S.defi)}>${DEFIS[k]}${gagne(k) ? ' <span aria-label="réussi">✓</span>' : ''}</button>`).join('')}</div>
    <p>${n === 3 ? `<b>Réussi.</b> Qui gagne, qui perd : le pouvoir d'achat change de ${F.spct(groupe(R.avec, 0, 5, T))} pour la moitié la moins aisée, et de ${F.spct(groupe(R.avec, 9, 10, T))} pour les 10 % les plus aisés.` : texte}</p>
    <ul>${l.map(x => `<li class="${x[1] ? 'ok' : ''}"><i aria-hidden="true">${x[1] ? '✓' : ''}</i>${x[0]}${x[1] ? '<span class="cache">, réussi</span>' : ''}</li>`).join('')}</ul>`;
}

/* ================= Le résultat ================= */
const MES = { y: ['Richesse', v => F.spct(v)], u: ['Chômage', v => F.pct(v)], def: ['Déficit', v => F.pct(v)], debt: ['Dette', v => F.pct(v, 0)], infl: ['Prix', v => F.spct(v)] };
const LIGNES = [['y', 'Richesse', MES.y[1]], ['u', 'Chômage', MES.u[1]], ['dE', 'Emplois', v => Math.abs(v) < 5 ? '0' : (v > 0 ? '+' : '−') + F.milliers(v)], ['def', 'Déficit', MES.def[1]], ['debt', 'Dette', MES.debt[1]], ['infl', 'Hausse des prix', MES.infl[1]], ['bas10', '10 % les plus modestes', MES.y[1]], ['haut10', '10 % les plus aisés', MES.y[1]]];
const lit = (r, k, t) => k === 'bas10' ? groupe(r, 0, 1, t) : k === 'haut10' ? groupe(r, 9, 10, t) : r[k][t];
function phrase() {
  const b = base(), a = R.avec, z = R.ref, o = R.origine, passe = (f, k) => { const x = f(o[k][T]), y = f(a[k][T]); return x === y ? `reste à <b>${y}</b>` : `passe de ${x} à <b>${y}</b>`; };
  if (S.porte === 'crise') {
    if (!nbCrises()) return 'Choisissez une crise pour voir son effet.';
    const d = A.map((x, i) => a.y[i] - R.sans.y[i]), t0 = A.indexOf(debut()), fin = t0 < T ? T : FIN, sens = x => x < 0 ? 'de moins' : 'de plus';
    let m = t0; for (let i = t0; i <= fin; i++) if (Math.abs(d[i]) > Math.abs(d[m])) m = i;
    if (Math.abs(d[m]) < .05) return 'Presque aucun effet sur la richesse du pays.';
    return `En ${A[m]}, la France produit <b>${F.pct(Math.abs(d[m]))} ${sens(d[m])}</b> que sans ${ESSAI.mot()}.` + (m === fin ? '' : Math.abs(d[fin]) < .05 ? ` En ${A[fin]}, il n'en reste presque rien.` : d[fin] * d[m] > 0 ? ` En ${A[fin]}, l'écart est encore de ${F.pct(Math.abs(d[fin]))}.` : ` En ${A[fin]}, c'est l'inverse : ${F.pct(Math.abs(d[fin]))} ${sens(d[fin])}.`);
  }
  if (S.porte === 'changer') return !b ? "Choisissez d'abord un programme." : !ESSAI.changees(b) ? "Pour l'instant, rien n'est changé : c'est le programme d'origine." : `Avec vos changements, la richesse de 2032 ${passe(MES.y[1], 'y')}, et la dette ${passe(MES.debt[1], 'debt')}.`;
  if (!ESSAI.taille()) return 'Page blanche : la France sans changement.';
  const g = (a.def[T] - z.def[T]) / 100 * a.gdpN[T];
  return `En 2032, votre programme donne <b>${F.spct(a.y[T])}</b> de richesse et ${Math.abs(g) < 1 ? 'ne change presque pas le déficit' : (g > 0 ? 'creuse le déficit de ' : 'réduit le déficit de ') + `<b>${F.fmt(Math.abs(g), 0)} ${Math.abs(g) < 1.5 ? 'milliard' : 'milliards'}</b>`}, comparé à une France où rien ne change.`;
}
function resultat() {
  const p = S.porte, b = base(), k = S.k, an = annee(), t = A.indexOf(an), a = R.avec, M = ESSAI.mot(), nom = b === 'vide' ? 'Votre programme' : b ? F.nomComplet(b) : 'France sans changement';
  // colonnes du tableau : [titre, résultat, avec ✓ et ✗ ou non, classe] ; la dernière est l'essai
  const col = p === 'crise' ? [['Sans ' + M, R.sans], ['Avec ' + M, a]] : p === 'changer' && b ? [['Rien ne change', R.ref], ["Programme d'origine", R.origine, 1, 'o'], ['Votre version', a, 1]] : p === 'creer' ? [['Rien ne change', R.ref], ['Votre programme', a, 1]] : [['Rien ne change', R.ref]];
  const [nZ, z] = col[Math.max(0, col.length - 2)], nA = col[col.length - 1][0];
  $('#la-corps').className = 'wrap la-corps p-' + p; $('#la-barre').className = 'la-barre p-' + p;
  $('#r-nom').textContent = nom + (p !== 'creer' && b && b !== 'vide' && ESSAI.changees(b) ? ', programme modifié' : ''); $('#r-ph').innerHTML = phrase();
  document.querySelectorAll('#r-k button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === k));
  $('#r-leg').innerHTML = `<span><i class="a"></i>${nA}</span>${z !== a ? `<span><i class="z"></i>${nZ}</span>` : ''}`;
  const g = document.createElement('div'), v = [...z[k], ...a[k]], haut = Math.max(...v, k === 'y' ? 0 : -Infinity); $('#r-g').replaceChildren(g);
  F.courbes(g, { series: (z !== a ? [{ nom: nZ, data: z[k], role: 'ref' }] : []).concat({ nom: nA, data: a[k], role: 'focus' }), unite: '%', hauteur: 220, zero: k === 'y', signe: k === 'y', dec: k === 'debt' ? 0 : 1, etiquettes: false, titre: MES[k][0] + ' : ' + nA,
    cadre: [haut, haut + (haut - Math.min(...v)) * .12] }); // un peu d'air en haut, pour que la courbe ne passe pas sous « Après le mandat »
  $('#r-tete').querySelectorAll('th:not(:first-child)').forEach(x => x.remove()); $('#r-tete').insertAdjacentHTML('beforeend', col.map(c => `<th scope="col">${c[0]}</th>`).join(''));
  const icone = (l, r) => l === 'debt' ? F.iconeDette(r.debt, lit(R.ref, l, t), t) : F.iconeVal(l === 'bas10' ? 'b10' : l === 'haut10' ? 'h10' : l, lit(r, l, t), l === 'y' || l === 'dE' ? 0 : lit(R.ref, l, t));
  $('#r-corps').innerHTML = LIGNES.map(l => `<tr><th scope="row">${l[1]}</th>${col.map(c => `<td${c[3] ? ` class="${c[3]}"` : ''}>${l[2](lit(c[1], l[0], t))}${c[2] ? icone(l[0], c[1]) : ''}</td>`).join('')}</tr>`).join('');
  $('#r-signes').hidden = p === 'crise' || col.length < 2; $('#r-tendance').hidden = an !== 2037; $('#r-an').value = an;
  const al = a.alerts[t], ra = $('#r-alerte'); ra.hidden = !al.length; ra.children[0].textContent = `Seuils d'alerte dépassés en ${an} : ${al.length}`; ra.children[1].innerHTML = al.map(x => x.txt.replace(/(\d)\.(\d)/g, '$1,$2')).join('<br>');
  $('#r-machine').href = 'expliquer.html?' + (b === 'vide' ? 'p=vide&' : b ? 'c=' + FRISE.slug(b) + '&' : '') + 'essai=' + p + '#machine';
  $('#la-barre').innerHTML = ['y', 'u', 'debt'].map(q => `<span>${MES[q][0]} ${an}<b>${MES[q][1](a[q][t])}</b>${z !== a ? `<small>${p === 'crise' ? 'sans ' + (M === 'la crise' ? 'crise' : 'cela') : p === 'changer' ? 'origine' : 'sans vous'} ${MES[q][1](z[q][t])}</small>` : ''}</span>`).join('') + ic('bas');
  suite();
}
/* Sous le résultat : les dix face à la même crise, ou votre programme face aux dix. Calculé après l'affichage, pour ne pas ralentir les boutons. */
let tour = 0;
function suite() {
  const moi = ++tour, p = S.porte, b = base(), el = $('#la-suite'), cta = '<a class="cta" href="#crise">Lui faire subir une crise</a>';
  if (p === 'changer') { el.innerHTML = b && ESSAI.changees(b) ? cta : ''; return; }
  if (p === 'creer') { if (!ESSAI.taille()) { el.innerHTML = ''; return; }
    const k = S.k, t = A.indexOf(S.an); el.innerHTML = `<h3>Votre programme face aux dix</h3><p>${MES[k][0]} en ${S.an}. Le trait marque la France sans changement.</p><div id="la-huit"></div>${cta}`;
    F.fourchettes($('#la-huit'), [{ id: 'vous', nom: 'Vous', v: R.avec[k][t] }].concat(F.CANDIDATS.map(c => ({ id: c.id, nom: c.nom, v: origine(c.id)[k][t] }))), { ref: R.ref[k][t], unite: '%', signe: k === 'y', dec: k === 'debt' ? 0 : 1, focus: 'vous', ligne: 27, libelle: MES[k][0] + ' en ' + S.an }); return; }
  if (!nbCrises()) { el.innerHTML = ''; return; } if ($('#la-huit')) el.innerHTML = '';
  const cr = ESSAI.crises(), an = debut() < 2032 ? 2032 : 2037, t = A.indexOf(an), l = [];
  // un seul calcul à la fois, sans la crise puis avec : entre deux, la page répond aux gestes
  const pas = i => setTimeout(() => { if (moi !== tour) return; const c = F.CANDIDATS[i >> 1]; if (i % 2) l.push({ nom: c.nom, d: lancer(PROG[c.id].measures, cr).y[t] - origine(c.id).y[t] }); else origine(c.id); if (i < 15) return pas(i + 1);
    l.sort((x, y) => x.d - y.d); const bas = l[0], haut = l[l.length - 1], f = v => F.sgn(v) + F.NB + '%';
    el.innerHTML = `<h3>Et les dix programmes ?</h3><p>${f(bas.d) === f(haut.d) ? `En ${an}, l'effet est le même pour les dix : <b>${f(bas.d)}</b> de richesse.` : haut.d - bas.d < .35 ? `En ${an}, l'effet est presque le même pour les dix : de <b>${f(bas.d)}</b> à <b>${f(haut.d)}</b> de richesse.` : `En ${an}, l'effet sur la richesse va de <b>${f(bas.d)}</b> (${bas.nom}) à <b>${f(haut.d)}</b> (${haut.nom}).`}</p>`; }, 0);
  pas(0);
}

/* ================= Affichage et commandes ================= */
const travail = () => { $('#la-travail').innerHTML = { crise: porteCrise, changer: porteChanger, creer: porteCreer }[S.porte](); if (S.porte === 'creer') defi(); };
const marquer = () => Object.keys(PROG).forEach(c => FRISE.marquer(c, ESSAI.changees(c) > 0));
// tout : la colonne de gauche aussi. Sinon (montant tapé), elle reste en place : la reconstruire ferait perdre le clic en cours ailleurs
function rendre(tout) { marquer(); calculer(); if (tout) travail(); else if (S.porte === 'creer') defi(); resultat(); }
const change = tout => { ESSAI.sauver(); rendre(tout); };
const copie = () => JSON.parse(JSON.stringify({ b: X.b, p: X.p, l: X.l })), remettre = o => { X.b = o.b; X.p = o.p; X.l = o.l; };
const listeAjouts = ou => ou === 'vide' ? X.l : X.aj[ou] || (X.aj[ou] = []);
const GESTES = { // attribut du bouton touché : ce qu'il fait. Rend faux s'il n'y a rien à recalculer
  cr(id) { if (X.cr[id]) delete X.cr[id]; else X.cr[id] = { level: INFO[id].c[1], year: 2029 }; },
  ret(id) { delete X.cr[id]; }, crF(id, v) { X.cr[id].level = +v; }, crA(id, v) { X.cr[id].year = +v; },
  crV(id, v) { const k = VARIANTES[id][0]; if (v === '') delete X.cr[id][k]; else X.cr[id][k] = +v; },
  mien() { S.dernier = FRISE.choisi; FRISE.neutre(true); },
  qui(id) { FRISE.choisir(id); return false; },
  o(i) { S.ouvert = S.ouvert === +i ? null : +i; travail(); return false; },
  d(i, v) { ESSAI.changer(base(), +i, v === '' ? null : +v); },
  sup(ou, v, d) { listeAjouts(ou).splice(+d.i, 1); if (ou !== 'vide' && !X.aj[ou].length) delete X.aj[ou]; },
  t(i) { S.theme = i === 'pioche' || i === 'exact' ? i : +i; S.toutes = false; travail(); return false; },
  chez(id) { S.chez = id; S.toutes = false; travail(); return false; },
  prendre(k) { const i = X.p.indexOf(k); if (i < 0) X.p.push(k); else X.p.splice(i, 1); },
  ote(l) { delete X.b[l]; },
  b(l, v) { const q = cran(l) + +v, B = BT[l]; if (!B.pos[q]) return false; if (q === B.zero) delete X.b[l]; else X.b[l] = B.pos[q][0]; },
  defi(k) { S.defi = k; defi(); return false; }
};
const BOUTONS_ID = {
  'la-autres'() { S.autres = !S.autres; travail(); return false; }, 'la-calme'() { X.cr = {}; }, 'la-toutes'() { S.toutes = !S.toutes; travail(); return false; },
  'la-raz'() { const b = base(); delete X.chg[b]; delete X.aj[b]; S.ouvert = null; },
  'la-ajouter'() { const f = S.form, l = E.LEV[f.lever], v = +$('#la-form [data-f=value]').value; if (!v) { $('#la-form-aide').textContent = 'Indiquez un montant différent de zéro.'; return false; }
    listeAjouts(base()).push({ lever: f.lever, value: ESSAI.borner(l, v), start: f.start, ramp: f.ramp }); f.value = null; },
  'la-hasard'() { S.annuler = copie(); const l = Object.keys(BT).sort(() => Math.random() - .5).slice(0, 6); X.b = {}; X.p = []; X.l = [];
    l.forEach(i => { let q; do q = Math.floor(Math.random() * BT[i].pos.length); while (q === BT[i].zero); X.b[i] = BT[i].pos[q][0]; }); S.theme = BOUTONS.findIndex(g => g[1].some(x => x[0] === l[0])); return 'garde'; },
  'la-vider'() { S.annuler = copie(); X.b = {}; X.p = []; X.l = []; return 'garde'; }, 'la-annuler'() { remettre(S.annuler); }
};
$('#la-travail').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, g = Object.keys(GESTES).find(k => d[k] !== undefined);
  const r = g ? GESTES[g](d[g], d.v, d) : BOUTONS_ID[b.id] && BOUTONS_ID[b.id](); if (r === false) return;
  if (r !== 'garde' && S.porte === 'creer') S.annuler = null; X.perdues = 0; change(true);
  if (g === 'sup') { const l = document.querySelectorAll((b.closest('.mesures') ? '.mesures' : '.choix') + ' [data-sup]'), x = l[l.length - 1] || $('#la-form select') || $('[data-t="exact"]'); if (x) x.focus({ preventScroll: true }); } // la ligne supprimée emporte son bouton : le focus passe à une autre, ou au choix d'une mesure
};
// Un montant tapé, puis un clic ailleurs : le champ change pendant que le doigt appuie. Le résultat attend qu'il se lève, sinon la page bouge sous lui et le clic se perd.
let appui = false, attente = null; const leve = () => { appui = false; if (attente) setTimeout(attente); attente = null; };
addEventListener('pointerdown', () => { appui = true; }, true); addEventListener('pointerup', leve, true); addEventListener('pointercancel', leve, true);
const refaire = () => { const f = () => rendre(false); ESSAI.sauver(); if (appui) attente = f; else setTimeout(f); };
// montants tapés au clavier et menus du formulaire
$('#la-travail').onchange = e => {
  const c = e.target, d = c.dataset, b = base();
  if (d.f) { S.form[d.f] = d.f === 'lever' ? c.value : +c.value || null; if (d.f === 'lever') { S.form.value = null; const l = E.LEV[c.value], v = $('#la-form [data-f=value]'); v.value = ''; v.min = l.min; v.max = l.max; v.step = l.step; v.previousSibling.nodeValue = 'Montant, en ' + l.unit; $('#la-form-aide').textContent = aideForm(l); } return; }
  if (d.mV !== undefined) { const i = +d.mV, m = PROG[b].measures[i]; ESSAI.changer(b, i, c.value === '' ? null : +c.value); const x = ESSAI.montant(b, i), li = c.closest('li'); c.value = x === undefined ? m.value : x;
    li.className = x === 0 ? 'off' : x !== undefined ? 'chg' : ''; li.querySelector('.me').textContent = x === undefined ? effet((apports(b) || [])[i] || 0)[1] : dit(m, x); li.querySelectorAll('[data-d]').forEach(y => y.setAttribute('aria-pressed', y.dataset.v === '' ? x === undefined : x === +y.dataset.v)); refaire(); return; }
  if (d.aj) { const a = listeAjouts(d.aj)[+d.i], v = +c.value; if (v) a.value = ESSAI.borner(E.LEV[a.lever], v); c.value = a.value; c.closest('li').querySelector('.mn').firstChild.nodeValue = ESSAI.nomAjout(a); refaire(); }
};
$('#r-k').innerHTML = Object.keys(MES).map(k => `<button type="button" data-k="${k}" aria-pressed="false">${MES[k][0]}</button>`).join('');
$('#r-k').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { S.k = b.dataset.k; resultat(); } };
$('#r-an').onchange = e => { S.an = +e.target.value; resultat(); };
$('#r-signes').innerHTML = F.legendeSignes().replace('Touchez une icône pour savoir pourquoi.', 'Comparé à une France où rien ne change. Touchez une icône pour savoir pourquoi.');
document.querySelectorAll('[data-porte] .ic').forEach(x => x.innerHTML = ic(x.parentNode.dataset.porte));
// sur téléphone, l'essentiel du résultat reste en bas de l'écran tant que le panneau n'est pas visible
if ('IntersectionObserver' in window) new IntersectionObserver(l => { $('#la-barre').hidden = l[l.length - 1].isIntersecting; }, { rootMargin: '-120px 0px -120px 0px' }).observe($('#la-res'));
$('#la-barre').onclick = () => $('#la-res').scrollIntoView({ block: 'start' });

function route() {
  const h = location.hash.slice(1); S.porte = ['crise', 'changer', 'creer'].includes(h) ? h : 'crise';
  if (S.porte === 'creer') { if (!FRISE.blanche) { S.dernier = FRISE.choisi; FRISE.neutre(true); } }
  else if (FRISE.blanche && !(S.porte === 'crise' && ESSAI.taille())) FRISE.choisir(S.dernier, { silence: true }); // on quitte la page blanche : le candidat d'avant revient
  document.querySelectorAll('[data-porte]').forEach(a => { if (a.dataset.porte === S.porte) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  rendre(true);
}
FRISE.quandChange(id => { S.ouvert = null; S.toutes = false;
  if (S.porte === 'creer') { if (id) { S.dernier = id; location.hash = 'changer'; } else { FRISE.neutre(true); rendre(true); } } else rendre(true); });
REGLAGES.quandChange(() => { memo = {}; F.regler(REGLAGES.l, REGLAGES.e); rendre(true); });
F.regler(REGLAGES.l, REGLAGES.e);
window.addEventListener('hashchange', route);
route();
})();
