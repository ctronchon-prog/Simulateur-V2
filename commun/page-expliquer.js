/* Script de la page expliquer.html (« Expliquer »), à part pour que la page refuse tout code écrit dans le HTML (Content-Security-Policy). */
{
const F = FR, E = ENGINE, PROG = ESSAI.PROG, $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const plur = (n, un, des) => n + ' ' + (n > 1 ? des : un);

/* ================= Les réglages ================= */
const pilotDef = P => { const p = { from: {} }; E.PILOT.forEach(k => { p[k.id] = k.abs ? P[k.abs] : k.def; p.from[k.id] = 2028; }); return p; };
// Valeurs de départ des réglages : celles du modèle, plus la lecture de l'économie gardée depuis « Comparer »
const D0 = Object.assign(E.defaultParams(), { demLed: REGLAGES.l }), PIL0 = pilotDef(D0);
const S = { base: null, mesures: null, crises: [], P: Object.assign({}, D0), pilot: pilotDef(D0), eff: REGLAGES.e, vueM: 2032, sel: 'conso', rouages: false };
const M = MULTIPLICATEUR; S.mult = M.DEFAUT; S.mesure = null; // multiplicateur de la dépense publique choisi, et multiplicateurs mesurés
const MULT_K = ['kappa', 'kappaS', 'evict', 'evictD']; // réglés ensemble par le curseur du multiplicateur : comptent pour un
const multReglages = m => { S.mult = m; Object.assign(S.P, M.versReglages(m)); };
const multDefaut = () => { S.mult = M.DEFAUT; MULT_K.forEach(k => S.P[k] = D0[k] || 0); };
const PRM = {}; E.PARAMS.forEach(p => PRM[p.id] = p);
const autre = (v, d) => Math.abs(v - d) > 1e-9;
const reglages = () => Object.keys(D0).filter(k => MULT_K.indexOf(k) < 0 && autre(S.P[k], D0[k])).length + (Math.abs(S.mult - M.DEFAUT) > 1e-6 ? 1 : 0) + E.PILOT.filter(k => autre(S.pilot[k.id], PIL0[k.id])).length;

/* ================= Le programme montré =================
   Celui du candidat choisi dans la frise, ou la France sans changement (null).
   ?essai=crise, changer ou creer : l'essai que le visiteur a fait dans le labo (programme changé, programme composé, crises). */
let essai = new URLSearchParams(location.search).get('essai');
function quitterEssai() {
  essai = null; const u = new URL(location.href); u.searchParams.delete('essai'); history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  if (FRISE.blanche) FRISE.choisir(null, { silence: true });
}
function charger() {
  const c = ESSAI.crises(); S.base = FRISE.blanche ? 'vide' : FRISE.choisi;
  essai = essai === 'crise' && c.length ? 'crise' : S.base === 'vide' ? 'creer' : essai && ESSAI.changees(S.base) ? 'changer' : null;
  if (!essai) quitterEssai(); // rien à montrer : un candidat dont rien n'est changé, ou un mot inconnu dans l'adresse
  S.mesures = essai ? ESSAI.mesures(S.base) : S.base ? PROG[S.base].measures : null; S.crises = essai === 'crise' ? c : [];
}
const nomBase = () => S.base === 'vide' ? 'Votre programme' : S.base ? F.QUI[S.base].nom : 'Sans changement';
// À quoi la machine compare : une France sans programme ou, pour une crise, la même France sans la crise
const compare = () => { const m = ESSAI.mot(); return essai === 'crise' ? { avec: 'Avec ' + m, sans: 'Sans ' + m, france: 'la même France sans ' + m, titre: ("L'effet de " + m).replace('de les', 'des') }
  : { avec: nomBase(), sans: 'Sans programme', france: 'une France sans programme', titre: S.base === 'vide' ? 'Ce que change votre programme' : S.base ? 'Ce que change le programme ' + ESSAI.de(S.base) : 'Sans programme, rien ne change' }; };

let RES = {};
function calc() {
  // S.eff : efficacité des mesures gardée depuis « Comparer » (0 : comme annoncé)
  const P = CALCUL.doserReglages(S.P, S.eff), B = E.baseline(P);
  const run = (mesures, crises) => E.simulate(P, B, E.buildImpulses(P, B, mesures && { measures: CALCUL.doserMesures(mesures, S.eff) }, crises, S.pilot, CALCUL.scenario(S.eff)), {});
  RES = { vous: run(S.mesures, S.crises), sans: run(essai === 'crise' ? S.mesures : null, []) };
  Object.keys(PROG).forEach(i => FRISE.marquer(i, i === S.base && !!essai && ESSAI.changees(i) > 0)); // marque « modifié » sur le portrait de la frise
  const cle = JSON.stringify(P); // ne dépend que des réglages : inutile de mesurer de nouveau quand seul le programme change
  if (S.mesureCle !== cle) { S.mesureCle = cle; S.mesure = M.mesurer(E, P); } // ce que rapporte 1 € de dépense publique ou de transfert, avec les réglages en cours
  if (vue === 'machine') machine();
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
const majRep = k => { const v = S.P[k], z = $(`[data-rk="${k}"]`), on = REPERES[k].find(x => !autre(x.v, v)); z.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!on && +b.dataset.rv === on.v)); $(`[data-rl="${k}"]`).textContent = on ? on.src : LIBRE[k](); };
const NOTE_P = { nrShare: "N'agit qu'en cas de crise (attaque des marchés) : sans crise, il ne change pas les résultats.", enPot: "N'agit qu'en cas de crise de l'énergie : sans crise, il ne change pas les résultats.", pessYield: "Quand les mesures marchent comme annoncé, n'agit que sur le bas de la fourchette. Agit sur tous les résultats si vous avez conservé, depuis « Comparer », des mesures qui marchent moins bien que prévu.", optYield: "Quand les mesures marchent comme annoncé, n'agit que sur le haut de la fourchette. Agit sur tous les résultats si vous avez conservé, depuis « Comparer », des mesures qui marchent mieux que prévu." };
const CURS = [['mult', 'Multiplicateur de la dépense publique', "Ce que rapporte en PIB, la première année, 1 € de dépense publique en plus"], ['mpcScale', 'Propension à consommer', 'Part de chaque euro gagné que les ménages dépensent'], ['mc', 'Contenu en importations', "Part de la consommation achetée à l'étranger"], ['nairu', 'Chômage structurel (%)', "La France sans programme y converge ; son emploi, sa production et ses comptes publics suivent"], ['phil', 'Réaction des salaires au chômage (courbe de Phillips)', "Points de hausse de salaire en plus sur un an, pour chaque point de chômage sous son niveau structurel. C'est ce qui fait payer une surchauffe."], ['margePrix', 'Hausses de salaires payées par les marges', "Plus le réglage est haut, plus les entreprises prennent les hausses de salaires sur leurs marges au lieu de monter leurs prix. À 0,3, elles en paient 40 à 50 % en pratique, car les prix ne suivent jamais tout à fait. Les économistes ne sont pas d'accord : les fourchettes le font varier de 0 à 0,6"], ['demLed', 'Lecture du long terme', "0 : l'offre décide · 1 : la demande décide"]];
const bornes = k => k === 'mult' ? { min: M.MIN, max: M.MAX, step: 0.05 } : PRM[k];
// Tous les autres : le mode simple du modèle, sauf les quatre que règle le curseur du multiplicateur (les bouger casserait son calage), puis le pilotage direct
const PLUS = E.PARAMS.filter(p => p.simple && MULT_K.indexOf(p.id) < 0 && !CURS.some(c => c[0] === p.id));
const TOUS = [...new Set(PLUS.map(p => p.group))].map(g => [g, PLUS.filter(p => p.group === g).map(p => [p.id, p.label, [p.help, NOTE_P[p.id]].filter(Boolean).join(' '), p])])
  .concat([['Pilotage direct', E.PILOT.filter(k => !k.part).map(k => [k.id, `${k.nom} (${k.unit})`, 'À partir de 2028', k, 1])]]);
const curseur = (k, nom, note, b, pil) => `<div class="curseur"><label for="c-${k}">${nom}<output id="o-${k}"></output></label><input type="range" id="c-${k}" data-${pil ? 'pil' : 'k'}="${k}" min="${b.min}" max="${b.max}" step="${b.step}">${REPERES[k] ? repHTML(k, S.P[k]) : ''}${note ? `<small>${note}</small>` : ''}</div>`;
// valeur d'un curseur, telle que le modèle la lit ; et son affichage, en rouge si elle a été changée
const lu = c => c.dataset.pil ? S.pilot[c.dataset.pil] : c.dataset.k === 'mult' ? S.mult : S.P[c.dataset.k];
function montrer(c) { const o = $('#o-' + c.id.slice(2)), k = c.dataset.k, v = lu(c), pas = +c.step; o.textContent = F.fmt(v, pas < .01 ? 3 : pas < .1 || CURS.some(x => x[0] === k) ? 2 : pas < 1 ? 1 : 0);
  o.classList.toggle('chg', autre(v, c.dataset.pil ? PIL0[c.dataset.pil] : k === 'mult' ? M.DEFAUT : D0[k])); }
function machine() {
  $('#m-qui').textContent = S.base === 'vide' ? 'Votre programme' : S.base ? F.nomComplet(S.base) : 'Aucun : France sans changement';
  $('#m-an').innerHTML = [2028, 2030, 2032].map(a => `<button data-a="${a}" aria-pressed="${a === S.vueM}">${a}</button>`).join('') + `<button class="apres" data-a="2037" aria-pressed="${S.vueM === 2037}">Après le mandat, 2037</button>`;
  const nr = reglages(), bits = nr ? [plur(nr, 'réglage modifié', 'réglages modifiés')] : [], C = compare();
  $('#m-essai').hidden = !essai; $('#m-leg').textContent = 'plus gros ' + (essai === 'crise' ? 'que ' + C.sans.toLowerCase() : "qu'" + C.france);
  if (essai) {
    const n = S.base === 'vide' ? 0 : ESSAI.changees(S.base), avec = (n ? [plur(n, 'mesure changée', 'mesures changées')] : []).concat(essai === 'crise' ? ESSAI.mot() : []);
    $('#m-essai-t').innerHTML = `<b>Votre essai du labo :</b> ${S.base === 'vide' ? 'votre programme' + (ESSAI.taille() ? '' : ", vide pour l'instant") : S.base ? 'le programme ' + ESSAI.de(S.base) : 'la France sans changement'}${avec.length ? ', avec ' + avec.join(' et ') : ''}.${essai === 'crise' ? ` Le schéma compare avec ${C.france}.` : ''}`;
    $('#m-essai-r').href = 'labo.html' + (S.base === 'vide' ? '?p=vide' : S.base ? '?c=' + FRISE.slug(S.base) : '') + '#' + essai;
  }
  if (S.vueM === 2037) bits.push('en 2037, une tendance, pas une prévision : les mesures exceptionnelles ne sont pas reconduites');
  if (!S.base && !essai) { $('#etat-note').hidden = false; $('#etat-note').textContent = 'Le schéma montre la France sans changement' + (bits.length ? ' (' + bits.join(', ') + ')' : '') + '. Choisissez un candidat en haut de page pour voir ce que son programme change dans la machine.'; }
  else { $('#etat-note').hidden = !bits.length; $('#etat-note').textContent = (nr ? 'Le schéma montre votre version : ' : 'Le schéma montre ') + bits.join(', ') + '.'; }
  $('#etabli').hidden = !S.rouages; $('#rouages').setAttribute('aria-pressed', S.rouages); $('#svg').classList.toggle('rouages', S.rouages);
  if (S.rouages) {
    if (!$('#curseurs').children.length) { $('#curseurs').innerHTML = CURS.map(c => curseur(c[0], c[1], c[2], bornes(c[0]))).join('');
      $('#tous-l').innerHTML = TOUS.map(g => `<h3>${g[0]}</h3><div class="curseurs">${g[1].map(c => curseur(...c)).join('')}</div>`).join(''); }
    $('#etabli').querySelectorAll('input').forEach(c => { c.value = lu(c); montrer(c); }); Object.keys(REPERES).forEach(majRep);
    const i = F.A.indexOf(2032), V = RES.vous, R0 = RES.sans;
    $('#lecture').innerHTML = `<span>Avec ces réglages, 1 € de dépense publique rapporte<b>${F.fmt(S.mesure.depense, 2)} €</b> de PIB la 1<sup>re</sup> année ; 1 € de transfert aux ménages<b>${F.fmt(S.mesure.transfert, 2)} €</b></span><span class="l-an">En 2032 :</span><span>PIB<b>${F.spct(V.y[i])}</b>${F.iconeVal('y', V.y[i], R0.y[i])}</span><span>chômage<b>${F.pct(V.u[i])}</b>${F.iconeVal('u', V.u[i], R0.u[i])}</span><span>dette<b>${F.pct(V.debt[i], 0)}</b>${F.iconeDette(V.debt, R0.debt[i], i)}</span><span>${C.sans.toLowerCase()} : chômage ${F.pct(R0.u[i])}, dette ${F.pct(R0.debt[i], 0)}</span>`;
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
  return { fl, compare: compare(), ind: { men: { dec: V.dec.map((s, d) => s[i] - R0.dec[d][i]) }, ent: { v: V.margin[i], v0: R0.margin[i] }, apu: { v: -V.def[i], v0: -R0.def[i], vd: signeActeur('apu', V, R0, i) }, mar: { v: V.oat[i], v0: R0.oat[i], vd: signeActeur('mar', V, R0, i) }, rdm: { v: V.bal[i], v0: R0.bal[i], vd: signeActeur('rdm', V, R0, i) } } };
}
function ouvrirFeuille(k) { S.sel = k; ficheM($('#feuille-c')); $('#feuille').classList.add('ouverte'); $('#feuille-x').focus(); }
function fermerFeuille() { const dedans = $('#feuille').contains(document.activeElement); $('#feuille').classList.remove('ouverte'); const t = dedans && $('#mob-svg [data-k="' + S.sel + '"]'); if (t) t.focus({ preventScroll: true }); } // le focus revient au tuyau
$('#feuille-x').onclick = fermerFeuille;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#feuille').classList.contains('ouverte')) fermerFeuille(); });
function mobile() {
  $('#visite').hidden = !S.visite; $('#plan-m').hidden = S.visite; $('#pasapas').hidden = S.visite;
  if (S.visite) { if (!S.visiteObj) S.visiteObj = MMB.visite($('#visite'), donneesM(), { an: () => S.vueM, explorer: k => { S.visite = false; S.visiteObj = null; S.mob = k && MMB.ACTEURS[k] ? k : 'plan'; machine(); if (k && !MMB.ACTEURS[k]) ouvrirFeuille(k); $('#v-machine').scrollIntoView({ block: 'start' }); } });
    else S.visiteObj.maj(donneesM()); return; }
  if (!etroit.matches) return;
  const D = donneesM(), m = $('#mob');
  if (S.mob === 'plan') {
    m.innerHTML = '<p class="mob-aide">Toute la machine en un écran. En bleu, les tuyaux plus gros qu\'avec ' + D.compare.france + ' ; en rouge, plus petits. ✓ : bon signe pour l\'économie, ✗ : mauvais signe. Touchez un acteur pour voir ce qu\'il reçoit et ce qu\'il verse, ou un tuyau pour son explication.</p><svg id="mob-svg" role="group" aria-label="La machine France"></svg>';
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
  const T = TEXTES[S.sel], C = compare();
  let h;
  if (NOEUDS[S.sel]) { const i = F.A.indexOf(S.vueM), kS = S.sel === 'apu' ? 'solde' : CLE_ACTEUR[S.sel];
    h = `<h2>${NOEUDS[S.sel].t}</h2><p class="quoi">${T[0]}</p><p class="explique">${T[1].replace('une France sans programme', C.france)}</p>${paraSigne(kS, signeActeur(S.sel, RES.vous, RES.sans, i))}<div id="fg"></div>`; }
  else { const f = FLUX.find(x => x.k === S.sel), v = flux(RES.vous)[S.sel], v0 = flux(RES.sans)[S.sel], dv = v - v0;
    h = `<h2>${f.nom}</h2><p class="quoi">${T[0]}</p><div class="mesure"><div><b>${F.fmt(v, 0)}</b><span>Md€ en ${S.vueM}, ${essai === 'crise' ? C.avec.toLowerCase() : C.avec}</span></div><div><b>${F.fmt(v0, 0)}</b><span>Md€, ${C.sans.toLowerCase()}</span></div></div>
      <p class="delta ${Math.abs(dv) < 2 ? '' : dv > 0 ? 'up' : 'down'}">${Math.abs(dv) < 2 ? 'Presque pas de différence' : (dv > 0 ? 'Plus gros de ' : 'Plus petit de ') + F.fmt(Math.abs(dv), 0) + ' Md€, soit ' + F.spct(dv / v0 * 100)}</p><p class="explique">${T[1]}</p>${paraSigne(S.sel, Math.abs(dv) < 2 || Math.abs(dv / v0) < 0.02 ? (F.SIGNES[S.sel].sens === 0 ? 'neutre' : null) : F.signe(S.sel, v, v0))}`; }
  cible.innerHTML = h + `<div class="regle"><b>Dans le modèle</b>${REGLES[S.sel]}</div>`;
  const fg = cible.querySelector('#fg, .fg');
  if (fg) { if (S.sel === 'men') F.dixiemes(fg, donneesM().ind.men.dec, { hauteur: 190, euros: F.R.menages });
    else { const k = { ent: 'margin', apu: 'def', mar: 'oat', rdm: 'bal' }[S.sel]; F.courbes(fg, { series: [{ nom: C.avec, data: RES.vous[k], role: 'focus' }, { nom: C.sans, data: RES.sans[k], role: 'ref' }], unite: '%', hauteur: 190, etiquettes: false }); } }
}
$('#m-an').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.vueM = +b.dataset.a; machine(); };
$('#rouages').onclick = () => { S.rouages = !S.rouages; machine(); };
$('#etabli').oninput = e => { const c = e.target, v = +c.value; if (c.type !== 'range') return; if (c.dataset.pil) S.pilot[c.dataset.pil] = v; else if (c.dataset.k === 'mult') multReglages(v); else S.P[c.dataset.k] = v;
  montrer(c); if (REPERES[c.dataset.k]) majRep(c.dataset.k); clearTimeout(S._t); S._t = setTimeout(calc, 40); };
$('#curseurs').onclick = e => { const b = e.target.closest('[data-rv]'); if (!b) return; S.P[b.closest('[data-rk]').dataset.rk] = +b.dataset.rv; calc(); };
$('#raz-m').onclick = () => { S.P = Object.assign({}, D0); S.pilot = pilotDef(D0); multDefaut(); calc(); };
$('#m-essai-q').onclick = () => { quitterEssai(); charger(); calc(); $('#rouages').focus({ preventScroll: true }); };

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
    <li><time>2 janvier 2027</time><b>Dix candidats, des programmes relus, un calcul fait pour vous</b>Gabriel Attal et Éric Zemmour s'ajoutent. Les huit autres programmes sont relus : annonces de novembre et de décembre reprises, oublis corrigés. Une même règle pour tous : une mesure montrée dans « Pour vous » est aussi comptée pour le pays. « Pour vous » ne donne plus une moyenne, mais le calcul de votre foyer, mesure par mesure, avec ses sources. Une page compare l'école et l'hôpital. Corrigé au passage : quand une mesure sur l'immigration s'arrêtait, le modèle ramenait d'un coup la population à son niveau de départ ; ceux qui sont partis ou venus ne font plus le chemin inverse. Autre correction : quand un poste public disparaît, le modèle faisait baisser aussi les impôts des entreprises et les dividendes de l'État, alors qu'un agent n'en rapporte presque pas. Trois ans après, l'État garde donc 21 centimes par euro de postes supprimés, et non 10 ; créer des postes coûte un peu plus cher.</li>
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
  <ul><li>Identité comptable exacte : dépenses moins recettes égalent le déficit.</li><li>Chaque réglage poussé à ses deux bornes, pour les dix programmes (3 200 calculs) : un seul cas s'emballe, la nervosité des marchés au maximum avec le programme de Nathalie Arthaud.</li><li>Une même crise a le même effet quelle que soit l'année où elle tombe ; une relance de deux ans ne laisse pas d'effet permanent.</li></ul>
  <h2 id="ministere">Face au modèle du ministère de l'Économie</h2>
  <p>Le ministère teste son propre modèle, Mésange, avec des décisions simples. Nous avons fait passer les deux mêmes tests au modèle du site, réglé au milieu. L'ordre de grandeur est le même. Après cinq ans, le site compte un coût plus faible pour l'État que Mésange.</p>
  ${[['depense', 'Dépenser 1 point de PIB de plus par an', 'dépensé'], ['tva', 'Baisser la TVA de 1 point de PIB par an', 'rendu']].map(([id, t, mot]) => { const x = EURO.tresor[id], l = (n, v) => '<tr><td>' + n + '</td>' + v.map(y => '<td>' + y + '</td>').join('') + '</tr>', g = v => v.map(y => '+' + F.fmt(y, 1) + F.NB + '%'), c = v => v.map(y => y + F.NB + 'cts');
    return '<table class="tresor"><caption>' + t + '</caption><thead><tr><th scope="col"></th><th scope="col">1 an</th><th scope="col">2 ans</th><th scope="col">5 ans</th><th scope="col">10 ans</th></tr></thead><tbody><tr><th colspan="5" scope="colgroup">Effet sur le PIB</th></tr>' + l('Le site', g(x.site.pib)) + l('Le ministère', g(x.mesange.pib)) + '<tr><th colspan="5" scope="colgroup">Ce que coûte vraiment un euro ' + mot + '</th></tr>' + l('Le site', c(x.site.coute)) + l('Le ministère', c(x.mesange.coute)) + '</tbody></table>'; }).join('')}
  <p>Source : <a href="https://www.tresor.economie.gouv.fr/Articles/5b5cdeb3-3940-4a81-85f5-354a265c18fd/files/407979ec-b663-4f49-a5cc-34ab7920cd3b">Direction générale du Trésor, document de travail 2026/1, juillet 2026</a>. Le panier de dépenses suit la composition du document (investissement, salaires, achats, prestations). Le partage entre postes et salaires est notre hypothèse. Aucun des deux tests ne porte sur les seuls postes publics.</p>
  <h2>Aller au fond</h2>
  <p class="liens"><a class="bouton" href="https://ctronchon-prog.github.io/Simulateur-economie-France-/methode.html">La méthode complète et les sources (écrite avant le vote du budget)</a><a class="bouton sec" href="https://ctronchon-prog.github.io/Simulateur-economie-France-/reglages.html">Les 148 réglages du mode expert</a><a class="bouton sec" href="https://github.com/ctronchon-prog/Simulateur-economie-France-">Le code du modèle</a></p>`;
}

/* ================= La frise des candidats décide du programme ================= */
REGLAGES.quandChange(() => { D0.demLed = S.P.demLed = REGLAGES.l; S.eff = REGLAGES.e; calc(); });
FRISE.quandChange(() => { charger(); route(); });

/* ================= Navigation entre les vues ================= */
let vue = 'machine';
function route() {
  const h = location.hash.slice(1), labo = { programme: FRISE.blanche ? 'creer' : 'changer', fiction: 'crise' }[h];
  if (labo) { location.replace('labo.html' + location.search + '#' + labo); return; } // anciens liens : ces deux pages sont passées dans le labo
  vue = ['machine', 'euro', 'conseil', 'coulisses'].indexOf(h) >= 0 ? h : h === 'ministere' ? 'coulisses' : 'machine';
  FRISE.montrer(vue !== 'euro'); // « Où passe un euro ? » ne parle d'aucun candidat : les visages s'effacent
  document.querySelectorAll('.sous-nav a').forEach(a => { if (a.dataset.v === vue) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  ['machine', 'euro', 'conseil', 'coulisses'].forEach(v => $('#v-' + v).hidden = v !== vue); if (vue !== 'conseil') $('#ec-barre').hidden = true;
  if (vue === 'coulisses') coulisses(); else if (vue === 'conseil') CONSEIL.montrer(); else if (vue === 'euro') EURO_VUE.montrer();
  calc();
}
const versTableau = () => { if (location.hash === '#ministere') $('#ministere').scrollIntoView({ block: 'start', behavior: 'instant' }); return location.hash === '#ministere'; };
window.addEventListener('hashchange', () => { route(); if (versTableau()) return; const n = $('.sous-nav'), a = n.querySelector('[aria-current]');
  if (n.getBoundingClientRect().bottom < 0 || vue === 'euro') { n.scrollIntoView({ block: 'start' }); a.focus({ preventScroll: true }); } }); // lien suivi depuis le bas d'une vue : on arrive en haut de l'autre
charger(); route(); requestAnimationFrame(versTableau);
if (essai && vue === 'machine' || vue === 'euro') requestAnimationFrame(() => $('.sous-nav').scrollIntoView({ block: 'start', behavior: 'instant' })); // venu du labo, ou d'un lien vers l'euro : on arrive à la vue demandée, pas en haut de la page
}
