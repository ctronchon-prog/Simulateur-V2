/* Script de la page expliquer.html (« Expliquer »), à part pour que la page refuse tout code écrit dans le HTML (Content-Security-Policy). */
{
const F = FR, E = ENGINE, PG = PROGRAMMES, $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const ORIG = {}; PG.exampleProgs().slice(2).filter(p => F.QUI[p.id]).forEach(p => ORIG[p.id] = p);
const clone = o => JSON.parse(JSON.stringify(o));
const SH_G = { energie: 'Monde et énergie', recession: 'Monde et énergie', pandemie: 'Monde et énergie', commerce: 'Commerce mondial', dette: 'BCE et marchés', panique: 'Finance et crédit', demo: 'Long terme', climat: 'Long terme' };
const ids = F.CANDIDATS.map(c => c.id);

/* ================= État partagé par toutes les vues ================= */
// Programme de départ : le candidat choisi dans la frise ; aucun candidat (null) : la France sans changement ; 'vide' : page blanche
const pilotDef = P => { const p = { from: {} }; E.PILOT.forEach(k => { p[k.id] = k.abs ? P[k.abs] : k.def; p.from[k.id] = 2028; }); return p; };
// Valeurs de départ des réglages : celles du modèle, plus la lecture de l'économie gardée depuis « Comparer »
const D0 = Object.assign(E.defaultParams(), { demLed: REGLAGES.l });
const S = { base: FRISE.blanche ? 'vide' : (ORIG[FRISE.choisi] ? FRISE.choisi : null), mesures: [], P: Object.assign({}, D0), eff: REGLAGES.e, shocks: E.SHOCKS.filter(s => !s.custom).map(s => ({ id: s.id, on: false, level: 1, year: 2029, opt: 0 })), an: 2032, vue: 'y', vueM: 2032, sel: 'conso', rouages: false };
S.pilot = pilotDef(S.P);
const M = MULTIPLICATEUR; S.mult = M.DEFAUT; S.mesure = null; // multiplicateur de la dépense publique choisi, et multiplicateurs mesurés
const multReglages = m => { S.mult = m; Object.assign(S.P, M.versReglages(m)); };
const multDefaut = () => { S.mult = M.DEFAUT; ['kappa', 'kappaS', 'evict', 'evictD'].forEach(k => S.P[k] = D0[k] || 0); };
const PRM = {}; E.PARAMS.forEach(p => PRM[p.id] = p);
function charger(id) { S.base = id; S.mesures = !ORIG[id] ? [] : clone(ORIG[id].measures).map((m, i) => Object.assign(m, { _i: i })); let r = ''; S.mesures.forEach(m => { if (m.sec) r = m.sec; m._rub = r; }); }
charger(S.base);
const nomBase = () => S.base === 'vide' ? 'Votre programme' : S.base ? F.QUI[S.base].nom : 'Sans changement';
const modifs = () => S.mesures.filter(m => m._ajout || m.off || (ORIG[S.base] && m.lever && ORIG[S.base].measures[m._i] && ORIG[S.base].measures[m._i].value !== m.value)).length;
const chocs = () => S.shocks.filter(s => s.on);
const MULT_K = ['kappa', 'kappaS', 'evict', 'evictD']; // réglés ensemble par le curseur du multiplicateur : comptent pour un
const reglages = () => Object.keys(D0).filter(k => MULT_K.indexOf(k) < 0 && Math.abs(S.P[k] - D0[k]) > 1e-9).length + (Math.abs(S.mult - M.DEFAUT) > 1e-6 ? 1 : 0);

let RES = {};
function calc() {
  // S.eff : efficacité des mesures gardée depuis « Comparer » (0 : comme annoncé)
  const P = CALCUL.doserReglages(S.P, S.eff), B = E.baseline(P), sh = chocs(), pil = S.pilot;
  const run = prog => E.simulate(P, B, E.buildImpulses(P, B, prog && { measures: CALCUL.doserMesures(prog.measures, S.eff) }, sh, pil, CALCUL.scenario(S.eff)), {});
  RES = { vous: run({ measures: S.mesures }), origine: ORIG[S.base] ? run(ORIG[S.base]) : null, sans: run(null) };
  ids.forEach(i => FRISE.marquer(i, i === S.base && modifs() > 0)); // marque « modifié » sur le portrait de la frise
  const cle = JSON.stringify(P); // ne dépend que des réglages : inutile de mesurer de nouveau quand seul le programme change
  if (S.mesureCle !== cle) { S.mesureCle = cle; S.mesure = M.mesurer(E, P); } // ce que rapporte 1 € de dépense publique ou de transfert, avec les réglages en cours
  if (vue === 'machine') machine(); else if (vue === 'programme' || vue === 'fiction') resultats();
  if (typeof REPERES !== 'undefined') Object.keys(REPERES).forEach(k => majRep(k, S.P[k]));
}

/* ================= La machine ================= */
const NOEUDS = {
  mar: { x: 30, y: 30, w: 210, h: 92, t: 'Marchés et BCE', s: 'prêteurs, banques, taux' },
  apu: { x: 400, y: 30, w: 270, h: 92, t: 'Administrations', s: 'État, collectivités, Sécurité sociale' },
  men: { x: 30, y: 300, w: 270, h: 112, t: 'Ménages', s: '31 millions de foyers, en dix dixièmes' },
  ent: { x: 690, y: 300, w: 270, h: 112, t: 'Entreprises', s: 'grandes, ETI, PME, TPE' },
  rdm: { x: 690, y: 530, w: 270, h: 80, t: 'Reste du monde', s: 'clients et fournisseurs' }
};
const FLUX = [
  { k: 'emprunt', nom: 'Emprunts (déficit)', d: 'M240 56 L400 56', lx: 320, ly: 18, ta: 'middle', tag: () => 'dette → taux : ' + F.fmt(S.P.sDebt, 3) },
  { k: 'interets', nom: 'Intérêts de la dette', d: 'M400 98 L240 98', lx: 320, ly: 128, ta: 'middle', tag: () => 'inflation → taux : ' + F.fmt(S.P.fisher * 100, 0) + ' %' },
  { k: 'epargne', nom: 'Épargne', d: 'M60 300 L60 122', lx: 72, ly: 158, ta: 'start', tag: () => 'précaution ' + F.fmt(S.P.precaution, 2) },
  { k: 'impM', nom: 'Impôts des ménages', d: 'M150 300 L410 122', lx: 236, ly: 238, ta: 'end', tag: 'revenu déclaré : élasticité 1,5' },
  { k: 'presta', nom: 'Prestations et salaires publics', d: 'M460 122 L200 300', lx: 392, ly: 178, ta: 'start', tag: 'indexées : pensions 100 %, aides 90 %' },
  { k: 'impE', nom: 'Impôts des entreprises', d: 'M850 300 L620 122', lx: 776, ly: 238, ta: 'start', tag: 'sociétés : élasticité 1,6' },
  { k: 'commandes', nom: 'Commandes et aides publiques', d: 'M570 122 L800 300', lx: 720, ly: 250, ta: 'end', tag: () => 'éviction ' + F.fmt(S.P.evict, 2) + ' (lecture offre)' },
  { k: 'conso', nom: 'Consommation', d: 'M300 336 L690 336', lx: 495, ly: 296, ta: 'middle', tag: 'chaque dixième dépense de 98 % à 28 % · multiplicateur 1,3' },
  { k: 'revenus', nom: 'Salaires et revenus', d: 'M690 384 L300 384', lx: 495, ly: 414, ta: 'middle', tag: () => 'part des salaires 66 % · Phillips ' + F.fmt(S.P.phil, 2) },
  { k: 'importations', nom: 'Importations', d: 'M770 412 L770 530', lx: 758, ly: 458, ta: 'end', tag: () => F.fmt(S.P.mc * 100, 0) + ' % de la consommation' },
  { k: 'exportations', nom: 'Exportations', d: 'M880 530 L880 412', lx: 892, ly: 458, ta: 'start', tag: () => 'sensibilité aux prix ' + F.fmt(S.P.epsX * 0.7, 2) + (S.P.xSec ? ' en moyenne' : '') }
];
const TEXTES = {
  conso: ['Ce que les ménages achètent aux entreprises.', "C'est le plus gros tuyau. Un ménage modeste dépense presque tout euro supplémentaire, un ménage aisé en épargne une grande part : donner 1 € aux premiers fait plus tourner la machine que donner 1 € aux seconds."],
  revenus: ['Ce que les entreprises versent aux ménages : salaires, revenus des indépendants, dividendes, intérêts.', "Ce tuyau dépend de l'activité et du partage entre salaires et profits."],
  impM: ["Impôt sur le revenu, CSG, TVA, taxes sur l'énergie et le patrimoine, cotisations salariales.", 'La TVA est payée par les ménages quand ils consomment : elle grossit quand la consommation grossit.'],
  presta: ['Pensions, allocations, remboursements de soins, et salaires des agents publics.', "C'est le principal canal par lequel l'État soutient le revenu des ménages modestes."],
  impE: ['Impôt sur les sociétés, impôts de production, cotisations patronales.', 'Baisser ces impôts laisse plus de marge aux entreprises, qui investissent ou embauchent, mais seulement en partie et avec retard.'],
  commandes: ["Achats de l'État aux entreprises, investissement public, aides et subventions.", "Quand l'État commande, les entreprises produisent tout de suite : c'est le canal le plus direct de la dépense publique vers l'activité."],
  importations: ["Ce que la France achète à l'étranger.", 'Une fuite du circuit : chaque euro dépensé en produits importés fait travailler une entreprise étrangère.'],
  exportations: ["Ce que l'étranger achète aux entreprises françaises.", "Dépend de la demande mondiale et des prix français par rapport à ceux des concurrents. Tous les secteurs ne réagissent pas pareil : le luxe et l'aéronautique, qui se vendent sur leur marque ou leur technologie, perdent peu quand nos prix montent ; l'agriculture et l'énergie, vendues aux prix mondiaux, perdent davantage."],
  emprunt: ['Ce que les administrations empruntent chaque année : le déficit.', "Il s'ajoute à la dette. Plus la dette monte, plus les prêteurs demandent un taux élevé."],
  interets: ['Ce que les administrations paient aux prêteurs.', "Plus de la moitié de la dette de l'État est détenue à l'étranger : une partie de ces intérêts sort du pays."],
  epargne: ['Ce que les ménages mettent de côté, une fois consommé et payé leur logement.', 'Quand les ménages ont peur, ils épargnent plus et le tuyau de la consommation rétrécit.'],
  men: ['Les ménages, du plus modeste au plus aisé.', "Barres : écart de pouvoir d'achat de chaque dixième avec une France sans programme."],
  ent: ['Les entreprises de toutes tailles.', "Le taux de marge dit ce qu'il leur reste pour investir après salaires et impôts sur la production."],
  apu: ["L'État, les collectivités et la Sécurité sociale.", "Le solde dit s'ils dépensent plus qu'ils n'encaissent (négatif) ou moins."],
  mar: ["Les prêteurs de l'État, les banques et la Banque centrale européenne.", 'Le taux à dix ans de la France dépend du taux de la BCE, de l\'inflation et de la confiance dans la dette.'],
  rdm: ['Les pays avec lesquels la France échange.', 'Balance commerciale : exportations moins importations, en % du PIB.']
};
const REGLES = { conso: 'Propension à consommer de chaque dixième, coefficient multiplicateur', revenus: 'Part des salaires, courbe de Phillips, SMIC', impM: 'Rendement des impôts, élasticité du revenu déclaré', presta: 'Indexation des pensions et prestations sur les prix', impE: "Élasticité de l'impôt sur les sociétés, effet emploi des baisses de cotisations", commandes: "Multiplicateur de la dépense publique, éviction en lecture offre", importations: "Contenu en importations de la consommation et de l'investissement", exportations: 'Demande mondiale, sensibilité aux prix : 1 % de hausse des prix en France fait perdre 0,49 % des exportations (0,7 pour 1 % de hausse des prix à l’export, qui suivent à 70 %) ; une par secteur', emprunt: "Sensibilité de l'écart de taux à la dette", interets: "Refinancement de 13 % de la dette par an, transmission de l'inflation aux taux", epargne: 'Épargne de précaution', men: 'Clés de répartition par dixième (Insee)', ent: 'Quatre tailles, seize secteurs', apu: 'Règles européennes : alerte au-delà de 3 % de déficit', mar: "Taux BCE piloté, écart de taux avec l'Allemagne", rdm: 'Partenaires : Allemagne, Italie, Espagne, États-Unis, Chine' };
function idx(arr, k) { let v = 1; for (let s = 1; s <= k; s++) v *= 1 + arr[s] / 100; return v; }
function flux(R) {
  const k = F.A.indexOf(S.vueM), G = R.gdpN[k], G0 = R.gdpN[0], P = G / (G0 * idx(R.gdpG, k)), r = R.recI, d = R.depN;
  return { conso: 0.526 * G0 * idx(R.cG, k) * P, revenus: G * (0.305 * R.wsh[k] / 66.3 + 0.175),
    impM: r.ir[k] + r.csg[k] + r.tva[k] + r.acc[k] + r.cap[k] + 0.35 * r.cot[k], presta: d.presta[k] + d.salaires[k],
    impE: r.is[k] + r.prod[k] + 0.65 * r.cot[k] + r.autres[k], commandes: d.fonct[k] + d.invest[k] + d.subv[k],
    importations: 0.353 * G0 * idx(R.mG, k) * P, exportations: 0.339 * G0 * idx(R.xG, k) * P,
    emprunt: Math.max(0, R.depMd[k] - R.recMd[k]), interets: d.interets[k], epargne: Math.max(0, R.sfHh[k] / 100 * G) };
}
const ep = v => Math.max(1.5, Math.min(10, Math.sqrt(v) * 0.26));
const el = (tag, at, par) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; };
const REPERES = { phil: [
  { v: 0.2, nom: 'Faible', src: "Zone euro, 2013-2019 : le chômage recule de 4,3 points et la hausse des salaires n'accélère que de 0,8 point (calcul à partir des chiffres de la Banque de France)" },
  { v: 0.35, nom: 'Central', src: 'FMI : 0,3 à 0,4 point par point de chômage, dans plusieurs pays dont la France' },
  { v: 1, nom: 'Fort', src: "Insee, France 1975-2018 : 0,25 point par trimestre, soit environ 1 point par an" }],
  mpcScale: [{ v: 1, nom: 'Insee', src: "Insee : 1 % de pouvoir d'achat en plus donne 0,5 % de consommation en plus après un an, 0,8 % à long terme. Le modèle s'en approche avec ce réglage." }] };
const LIBRE = { phil: () => 'Valeur libre, entre 0 (les salaires ne réagissent pas) et 1,2.',
  mpcScale: () => S.mesure && S.mesure.conso ? `Avec ce réglage, 1 % de revenu en plus donne ${F.fmt(S.mesure.conso[0], 2)} % de consommation en plus après un an, ${F.fmt(S.mesure.conso[1], 2)} % après cinq ans (Insee : 0,5 et 0,8).` : '' };
const repHTML = (k, val) => { const r = REPERES[k]; if (!r) return ''; const on = r.find(x => Math.abs(x.v - val) < 1e-9);
  return `<span class="reperes" data-rk="${k}" role="group" aria-label="Repères">${r.map(x => `<button type="button" data-rv="${x.v}" aria-pressed="${x === on}">${x.nom} ${F.fmt(x.v, x.v < 1 ? 2 : 0)}</button>`).join('')}</span><span class="reperes-l" data-rl="${k}">${on ? on.src : LIBRE[k]()}</span>`; };
const majRep = (k, val, racine) => { const z = (racine || document).querySelector('[data-rk="' + k + '"]'); if (!z) return; const r = REPERES[k], on = r.find(x => Math.abs(x.v - val) < 1e-9);
  z.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', on ? Math.abs(+b.dataset.rv - on.v) < 1e-9 : false));
  const l = (racine || document).querySelector('[data-rl="' + k + '"]'); if (l) l.textContent = on ? on.src : LIBRE[k](); };
const NOTE_P = { nrShare: "N'agit qu'en cas de crise (attaque des marchés) : sans crise, il ne change pas les résultats.", enPot: "N'agit qu'en cas de crise de l'énergie : sans crise, il ne change pas les résultats.", pessYield: "Quand les mesures marchent comme annoncé, n'agit que sur le bas de la fourchette. Agit sur tous les résultats si vous avez conservé, depuis « Comparer », des mesures qui marchent moins bien que prévu.", optYield: "Quand les mesures marchent comme annoncé, n'agit que sur le haut de la fourchette. Agit sur tous les résultats si vous avez conservé, depuis « Comparer », des mesures qui marchent mieux que prévu." };
const CURS = [['mult', 'Multiplicateur de la dépense publique', "Ce que rapporte en PIB, la première année, 1 € de dépense publique en plus"], ['mpcScale', 'Propension à consommer', 'Part de chaque euro gagné que les ménages dépensent'], ['mc', 'Contenu en importations', "Part de la consommation achetée à l'étranger"], ['nairu', 'Chômage structurel (%)', "La France sans programme y converge ; son emploi, sa production et ses comptes publics suivent"], ['phil', 'Réaction des salaires au chômage (courbe de Phillips)', "Points de hausse de salaire en plus sur un an, pour chaque point de chômage sous son niveau structurel. C'est ce qui fait payer une surchauffe."], ['margePrix', 'Hausses de salaires payées par les marges', "Plus le réglage est haut, plus les entreprises prennent les hausses de salaires sur leurs marges au lieu de monter leurs prix. À 0,3, elles en paient 40 à 50 % en pratique, car les prix ne suivent jamais tout à fait. Les économistes ne sont pas d'accord : les fourchettes le font varier de 0 à 0,6"], ['demLed', 'Lecture du long terme', "0 : l'offre décide · 1 : la demande décide"]];
const fmtP = k => k === 'mult' ? F.fmt(S.mult, 2) : F.fmt(S.P[k], PRM[k].step < 1 ? 2 : 0);
const bornes = k => k === 'mult' ? { min: M.MIN, max: M.MAX, step: 0.05 } : PRM[k];
function machine() {
  $('#m-qui').textContent = S.base === 'vide' ? 'Votre programme' : S.base ? F.nomComplet(S.base) : 'Aucun : France sans changement';
  $('#m-an').innerHTML = [2028, 2030, 2032].map(a => `<button data-a="${a}" aria-pressed="${a === S.vueM}">${a}</button>`).join('') + `<button class="apres" data-a="2037" aria-pressed="${S.vueM === 2037}">Après le mandat, 2037</button>`;
  const nm = modifs(), nc = chocs().length, nr = reglages(), bits = [];
  if (nm) bits.push(nm + ' mesure' + (nm > 1 ? 's' : '') + ' changée' + (nm > 1 ? 's' : '')); if (nc) bits.push(nc + ' crise' + (nc > 1 ? 's' : '')); if (nr) bits.push(nr + ' réglage' + (nr > 1 ? 's' : '') + ' modifié' + (nr > 1 ? 's' : ''));
  if (S.vueM === 2037) bits.push('en 2037, une tendance, pas une prévision : les mesures exceptionnelles ne sont pas reconduites');
  if (!S.base) { $('#etat-note').hidden = false; $('#etat-note').textContent = 'Le schéma montre la France sans changement' + (bits.length ? ' (' + bits.join(', ') + ')' : '') + '. Choisissez un candidat en haut de page pour voir ce que son programme change dans la machine.'; }
  else { $('#etat-note').hidden = !bits.length; $('#etat-note').textContent = (nm || nc || nr ? 'Le schéma montre votre version : ' : 'Le schéma montre ') + bits.join(', ') + '.'; }
  $('#etabli').hidden = !S.rouages; $('#rouages').setAttribute('aria-pressed', S.rouages); $('#svg').classList.toggle('rouages', S.rouages);
  if (S.rouages) {
    if (!$('#curseurs').children.length) $('#curseurs').innerHTML = CURS.map(c => { const p = bornes(c[0]); return `<div class="curseur"><label for="c-${c[0]}">${c[1]}<output id="o-${c[0]}"></output></label><input type="range" id="c-${c[0]}" data-k="${c[0]}" min="${p.min}" max="${p.max}" step="${p.step}">${repHTML(c[0], S.P[c[0]])}<small>${c[2]}</small></div>`; }).join('');
    CURS.forEach(c => { $('#c-' + c[0]).value = c[0] === 'mult' ? S.mult : S.P[c[0]]; $('#o-' + c[0]).textContent = fmtP(c[0]); if (REPERES[c[0]]) majRep(c[0], S.P[c[0]], $('#curseurs')); });
    const i = F.A.indexOf(2032), V = RES.vous, R0 = RES.sans;
    $('#lecture').innerHTML = `<span>Avec ces réglages, 1 € de dépense publique rapporte<b>${F.fmt(S.mesure.depense, 2)} €</b> de PIB la 1<sup>re</sup> année ; 1 € de transfert aux ménages<b>${F.fmt(S.mesure.transfert, 2)} €</b></span><span class="l-an">En 2032 :</span><span>PIB<b>${F.spct(V.y[i])}</b>${F.iconeVal('y', V.y[i])}</span><span>chômage<b>${F.pct(V.u[i])}</b>${F.iconeVal('u', V.u[i], R0.u[i])}</span><span>dette<b>${F.pct(V.debt[i], 0)}</b>${F.iconeDette(V.debt, R0.debt[i], i)}</span><span>sans programme : chômage ${F.pct(R0.u[i])}, dette ${F.pct(R0.debt[i], 0)}</span>`;
  }
  dessiner(); ficheM(); mobile();
}
// ——— Sur téléphone : le plan en hauteur, puis un acteur à la fois ; partout : la visite pas à pas ———
const MMB = MACHINE_MOBILE, etroit = matchMedia('(max-width:760px)');
S.mob = 'plan'; S.mobOuvert = null; S.visite = false;
function donneesM() {
  const fp = flux(RES.vous), fr = flux(RES.sans), i = F.A.indexOf(S.vueM), V = RES.vous, R0 = RES.sans;
  const fl = Object.keys(MMB.META).map(k => { const v = fp[k], v0 = fr[k], dv = v - v0, net = Math.abs(dv / v0) < 0.02 || Math.abs(dv) < 2;
    return { k, nom: FLUX.find(f => f.k === k).nom, de: MMB.META[k][1], a: MMB.META[k][2], v, v0, dv, sens: net ? 0 : dv > 0 ? 1 : -1, vd: net ? null : F.signe(k, v, v0) }; });
  return { fl, ind: { men: { dec: V.dec.map(s => s[i]) }, ent: { v: V.margin[i], v0: R0.margin[i] }, apu: { v: -V.def[i], v0: -R0.def[i], vd: signeActeur('apu', V, R0, i) }, mar: { v: V.oat[i], v0: R0.oat[i], vd: signeActeur('mar', V, R0, i) }, rdm: { v: V.bal[i], v0: R0.bal[i], vd: signeActeur('rdm', V, R0, i) } } };
}
function ouvrirFeuille(k) { S.sel = k; ficheM($('#feuille-c')); $('#feuille').classList.add('ouverte'); $('#feuille-x').focus(); }
function fermerFeuille() { const dedans = $('#feuille').contains(document.activeElement); $('#feuille').classList.remove('ouverte'); const t = dedans && $('#mob-svg [data-k="' + S.sel + '"]'); if (t) t.focus({ preventScroll: true }); } // le focus revient au tuyau
$('#feuille-x').onclick = fermerFeuille;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#feuille').classList.contains('ouverte')) fermerFeuille(); });
function mobile() {
  $('#visite').hidden = !S.visite; $('#plan-m').hidden = S.visite; $('#pasapas').hidden = S.visite;
  if (S.visite) { if (!S.visiteObj) S.visiteObj = MMB.visite($('#visite'), donneesM(), { nom: nomBase, an: () => S.vueM, explorer: k => { S.visite = false; S.visiteObj = null; S.mob = k && MMB.ACTEURS[k] ? k : 'plan'; machine(); if (k && !MMB.ACTEURS[k]) ouvrirFeuille(k); $('#v-machine').scrollIntoView({ block: 'start' }); } });
    else S.visiteObj.maj(donneesM()); return; }
  if (!etroit.matches) return;
  const D = donneesM(), m = $('#mob');
  if (S.mob === 'plan') {
    m.innerHTML = '<p class="mob-aide">Toute la machine en un écran. En bleu, les tuyaux plus gros qu\'avec une France sans programme ; en rouge, plus petits. ✓ : bon signe pour l\'économie, ✗ : mauvais signe. Touchez un acteur pour voir ce qu\'il reçoit et ce qu\'il verse, ou un tuyau pour son explication.</p><svg id="mob-svg" role="group" aria-label="La machine France"></svg>';
    MMB.plan($('#mob-svg'), D, { sel: S.sel, clic: k => { if (MMB.ACTEURS[k]) { S.mob = k; S.sel = k; S.mobOuvert = null; mobile(); $('#mob-retour').focus({ preventScroll: true }); $('#mob').scrollIntoView({ block: 'start' }); } else { mobile(); ouvrirFeuille(k); } } });
  } else {
    const act = S.mob; S.sel = act;
    m.innerHTML = '<button class="mob-retour" id="mob-retour">← Toute la machine</button><svg class="mm-carte" id="mob-carte" role="group" aria-label="Choisir un acteur"></svg><div class="fiche" id="mob-fiche"></div>' + MMB.listes(D, act, S.mobOuvert, TEXTES);
    MMB.carte($('#mob-carte'), act, k => { S.mob = k; S.mobOuvert = null; mobile(); });
    ficheM($('#mob-fiche'));
    $('#mob-retour').onclick = () => { S.mob = 'plan'; mobile(); const t = $('#mob-svg [data-k="' + act + '"]'); if (t) t.focus({ preventScroll: true }); };
    m.querySelectorAll('.mm-flux').forEach(u => u.onclick = e => { const a = e.target.closest('[data-aller]'); if (a) { S.mob = a.dataset.aller; S.mobOuvert = null; mobile(); $('#mob').scrollIntoView({ block: 'start' }); return; }
      const b = e.target.closest('[data-k]'); if (!b) return; S.mobOuvert = S.mobOuvert === b.dataset.k ? null : b.dataset.k; mobile(); });
  }
}
etroit.addEventListener('change', () => { if (vue === 'machine') machine(); });
$('#pasapas').onclick = () => { S.visite = true; S.visiteObj = null; fermerFeuille(); mobile(); $('#visite').scrollIntoView({ block: 'start' }); };
function dessiner() {
  const svg = $('#svg'); svg.innerHTML = '';
  const defs = el('defs', {}, svg);
  [['w', '#E8EEFF'], ['b', '#8FB2FF'], ['r', '#FF5A4E']].forEach(c => { const m = el('marker', { id: 'fl-' + c[0], viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 3.2, markerHeight: 3.2, orient: 'auto-start-reverse', markerUnits: 'strokeWidth' }, defs); el('path', { d: 'M0 0 L10 5 L0 10 z', fill: c[1] }, m); });
  const fp = flux(RES.vous), fr = flux(RES.sans), g = el('g', {}, svg);
  FLUX.forEach(f => {
    const v = fp[f.k], v0 = fr[f.k], dv = v - v0, rel = v0 ? dv / v0 : 0;
    const col = Math.abs(rel) < 0.02 || Math.abs(dv) < 2 ? '#E8EEFF' : dv > 0 ? '#8FB2FF' : '#FF5A4E', mk = col === '#E8EEFF' ? 'w' : dv > 0 ? 'b' : 'r';
    const gg = el('g', { class: 'flux' + (S.sel === f.k ? ' sel' : ''), tabindex: 0, role: 'button', 'data-k': f.k }, g);
    el('path', { d: f.d, class: 'l', stroke: col, 'stroke-width': ep(v), 'marker-end': 'url(#fl-' + mk + ')' }, gg);
    el('path', { d: f.d, class: 'anim', stroke: '#0B1747', 'stroke-width': Math.max(1, ep(v) * 0.35) }, gg);
    el('text', { x: f.lx, y: f.ly, 'text-anchor': f.ta }, gg).textContent = f.nom;
    const t2 = el('text', { x: f.lx, y: f.ly + 15, class: 'd', 'text-anchor': f.ta }, gg);
    el('tspan', { fill: '#fff' }, t2).textContent = F.fmt(v, 0) + ' Md€';
    if (Math.abs(dv) >= 2) el('tspan', { fill: col }, t2).textContent = '  ' + (dv > 0 ? '+' : '−') + F.fmt(Math.abs(dv), 0);
    const vd = col === '#E8EEFF' ? null : F.signe(f.k, v, v0);
    if (vd && vd !== 'neutre') { const g2 = el('tspan', { class: 'vd-g', style: 'fill:var(--vd-' + vd + ')' }, t2); g2.textContent = ' ' + F.GLYPHE[vd]; el('title', {}, g2).textContent = F.VERDICTS[vd]; }
    el('text', { x: f.lx, y: f.ly + 30, class: 'tag', 'text-anchor': f.ta }, gg).textContent = f.k === 'conso' && S.mesure ? 'chaque dixième dépense de 98 % à 28 % · 1 € public → ' + F.fmt(S.mesure.depense, 2) + ' € de PIB' : (typeof f.tag === 'function' ? f.tag() : f.tag);
    gg.addEventListener('click', () => { S.sel = f.k; dessiner(); ficheM(); });
    gg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); S.sel = f.k; dessiner(); ficheM(); } });
  });
  Object.keys(NOEUDS).forEach(k => {
    const n = NOEUDS[k], gg = el('g', { class: 'noeud' + (S.sel === k ? ' sel' : ''), tabindex: 0, role: 'button', 'data-k': k }, svg);
    el('rect', { x: n.x, y: n.y, width: n.w, height: n.h, class: 'cadre' }, gg);
    el('text', { x: n.x + 14, y: n.y + 28, class: 't' }, gg).textContent = n.t;
    el('text', { x: n.x + 14, y: n.y + 47, class: 's' }, gg).textContent = n.s;
    const V = RES.vous, R0 = RES.sans, i = F.A.indexOf(S.vueM);
    if (k === 'men') { const v = V.dec.map(s => s[i]), m = Math.max(2, Math.max.apply(null, v.map(Math.abs))); v.forEach((x, d) => { const h = Math.abs(x) / m * 22, y0 = n.y + 84; el('rect', { x: n.x + 14 + d * 22, y: x >= 0 ? y0 - h : y0, width: 16, height: Math.max(1, h), fill: x >= 0 ? '#8FB2FF' : '#FF5A4E' }, gg); }); el('line', { x1: n.x + 12, x2: n.x + 232, y1: n.y + 84, y2: n.y + 84, stroke: 'rgba(232,238,255,.4)' }, gg); }
    else { const tx = el('text', { x: n.x + 14, y: n.y + 72, class: 's', style: 'fill:#fff;font-weight:600' }, gg);
      tx.textContent = { ent: 'marge ' + F.pct(V.margin[i]) + ' (' + F.pct(R0.margin[i]) + ')', apu: 'solde ' + F.pct(-V.def[i]) + ' du PIB (' + F.pct(-R0.def[i]) + ')', mar: 'taux à 10 ans ' + F.pct(V.oat[i]) + ' (' + F.pct(R0.oat[i]) + ')', rdm: 'balance ' + F.pct(V.bal[i]) + ' du PIB (' + F.pct(R0.bal[i]) + ')' }[k];
      const vd = signeActeur(k, V, R0, i);
      if (vd && vd !== 'neutre') { const g2 = el('tspan', { class: 'vd-g', style: 'fill:var(--vd-' + vd + ')' }, tx); g2.textContent = ' ' + F.GLYPHE[vd]; el('title', {}, g2).textContent = F.VERDICTS[vd]; } }
    gg.addEventListener('click', () => { S.sel = k; dessiner(); ficheM(); });
    gg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); S.sel = k; dessiner(); ficheM(); } });
  });
}
// verdict pour l'économie de l'indicateur d'un acteur ; clé de SIGNES utilisée
const CLE_ACTEUR = { men: 'dec', ent: 'margin', apu: 'solde', mar: 'oat', rdm: 'bal' };
function signeActeur(k, V, R0, i) {
  if (k === 'men' || k === 'ent') return 'neutre';
  if (k === 'apu') return F.signe('def', V.def[i], R0.def[i]);
  return F.signe(CLE_ACTEUR[k], V[k === 'mar' ? 'oat' : 'bal'][i], R0[k === 'mar' ? 'oat' : 'bal'][i]);
}
// paragraphe « bon ou mauvais signe » de la fiche ; sans écart notable, le pourquoi seul
function paraSigne(kS, vd) {
  const t = F.SIGNES[kS].t;
  if (!vd) return `<p class="vd-f"><span><b>Pour l'économie</b>Presque pas de différence ici. ${t}</span></p>`;
  return `<p class="vd-f">${F.icone(kS, vd, { span: true })}<span><b>${F.VERDICTS[vd]}</b>${t}</span></p>`;
}
function ficheM(cible) {
  cible = cible || $('#fiche');
  const T = TEXTES[S.sel], nomP = nomBase();
  let h;
  if (NOEUDS[S.sel]) { const i = F.A.indexOf(S.vueM), kS = S.sel === 'apu' ? 'solde' : CLE_ACTEUR[S.sel];
    h = `<h2>${NOEUDS[S.sel].t}</h2><p class="quoi">${T[0]}</p><p class="explique">${T[1]}</p>${paraSigne(kS, signeActeur(S.sel, RES.vous, RES.sans, i))}<div id="fg"></div>`; }
  else { const f = FLUX.find(x => x.k === S.sel), v = flux(RES.vous)[S.sel], v0 = flux(RES.sans)[S.sel], dv = v - v0;
    h = `<h2>${f.nom}</h2><p class="quoi">${T[0]}</p><div class="mesure"><div><b>${F.fmt(v, 0)}</b><span>Md€ en ${S.vueM}, ${nomP}</span></div><div><b>${F.fmt(v0, 0)}</b><span>Md€, sans programme</span></div></div>
      <p class="delta ${Math.abs(dv) < 2 ? '' : dv > 0 ? 'up' : 'down'}">${Math.abs(dv) < 2 ? 'Presque pas de différence' : (dv > 0 ? 'Plus gros de ' : 'Plus petit de ') + F.fmt(Math.abs(dv), 0) + ' Md€, soit ' + F.spct(dv / v0 * 100)}</p><p class="explique">${T[1]}</p>${paraSigne(S.sel, Math.abs(dv) < 2 || Math.abs(dv / v0) < 0.02 ? (F.SIGNES[S.sel].sens === 0 ? 'neutre' : null) : F.signe(S.sel, v, v0))}`; }
  cible.innerHTML = h + `<div class="regle"><b>Dans le modèle</b>${REGLES[S.sel]}</div>`;
  const fg = cible.querySelector('#fg, .fg');
  if (fg) { if (S.sel === 'men') F.dixiemes(fg, RES.vous.dec.map(s => s[F.A.indexOf(S.vueM)]), { hauteur: 190, euros: F.R.menages });
    else { const k = { ent: 'margin', apu: 'def', mar: 'oat', rdm: 'bal' }[S.sel]; F.courbes(fg, { series: [{ nom: nomP, data: RES.vous[k], role: 'focus' }, { nom: 'Sans programme', data: RES.sans[k], role: 'ref' }], unite: '%', hauteur: 190, etiquettes: false }); } }
}
$('#m-an').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.vueM = +b.dataset.a; machine(); };
$('#rouages').onclick = () => { S.rouages = !S.rouages; machine(); };
$('#curseurs').oninput = e => { const k = e.target.dataset.k; if (!k) return; if (k === 'mult') multReglages(+e.target.value); else S.P[k] = +e.target.value; $('#o-' + k).textContent = fmtP(k); if (REPERES[k]) majRep(k, S.P[k], $('#curseurs')); clearTimeout(S._t); S._t = setTimeout(calc, 40); };
$('#curseurs').onclick = e => { const b = e.target.closest('[data-rv]'); if (!b) return; const k = b.closest('[data-rk]').dataset.rk; S.P[k] = +b.dataset.rv; calc(); };
$('#raz-m').onclick = () => { CURS.forEach(c => { if (c[0] === 'mult') multDefaut(); else S.P[c[0]] = D0[c[0]]; }); calc(); };

/* ================= Résultats (changer le programme, economic fiction) ================= */
const RDB = E.D.dec.rdb, grp = (R, t, a, b) => { let n = 0, w = 0; for (let d = a; d < b; d++) { n += RDB[d] * R.dec[d][t]; w += RDB[d]; } return n / w; };
const LIGNES = [['y', 'Richesse produite, écart', v => F.spct(v)], ['u', 'Chômage', v => F.pct(v)], ['dE', 'Emplois, écart', v => Math.abs(v) < 5 ? '0' : (v >= 0 ? '+' : '−') + F.milliers(v)],
  ['def', 'Déficit public', v => F.pct(v)], ['debt', 'Dette publique', v => F.pct(v, 0)], ['infl', 'Inflation', v => F.pct(v)], ['b10', '10 % les plus modestes', v => F.spct(v)], ['h10', '10 % les plus aisés', v => F.spct(v)]];
const lit = (R, k, t) => k === 'b10' ? grp(R, t, 0, 1) : k === 'h10' ? grp(R, t, 9, 10) : R[k][t];
let resVu = false;
const majBarre = () => { const b = $('#barre-res'); if (b) b.hidden = !S.barre || resVu; };
if ('IntersectionObserver' in window) new IntersectionObserver(es => { resVu = es[0].isIntersecting; majBarre(); }, { threshold: 0.15 }).observe($('#res'));
function barreRes() {
  const b = $('#barre-res'), t = F.A.indexOf(S.an); if (!b || !RES.vous) return;
  const it = [['y', 'Richesse', v => F.spct(v)], ['u', 'Chômage', v => F.pct(v)], ['debt', 'Dette', v => F.pct(v, 0)]];
  b.innerHTML = it.map(x => `<span>${x[1]} ${S.an}<b>${x[2](lit(RES.vous, x[0], t))}</b>${RES.origine ? '<small>origine ' + x[2](lit(RES.origine, x[0], t)) + '</small>' : '<small>sans prog. ' + x[2](lit(RES.sans, x[0], t)) + '</small>'}</span>`).join('') + '<span class="fl" aria-hidden="true">↓</span>';
  b.onclick = () => $('#res').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function resultats() {
  barreRes();
  const t = F.A.indexOf(S.an), sh = chocs().map(s => E.SHOCKS.find(d => d.id === s.id).nom), al = RES.vous.alerts[t];
  $('#res').innerHTML = `<h2>Résultat</h2><div class="annees" id="r-an">${[2028, 2030, 2032].map(a => `<button data-a="${a}" aria-pressed="${a === S.an}">${a}</button>`).join('')}<button class="apres" data-a="2037" aria-pressed="${S.an === 2037}">Après le mandat, 2037</button></div>${S.an === 2037 ? '<p class="apres-note">2037 : une tendance, pas une prévision. Les mesures durables restent en place après le mandat ; les mesures exceptionnelles, comme un plan d\'investissement, ne sont pas reconduites.</p>' : ''}
    ${S.base ? '' : '<p class="apres-note">Aucun candidat choisi : la France sans changement. Choisissez un candidat en haut de page pour voir ce que change son programme.</p>'}
    <table class="kpi"><thead><tr><th></th><th><span class="sw" style="background:var(--bleu2)"></span>${S.base ? 'Votre version' : 'Sans changement'}</th>${RES.origine ? '<th><span class="sw" style="background:#a08534"></span>' + nomBase() + ', origine</th>' : ''}${S.base ? '<th><span class="sw" style="background:var(--fr-ref)"></span>Sans programme</th>' : ''}</tr></thead><tbody>
    ${LIGNES.map(l => `<tr><td>${l[1]}</td><td class="vous">${l[2](lit(RES.vous, l[0], t))}${S.base ? (l[0] === 'debt' ? F.iconeDette(RES.vous.debt, lit(RES.sans, 'debt', t), t) : F.iconeVal(l[0], lit(RES.vous, l[0], t), l[0] === 'y' || l[0] === 'dE' ? 0 : lit(RES.sans, l[0], t))) : ''}</td>${RES.origine ? '<td>' + l[2](lit(RES.origine, l[0], t)) + '</td>' : ''}${S.base ? '<td>' + l[2](lit(RES.sans, l[0], t)) + '</td>' : ''}</tr>`).join('')}</tbody></table>
    ${S.base ? F.legendeSignes().replace('Touchez une icône pour savoir pourquoi.', 'Les icônes comparent votre version à une France sans programme.') : ''}
    <select id="r-vue" aria-label="Courbe affichée">${[['y', 'Richesse produite, écart en %'], ['u', 'Chômage, %'], ['def', 'Déficit, % du PIB'], ['debt', 'Dette, % du PIB'], ['infl', 'Inflation, %']].map(o => `<option value="${o[0]}"${o[0] === S.vue ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>
    <div id="r-g"></div>
    ${al.length ? '<p class="alerte">' + al.map(x => x.txt.replace(/(\d)\.(\d)/g, '$1,$2')).join('<br>') + '</p>' : ''}
    ${sh.length ? '<p class="chocs-actifs">Crises en cours : ' + sh.join(', ') + '. Elles s\'appliquent aux trois colonnes.</p>' : ''}
    <a class="voir" href="#machine">Voir ce que ça change dans la machine</a>`;
  const ser = [{ nom: S.base ? 'Votre version' : 'Sans changement', data: RES.vous[S.vue], role: 'focus' }];
  if (RES.origine) ser.push({ nom: 'Origine', data: RES.origine[S.vue], role: 'autre', couleur: '#a08534' });
  if (S.base) ser.push({ nom: 'Sans programme', data: RES.sans[S.vue], role: 'ref' });
  F.courbes($('#r-g'), { series: ser, unite: '%', hauteur: 210, zero: S.vue === 'y', signe: S.vue === 'y', dec: S.vue === 'debt' ? 0 : 1 });
  $('#r-an').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.an = +b.dataset.a; resultats(); };
  $('#r-vue').onchange = e => { S.vue = e.target.value; resultats(); };
}

/* ================= Changer le programme ================= */
// Plage d'un montant : celle du levier, élargie si le programme d'origine va plus loin (cotisations d'Arthaud, Union européenne de Le Pen)
const plage = (l, m) => { const o = m && !m._ajout && ORIG[S.base] && ORIG[S.base].measures[m._i], v = o ? o.value : 0; return { min: Math.min(l.min, v), max: Math.max(l.max, v) }; };
const borner = (l, v, m) => { const p = plage(l, m); return Math.max(p.min, Math.min(p.max, v)); };
const nomAjout = (l, v) => l.nom + ' : ' + (v > 0 ? '+' : '') + fmtV(v) + ' ' + l.unit; // toujours le montant calculé, pas celui qui a été tapé
const fmtV = v => F.fmt(v, Math.abs(v) < 10 && v % 1 ? 2 : (v % 1 ? 1 : 0));
function ongletProgramme() {
  const rubs = []; S.mesures.forEach(m => { const r = m._ajout ? 'Vos mesures' : (m._rub || 'Mesures'); if (rubs.indexOf(r) < 0) rubs.push(r); });
  const ligne = (m, j) => {
    const lev = m.lever && E.LEV[m.lever], orig = !m._ajout && ORIG[S.base] && ORIG[S.base].measures[m._i];
    const nom = m.nom || (lev ? lev.nom : 'Mesure'), modif = orig && lev && orig.value !== m.value;
    const src = m._ajout ? '' : `<span class="src ${m.src || 'e'}">${m.src === 'c' ? 'chiffré par le candidat' : m.src === 'm' ? 'effet calculé par le modèle' : 'ordre de grandeur du modèle'}</span>`;
    const val = lev ? `<span class="val"><input type="number" data-j="${j}" value="${m.value}" step="${lev.step}" min="${plage(lev, m).min}" max="${plage(lev, m).max}" aria-label="Montant : ${nom}"> ${lev.unit} · ${m.start}</span>` : `<span class="val">${m.start || ''}</span>`;
    return `<div class="mes${m.off ? ' off' : ''}"><input type="checkbox" data-j="${j}" ${m.off ? '' : 'checked'} aria-label="${m.off ? 'Remettre' : 'Retirer'} : ${nom}"><span class="nom">${nom}${src}${m.flou ? '<span class="src e">sans mécanisme' + (m.flou < Math.abs(m.value) - 0.1 && lev.unit === 'Md€' ? ' (' + F.fmt(m.flou, 1) + ' Md€)' : '') + '</span>' : ''}${modif ? '<span class="modif">modifiée</span>' : ''}${m._ajout ? ' <button class="suppr" data-sup="' + j + '">supprimer</button>' : ''}</span>${val}</div>`;
  };
  // montant changé : seule sa ligne est mise à jour. Reconstruire toute la liste ferait perdre le clic en cours ailleurs (case, bouton).
  const marquerMesure = (el, m) => { if (m._ajout) el.querySelector('.nom').firstChild.nodeValue = m.nom; const o = !m._ajout && ORIG[S.base] && ORIG[S.base].measures[m._i], vu = el.querySelector('.modif'), modif = !!o && o.value !== m.value;
    if (modif && !vu) el.querySelector('.nom').insertAdjacentHTML('beforeend', '<span class="modif">modifiée</span>'); else if (!modif && vu) vu.remove(); };
  const groupes = [...new Set(E.LEVERS.map(l => l.g))];
  const depart = S.base === 'vide' ? 'Vous partez d\'une page blanche. Pour repartir du programme d\'un candidat, touchez son portrait en haut de page.'
    : S.base ? 'Vous partez du programme de <b>' + F.nomComplet(S.base) + '</b>, le candidat choisi en haut de page. Touchez un autre portrait pour changer de programme.'
    : 'Aucun candidat choisi : touchez un portrait en haut de page pour partir de son programme, ou partez d\'une page blanche pour composer le vôtre.';
  if (!S.base) { // France sans changement : rien à modifier tant qu'on n'a pas choisi de point de départ
    $('#travail').innerHTML = `<section class="panneau"><h2>Partir de</h2><p class="aide">${depart}</p>
      <div class="chips" id="bases"><button class="vide" data-b="vide" aria-pressed="false">Page blanche : créer votre programme</button></div></section>`;
    $('#bases').onclick = e => { if (e.target.closest('button')) pageBlanche(); };
    return;
  }
  $('#travail').innerHTML = `<section class="panneau"><h2>Partir de</h2><p class="aide">${depart}</p>
    <div class="chips" id="bases"><button class="vide" data-b="vide" aria-pressed="${S.base === 'vide'}">Page blanche : créer votre programme</button></div></section>
    <section class="panneau"><h2>${S.base === 'vide' ? 'Votre programme' : 'Les mesures'}</h2>
    <p class="aide">${S.base === 'vide' ? 'Ajoutez des mesures avec le formulaire ci-dessous. Le résultat se met à jour à chaque ajout.' : 'Décochez une mesure pour la retirer, changez un montant pour la modifier. Les mesures sans montant modifiable (barèmes, assiettes) se cochent ou se décochent.'}</p>
    ${S.mesures.length ? '<div class="barre-outils"><button id="tout-on">Tout cocher</button><button id="tout-off">Tout décocher</button>' + (S.base !== 'vide' ? '<button id="retour">Revenir au programme d\'origine</button>' : '') + '</div>' : ''}
    ${rubs.map(r => `<div class="rub"><h3>${r}</h3>${S.mesures.map((m, j) => ((m._ajout ? 'Vos mesures' : (m._rub || 'Mesures')) === r ? ligne(m, j) : '')).join('')}</div>`).join('')}
    <div class="rub"><h3>Ajouter une mesure</h3>
      <div class="ajout"><div><label for="a-lev">Levier</label><select id="a-lev">${groupes.map(g => `<optgroup label="${g}">${E.LEVERS.filter(l => l.g === g).map(l => `<option value="${l.id}">${l.nom}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <div><label for="a-val">Montant</label><input id="a-val" type="number"></div>
      <div><label for="a-deb">Départ</label><select id="a-deb">${[2027, 2028, 2029, 2030, 2031, 2032].map(a => `<option${a === 2028 ? ' selected' : ''}>${a}</option>`).join('')}</select></div>
      <div><label for="a-ramp">Montée en charge</label><select id="a-ramp">${[1, 2, 3, 4, 5].map(n => `<option value="${n}">${n} an${n > 1 ? 's' : ''}</option>`).join('')}</select></div>
      <button id="a-ok">Ajouter</button><p class="aide-l" id="a-aide"></p></div></div></section>`;
  const majAide = () => { const l = E.LEV[$('#a-lev').value]; $('#a-val').min = l.min; $('#a-val').max = l.max; $('#a-val').step = l.step; if (!$('#a-val').value) $('#a-val').value = l.step >= 1 ? 10 * l.step : l.step * 4; $('#a-aide').textContent = 'Unité : ' + l.unit + '. Plage : de ' + fmtV(l.min) + ' à ' + fmtV(l.max) + ". Un montant positif augmente le levier (plus d'impôt, plus de dépense…)."; };
  $('#a-lev').onchange = () => { $('#a-val').value = ''; majAide(); }; majAide();
  $('#a-ok').onclick = () => { const l = E.LEV[$('#a-lev').value], v = +$('#a-val').value; if (!v) { $('#a-aide').textContent = 'Indiquez un montant différent de zéro.'; return; }
    const retenu = borner(l, v); S.mesures.push({ lever: l.id, value: retenu, start: +$('#a-deb').value, ramp: +$('#a-ramp').value, nom: nomAjout(l, retenu), _ajout: 1 }); ongletProgramme(); calc(); };
  $('#bases').onclick = e => { if (e.target.closest('button') && S.base !== 'vide') pageBlanche(); };
  const tv = $('#travail');
  tv.onchange = e => { const j = e.target.dataset.j; if (j === undefined) return; const m = S.mesures[+j];
    if (e.target.type === 'checkbox') { m.off = !e.target.checked; e.target.closest('.mes').classList.toggle('off', m.off); }
    else { const l = E.LEV[m.lever]; m.value = borner(l, +e.target.value, m); if (m._ajout) m.nom = nomAjout(l, m.value); e.target.value = m.value; marquerMesure(e.target.closest('.mes'), m); }
    calc(); };
  tv.onclick = e => { const s = e.target.dataset.sup; if (s !== undefined) { S.mesures.splice(+s, 1); ongletProgramme(); calc(); if (!tv.querySelector(`[data-sup="${s}"]`)) ([...tv.querySelectorAll('[data-sup]')].pop() || $('#a-lev')).focus({ preventScroll: true }); } // dernière de la liste : le focus passe à la précédente, ou au choix d'une mesure
    if (e.target.id === 'tout-on' || e.target.id === 'tout-off') { S.mesures.forEach(m => m.off = e.target.id === 'tout-off'); ongletProgramme(); calc(); }
    if (e.target.id === 'retour') { charger(S.base); ongletProgramme(); calc(); } };
  tv.oninput = null;
}

/* ================= Economic fiction ================= */
function ongletFiction() {
  const groupes = E.SHOCK_GROUPS.filter(g => g !== 'Secteurs');
  const choc = s => { const d = E.SHOCKS.find(x => x.id === s.id);
    return `<div class="choc"><input type="checkbox" data-c="${s.id}" ${s.on ? 'checked' : ''} aria-label="${d.nom}"><span class="nom">${d.nom}</span><p class="desc">${d.desc.length > 180 ? d.desc.slice(0, d.desc.lastIndexOf(' ', 176)) + '…' : d.desc}</p>
      <div class="reg" ${s.on ? '' : 'hidden'}><span class="seg" data-c="${s.id}">${(d.lv || []).map((l, i) => `<button data-l="${i}" aria-pressed="${i === s.level}">${l}</button>`).join('')}</span>
      <select data-cy="${s.id}" aria-label="Année de la crise">${[2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034].map(a => `<option${a === s.year ? ' selected' : ''}>${a}</option>`).join('')}</select>
      ${d.opts ? `<select data-co="${s.id}" aria-label="Variante">${d.opts.map((o, i) => `<option value="${i}"${i === s.opt ? ' selected' : ''}>${o}</option>`).join('')}</select>` : ''}</div></div>`; };
  // les quatre réglages que règle le curseur « multiplicateur » ne sont pas montrés à part : les bouger casserait son calage (ils restent dans le simulateur complet)
  const visible = p => p.simple && MULT_K.indexOf(p.id) < 0;
  const pg = [...new Set(E.PARAMS.filter(visible).map(p => p.group))];
  const curseur = (id, lab, min, max, step, val, def, aide, pil) => `<div class="var"><label for="v-${id}">${lab}<output class="${Math.abs(val - def) > 1e-9 ? 'chg' : ''}">${F.fmt(val, step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0)}</output></label><input type="range" id="v-${id}" ${pil ? 'data-pil' : 'data-p'}="${id}" min="${min}" max="${max}" step="${step}" value="${val}">${REPERES[id] ? repHTML(id, val) : ''}${aide || NOTE_P[id] ? '<small>' + [REPERES[id] && aide ? aide.replace(/ Repères :.*$/, '') : aide, NOTE_P[id]].filter(Boolean).join(' ') + '</small>' : ''}</div>`;
  $('#travail').innerHTML = `<div class="cols2"><section class="panneau"><h2>Les crises</h2><p class="aide">Imaginez la crise. Chacune a trois intensités et une année ; elles se combinent. ${S.base ? `Elles s'appliquent au programme choisi (${S.base === 'vide' ? 'votre programme' : F.nomComplet(S.base)}) et à la France sans programme.` : 'Aucun candidat choisi : elles s\'appliquent à la France sans changement. Choisissez un candidat en haut de page pour voir comment son programme les encaisse.'}</p>
    ${groupes.map(g => { const l = S.shocks.filter(s => { const d = E.SHOCKS.find(x => x.id === s.id); return (d.g || SH_G[d.id]) === g; }); return l.length ? `<details class="grp" open><summary>${g}</summary>${l.map(choc).join('')}</details>` : ''; }).join('')}
    <div class="barre-outils"><button id="chocs-raz">Retirer toutes les crises</button></div></section>
    <section class="panneau"><h2>Les variables</h2><p class="aide">Les réglages du mode simple du modèle. Valeur par défaut en bleu, valeur changée en rouge.</p>
    <div class="var"><label for="v-mult">Multiplicateur de la dépense publique, la première année<output class="${Math.abs(S.mult - M.DEFAUT) > 1e-6 ? 'chg' : ''}">${F.fmt(S.mult, 2)}</output></label><input type="range" id="v-mult" data-mult min="${M.MIN}" max="${M.MAX}" step="0.05" value="${S.mult}"><small>De 0,4 (lecture du Haut Conseil des finances publiques : la dépense publique remplace surtout de la dépense privée) à 2,4 (lecture keynésienne en période de crise). Ce curseur règle ensemble le coefficient multiplicateur des deux lectures et l'éviction. <span id="f-mult-l">${S.mesure ? 'Avec vos réglages : 1 € de dépense publique rapporte ' + F.fmt(S.mesure.depense, 2) + ' € de PIB la première année, 1 € de transfert aux ménages ' + F.fmt(S.mesure.transfert, 2) + ' €.' : ''}</span></small></div>
    ${pg.map(g => `<details class="grp"${g === 'Demande' ? ' open' : ''}><summary>${g}</summary>${E.PARAMS.filter(p => visible(p) && p.group === g).map(p => curseur(p.id, p.label, p.min, p.max, p.step, S.P[p.id], D0[p.id], p.help)).join('')}</details>`).join('')}
    <details class="grp"><summary>Pilotage direct</summary>${E.PILOT.filter(k => !k.part).map(k => curseur(k.id, k.nom + ' (' + k.unit + ')', k.min, k.max, k.step, S.pilot[k.id], k.abs ? S.P[k.abs] : k.def, 'À partir de 2028', true)).join('')}</details>
    <div class="barre-outils"><button id="var-raz">Remettre les réglages d'origine</button></div></section></div>`;
  const tv = $('#travail');
  tv.onchange = e => { if (e.target.dataset.mult !== undefined) { ongletFiction(); $('#v-mult').focus(); return; }
    const c = e.target.dataset.c, cy = e.target.dataset.cy, co = e.target.dataset.co;
    if (c && e.target.type === 'checkbox') { const s = S.shocks.find(x => x.id === c); s.on = e.target.checked; e.target.closest('.choc').querySelector('.reg').hidden = !s.on; calc(); }
    if (cy) { S.shocks.find(x => x.id === cy).year = +e.target.value; calc(); }
    if (co) { S.shocks.find(x => x.id === co).opt = +e.target.value; calc(); } };
  tv.oninput = e => { if (e.target.dataset.mult !== undefined) { multReglages(+e.target.value); const o = e.target.closest('.var').querySelector('output'); o.textContent = F.fmt(S.mult, 2); o.classList.toggle('chg', Math.abs(S.mult - M.DEFAUT) > 1e-6); clearTimeout(S._t); S._t = setTimeout(() => { calc(); const l = $('#f-mult-l'); if (l) l.textContent = 'Avec vos réglages : 1 € de dépense publique rapporte ' + F.fmt(S.mesure.depense, 2) + ' € de PIB la première année, 1 € de transfert aux ménages ' + F.fmt(S.mesure.transfert, 2) + ' €.'; }, 60); return; }
    const p = e.target.dataset.p, pl = e.target.dataset.pil; if (p === undefined && pl === undefined) return; const v = +e.target.value;
    if (p !== undefined) S.P[p] = v; else S.pilot[pl] = v;
    if (p !== undefined && REPERES[p]) majRep(p, v, tv);
    const o = e.target.closest('.var').querySelector('output'), st = +e.target.step; o.textContent = F.fmt(v, st < 0.01 ? 3 : st < 0.1 ? 2 : st < 1 ? 1 : 0);
    const k = pl !== undefined && E.PILOT.find(x => x.id === pl), def = p !== undefined ? D0[p] : (k.abs ? S.P[k.abs] : k.def); o.classList.toggle('chg', Math.abs(v - def) > 1e-9);
    clearTimeout(S._t); S._t = setTimeout(calc, 60); };
  tv.onclick = e => { const rb = e.target.closest('[data-rv]'); if (rb) { const k = rb.closest('[data-rk]').dataset.rk; S.P[k] = +rb.dataset.rv; ongletFiction(); calc(); return; }
    const sg = e.target.closest('.seg'); if (sg && e.target.dataset.l !== undefined) { S.shocks.find(x => x.id === sg.dataset.c).level = +e.target.dataset.l; sg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); calc(); }
    if (e.target.id === 'chocs-raz') { S.shocks.forEach(s => s.on = false); ongletFiction(); calc(); }
    if (e.target.id === 'var-raz') { S.P = Object.assign({}, D0); S.pilot = pilotDef(S.P); S.mult = M.DEFAUT; ongletFiction(); calc(); } };
  }

/* ================= Comment on l'a construit ================= */
function coulisses() {
  $('#coulisses').innerHTML = `
  <h2>Fait par un journaliste, avec une IA</h2>
  <div class="ia"><p>Ce simulateur a été construit par un journaliste économique, sans équipe d'économistes ni de développeurs. Il n'aurait pas pu exister sans l'intelligence artificielle : il a été conçu et codé avec Claude, l'IA d'Anthropic.</p>
  <p>Le partage des rôles : le journaliste a posé les questions, fait les choix de modélisation et soulevé les objections, comme sur le long terme ou sur le multiplicateur. L'IA a proposé les calibrages et leurs sources, écrit le code, testé le modèle comme l'auraient fait des économistes de chaque bord, et corrigé ce qui ne tenait pas.</p></div>
  <p>Le résultat est un modèle néo-keynésien annuel de l'économie française. Il ne prédit pas l'avenir : il compare, toutes choses égales par ailleurs, une France qui applique un programme à une France qui prolonge le budget 2027 sans rien changer.</p>
  <h2>Les étapes</h2>
  <ol class="chrono">
    <li><time>10 novembre 2026</time><b>Première version</b>Un modèle annuel de 2026 à 2037 : ménages en dix dixièmes (actifs et retraités), quatre tailles d'entreprises et seize secteurs, l'État, les collectivités et la Sécurité sociale séparés, la BCE, les marchés et le commerce extérieur.</li>
    <li><time>14 novembre</time><b>Le site, et une lecture « à la Steve Keen »</b>Mise en ligne, mesures cochables, pouvoir d'achat par groupes de ménages. Ajout des soldes financiers par secteur, de la part des salaires, de la dette détenue à l'étranger et de la dette privée.</li>
    <li><time>16 novembre</time><b>Une objection de fond sur le long terme</b>Toutes les trajectoires revenaient au même point après 2030, comme si l'économie se stabilisait toute seule. Le modèle calcule désormais deux lectures, l'une tirée par l'offre, l'autre par la demande ; le résultat central est un troisième calcul, à mi-chemin entre les deux (ce n'est pas leur moyenne), et la fourchette va de l'une à l'autre.</li>
    <li><time>16 novembre, le soir</time><b>Premier banc d'essai</b>Le modèle a été testé « comme le ferait un économiste de chaque bord », avec des mesures extrêmes dans tous les sens. Huit défauts, huit corrections : multiplicateur réglable selon la lecture, taux qui réagissent en partie à l'inflation, temps de travail payé, limites de forme exponentielle (surchauffe, chômage plancher à 3 %, marchés plus nerveux au-delà de 120 % de dette).</li>
    <li><time>17 novembre</time><b>Second banc d'essai, face aux chiffrages de l'OFCE</b>Ce qui était trop beau a été recalé : effet des heures en plus étalé dans le temps, retraite, immigration, SMIC, pôle public bancaire, blocage des prix, droits de douane.</li>
    <li><time>16 au 21 novembre</time><b>Les programmes</b>Extrapolations des programmes d'Édouard Philippe, de David Lisnard et de Dominique de Villepin, à côté de ceux de La France insoumise et du Rassemblement national.</li>
    <li><time>1<sup>er</sup> décembre</time><b>De nouvelles crises</b>Rachats de dette par la BCE, bouclier contre les attaques des marchés, droits de douane américains et chinois, krach immobilier, crise bancaire, grand mouvement social, bulle de l'IA, guerre et paix en Europe.</li>
    <li><time>2 et 3 décembre</time><b>Données de départ mises à jour, et ce site</b>Une version pour le grand public, plus simple à l'entrée, avec toujours le modèle complet derrière.</li>
    <li><time>3 décembre</time><b>Banc d'essai des rouages</b>Chaque réglage poussé à ses extrêmes, pour tous les candidats. Deux défauts corrigés : le coefficient multiplicateur ne changeait presque rien (multiplier le curseur par huit faisait passer le multiplicateur réel de 0,87 à 1,16) ; il est remplacé par un curseur qui règle vraiment le multiplicateur de la dépense publique, de 0,4 à 2,4. Et le chômage structurel ne déplaçait que le chômage de la France sans programme : son emploi, sa production et ses comptes publics suivent désormais.</li>
    <li><time>3 décembre</time><b>Courbe de Phillips et horizon</b>La réaction des salaires au chômage reçoit trois repères tirés des données : 0,2 (zone euro 2013-2019), 0,35 (FMI, plusieurs pays dont la France), 1 (Insee, France 1975-2018). La valeur par défaut passe de 0,3 à 0,35, le milieu de la fourchette du FMI ; l'effet sur les résultats ne dépasse pas 0,1 point de PIB. Les chiffres clés s'arrêtent à 2032, la fin du mandat ; au-delà, les graphiques passent en pointillés : une tendance si les mesures restaient en place, pas une prévision.</li>
    <li><time>3 décembre</time><b>Exportations, secteur par secteur</b>Une seule sensibilité aux prix (0,7, l'estimation de l'Insee pour la France) traitait le luxe comme l'agriculture. Chaque secteur a désormais la sienne : faible pour le luxe (0,22), la défense (0,22) et l'aéronautique (0,29), forte pour l'énergie (1,45) et l'agriculture (0,95), dans l'ordre que donnent les études de l'Insee et du Conseil d'analyse économique. Les services restent à la moyenne, faute d'estimation fiable. Ces valeurs sont recalées pour que leur moyenne reste 0,7 : le total des exportations ne bouge presque pas, mais les secteurs gagnants et perdants changent. Les hausses de coût concentrées sur les bas salaires (Smic, cotisations) pèsent selon la part de salariés au Smic de chaque secteur (Insee).</li>
    <li><time>3 décembre</time><b>Téléphone et relecture</b>Le site passé page par page sur un écran de téléphone : onglets raccourcis, tableau des compromis à première colonne fixe, résultat toujours visible en bas d'écran quand on change un programme ou un réglage. Les phrases écrites automatiquement relues pour les cinq candidats, avec les mêmes formules pour tous. La propension à consommer est comparée en direct à l'estimation de l'Insee : 1 % de pouvoir d'achat en plus donne 0,5 % de consommation après un an et 0,8 % à long terme ; le modèle donne 0,55 et 0,8 avec le réglage par défaut.</li>
    <li><time>7 décembre</time><b>Raphaël Glucksmann</b>Son programme ajouté, à partir du premier livret de son programme 2027 (« Révolution écologique », 9 novembre 2026), de ses mesures de campagne, de son livre et du projet de Place publique. Il chiffre lui-même cinq mesures, dont 200 Md€ d'investissements publics sur le quinquennat et une contribution unique de 5 % sur les patrimoines de plus de 100 M€ ; le reste reçoit un ordre de grandeur, signalé comme tel.</li>
    <li><time>10 décembre</time><b>Nathalie Arthaud</b>Son programme ajouté, à partir de ses textes de 2026 (Lutte ouvrière ne publie ni programme de gouvernement ni chiffrage). Sa mesure chiffrée : aucun salaire sous 2 200 € nets. Plusieurs traductions sont des choix de la maquette, signalés dans la liste des mesures : plancher étendu aux pensions et aux allocations, interdiction des licenciements (85 % des suppressions de postes empêchées, sauf faillites), semaine de 32 heures, impôt sur les sociétés à 90 %, fin des aides aux entreprises. La réaction des marchés aux expropriations sans indemnité est comptée par défaut et signalée sur sa fiche. Deux leviers ajoutés au moteur (interdiction des licenciements, très forte hausse de l'impôt sur les sociétés), sans effet sur les autres candidats.</li>
    <li><time>10 décembre</time><b>Fabien Roussel</b>Son programme ajouté, à partir de ce qu'il a annoncé pour 2027 depuis juillet 2026 (il n'a pas encore publié de programme complet). Il chiffre lui-même plusieurs mesures, dont le SMIC à 2 200 € brut, +300 € nets pour les salaires sous 3 000 € et le point d'indice +30 % ; trois mesures de son programme de 2022 (32 heures, pension minimale, fin des exonérations de cotisations patronales) sont gardées et signalées. Deux leviers ajoutés au modèle : une hausse des salaires du privé décidée ou négociée, et des nationalisations payées en titres de dette, qui alourdissent la dette sans creuser le déficit.</li>
    <li><time>11 décembre</time><b>Bon ou mauvais signe ?</b>Le bleu et le rouge disaient seulement si un chiffre monte ou baisse, et une dette qui grossit s'affichait dans la même couleur qu'un emploi créé. Une petite icône dit désormais si c'est un bon signe pour l'économie (plus de richesse et d'emplois, moins de chômage, de déficit, de dette et d'intérêts, une inflation plus proche de 2 %) ou un mauvais signe. Le pouvoir d'achat des dixièmes, la part des salaires, les impôts, les prestations, les importations et l'épargne n'ont pas de verdict : ils disent qui gagne et qui perd, ou décrivent un choix. Leur icône explique à quoi ils servent. Au passage, l'« effet d'ensemble » des mesures sur la dette, le déficit, le chômage et l'inflation était mal calculé (le niveau au lieu de l'écart) : il est corrigé.</li>
    <li><time>17 décembre</time><b>Deux curseurs, et des fourchettes plus larges</b>La page « Comparer » s'ouvre sur le désaccord des économistes. On règle soi-même comment l'économie réagit (à l'offre ou à la demande) et si les mesures marchent comme annoncé ; les courbes des huit candidats, les classements et le tableau des compromis suivent. Chaque programme a été calculé pour 45 réglages ; la page relie ces points pendant que le curseur bouge, puis refait le calcul exact quand il s'arrête. Une case permet de garder ses réglages sur tout le site. Sur toutes les pages, la fourchette va désormais du plus bas au plus haut de ces 45 calculs. Avant, elle ne croisait jamais les deux hypothèses et elle était trop étroite. Corrigé au passage : cette page de coulisses disait que le résultat central était la moyenne des deux lectures, ce qui était faux.</li>
    <li><time>29 décembre</time><b>Le modèle contesté par six écoles</b>L'IA a relu le modèle en jouant six économistes d'écoles opposées, puis un juge. Ce n'est pas une relecture par de vrais économistes. Dix erreurs de calcul sont corrigées : cotisations des salaires publics qui ne revenaient dans aucune caisse, allègements du SMIC versés par l'État mais perdus avant les entreprises, salaires comptés à moitié dans les marges, importations trop faibles, agents publics oubliés par l'indexation des salaires, impôts découpés qui échappaient à leur plafond, dépenses figées pendant que les prix montaient, dividendes qui ne suivaient pas les profits, effets datés de travers, allocations comptées de deux façons. Cinq réglages changent aussi : la capacité de production suit moins vite l'activité, la productivité réagit à la durée du travail, à la baisse comme à la hausse, l'inflation française pèse moins sur les taux, travailler plus longtemps compte autant dans toutes les lectures, et la part des hausses de salaires payée par les marges devient un réglage à part. Les fourchettes la font varier : elles viennent désormais de 135 calculs par programme.</li>
    <li><time>30 décembre</time><b>Une reprise moins brusque</b>Dans la France sans changement, le chômage bondissait à 8,7 % en 2027 puis retombait aussitôt, et cette bosse se retrouvait chez tous les candidats. La croissance repartait trop vite, à 1,5 % dès 2028 : elle remonte maintenant peu à peu, et le chômage la suit avec retard. Il part de 8,5 % en 2027, le niveau que l'Insee attend à la mi-2027.</li>
    <li><time>30 décembre</time><b>Un curseur seulement budgétaire</b>Des mesures qui marchent moins bien que prévu ne changent plus que les comptes publics : recettes plus faibles, économies manquées, coûts plus élevés. Avant, le curseur aggravait aussi les effets sur le travail et l'investissement, et la nervosité des marchés. Les fourchettes de PIB sont donc plus étroites ; les résultats au milieu du curseur ne bougent pas. Une même règle dit aussi, pour tous les candidats, quelles mesures s'arrêtent avec le mandat.</li>
    <li><time>30 décembre</time><b>Le budget 2027 tel qu'il a été adopté</b>Le simulateur partait du projet de budget d'octobre. Il part maintenant du texte adopté le 18 décembre : croissance de 0,5 % en 2027, inflation de 2,4 %, déficit de 5 % du PIB, dette de 122 %. Une recette qui n'existe qu'en 2027 (3,3 Md€ pris sur les comptes oubliés) n'est plus prolongée ensuite. Les taux d'intérêt sont ceux de fin décembre 2026. En 2032, la dette baisse d'environ un point dans tous les scénarios ; les écarts entre candidats ne bougent presque pas. Ce budget augmente déjà les pensions comme les prix : la mesure de Nathalie Arthaud qui le prévoyait est donc retirée, pour ne pas la compter deux fois.</li>
  </ol>
  <h2>Les choix assumés</h2>
  <table><tbody>
    <tr><th>Famille de modèle</th><td>Néo-keynésien : la demande compte, à court terme et, dans une des deux lectures, à long terme. Dans les modèles néoclassiques, l'économie revient toujours d'elle-même à son équilibre : un économiste de cette école trouverait d'autres résultats, surtout à long terme.</td></tr>
    <tr><th>Multiplicateur</th><td>1 € de dépense publique fait environ 1 € de PIB la première année au résultat central (0,82 en lecture offre, 1,28 en lecture demande). L'OFCE donne 1 à 1,3 en bas de cycle.</td></tr>
    <tr><th>Capacité de production</th><td>Quand l'activité monte ou baisse durablement, ce que le pays peut produire suit peu à peu : 20 % de l'écart par an au milieu du curseur. Certains travaux trouvent un effet plus fort (Fatás et Summers, 2018), d'autres un effet presque nul.</td></tr>
    <tr><th>Après le mandat</th><td>Les mesures durables (impôts, salaires, retraites, postes, dépenses annoncées par an) restent en place après 2032. Les mesures exceptionnelles ne sont pas reconduites : plan d'investissement ou quantité fixés pour le mandat, aide de crise, impôt d'une seule année. Elles s'arrêtent à la date annoncée, sinon fin 2032. La règle est la même pour tous les candidats.</td></tr>
    <tr><th>Temps de travail</th><td>La productivité réagit dans les deux sens. Quand la durée du travail baisse, chacun produit plus par heure (moins de fatigue, travail réorganisé), ce qui rattrape environ la moitié des heures retirées. Quand elle augmente, environ la moitié des heures ajoutées se perd en fatigue. Plus la semaine est déjà courte, moins une baisse se rattrape. Passer de 35 à 32 heures (8,6 % en moins) fait ainsi baisser de 4,7 % ce que produit chaque salarié ; des embauches en compensent une partie. Repère : dans les entreprises passées tôt aux 35 heures, 10,2 % d'heures en moins ont donné 4,9 % de production par salarié en moins (Crépon, Leclair et Roux, 2004).</td></tr>
    <tr><th>Impôts sur les plus aisés</th><td>Au-delà de 20 Md€ d'impôts en plus sur les ménages les plus aisés, et de 15 Md€ sur les grandes entreprises, chaque milliard voté rapporte de moins en moins, jusqu'à 50 et 40 Md€ au plus. Les impôts d'un programme qui visent les mêmes contribuables sont additionnés, sauf un nouveau barème complet de l'impôt sur le revenu, calculé à part. Ces seuils sont un choix du simulateur : aucune étude ne les donne tels quels.</td></tr>
    <tr><th>Courbe de Phillips</th><td>Faible (pente 0,35) : son fondement empirique est jugé fragile.</td></tr>
    <tr><th>Chiffrages</th><td>Toujours ceux du candidat quand ils existent, encadrés par un rendement plus faible (−25 %) et plus fort (+10 %). Ce que le candidat ne chiffre pas reçoit un ordre de grandeur, signalé comme tel.</td></tr>
    <tr><th>Promesses vagues</th><td>Chaque programme est supposé appliqué en entier et à temps. Quand un candidat annonce un total sans dire quelle règle change ni qui y perd, la somme est comptée quand même, et signalée « sans mécanisme » sur sa fiche et dans la liste des mesures. Même critère pour tous.</td></tr>
    <tr><th>Point de comparaison</th><td>Le budget 2027 adopté le 18 décembre 2026, prolongé à politique inchangée. Les mesures s'appliquent à partir de juillet 2027. Le déficit de 5 % du PIB en 2027 est l'objectif voté. Il pourrait atteindre 5,3 % : c'est notre estimation, à partir de la prévision de la Banque de France (5,4 %, faite avant les dernières mesures du budget). La dette de 2032 serait alors plus haute d'environ 2 points pour tous les candidats, sans changer leur effet sur le PIB ni sur le chômage. Pour 2028 et 2029, la croissance du simulateur (1,2 % puis 1,3 %) est proche de celle que prévoit la Banque de France (1,0 % puis 1,2 %).</td></tr>
  </tbody></table>
  <h2>Ce que le modèle ne sait pas faire</h2>
  <ul><li>Lire l'économie trimestre par trimestre, ou région par région.</li><li>Isoler le 1 % le plus riche : le dernier dixième n'est pas encore coupé en deux.</li><li>Prévoir un effet de confiance : un déficit plus faible fait un peu baisser le taux auquel l'État emprunte, selon une règle fixe, mais les ménages et les entreprises n'y réagissent pas d'avance.</li><li>Juger l'ouverture d'un marché à la concurrence, une réindustrialisation, les dégâts du climat ou un changement des règles du pays (propriété, Europe, Constitution).</li><li>Remplacer un chiffrage officiel : les programmes sont des extrapolations.</li></ul>
  <h2>Les vérifications</h2>
  <ul><li>Identité comptable exacte : dépenses moins recettes égalent le déficit.</li><li>Chaque réglage poussé à ses deux bornes, pour les huit programmes (2 560 calculs) : un seul cas s'emballe, la nervosité des marchés au maximum avec le programme de Nathalie Arthaud.</li><li>Une même crise a le même effet quelle que soit l'année où elle tombe ; une relance de deux ans ne laisse pas d'effet permanent.</li></ul>
  <h2>Aller au fond</h2>
  <p class="liens"><a class="bouton" href="https://ctronchon-prog.github.io/Simulateur-economie-France-/methode.html">La méthode complète et les sources</a><a class="bouton sec" href="https://ctronchon-prog.github.io/Simulateur-economie-France-/reglages.html">Les 148 réglages du mode expert</a><a class="bouton sec" href="https://github.com/ctronchon-prog/Simulateur-economie-France-">Le code du modèle</a></p>`;
}

/* ================= La frise des candidats décide du programme ================= */
function pageBlanche() { charger('vide'); FRISE.neutre(true); route(); }
REGLAGES.quandChange(() => { D0.demLed = S.P.demLed = REGLAGES.l; S.eff = REGLAGES.e; calc(); if (vue === 'fiction') ongletFiction(); });
FRISE.quandChange(id => { charger(ORIG[id] ? id : null); route(); });

/* ================= Navigation entre les vues ================= */
let vue = 'machine';
function route() {
  const h = location.hash.slice(1); vue = ['machine', 'programme', 'fiction', 'coulisses'].indexOf(h) >= 0 ? h : 'machine';
  document.querySelectorAll('.sous-nav a').forEach(a => { if (a.dataset.v === vue) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#v-machine').hidden = vue !== 'machine'; $('#v-atelier').hidden = vue !== 'programme' && vue !== 'fiction'; $('#v-coulisses').hidden = vue !== 'coulisses'; S.barre = vue === 'programme' || vue === 'fiction'; majBarre();
  if (vue === 'programme') ongletProgramme(); else if (vue === 'fiction') ongletFiction(); else if (vue === 'coulisses') coulisses();
  calc();
}
window.addEventListener('hashchange', route);
route();
}
