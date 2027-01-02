/* Le conseil des économistes (page « Expliquer ») : on touche une école, on lit ce qu'elle défend, on voit les huit programmes selon elle, en 2032.
   Les résultats des écoles viennent de commun/ecoles.js (généré par outils/precalculer-ecoles.js). Ceux du site viennent de commun/resultats.js,
   au milieu des deux curseurs : ce sont les mêmes que sur les autres pages.
   CONSEIL.montrer() : affiche la page ou la met à jour, selon le candidat choisi dans la frise. */
(function () {
'use strict';
const F = window.FR, D = window.ECOLES, R = F.R, $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const IDS = F.CANDIDATS.map(c => c.id), T = R.annees.indexOf(2032);

/* ---------- Les six écoles ----------
   Dans l'ordre voulu par Clément (31 décembre 2026) : de celle qui fait le plus confiance au marché à celle qui critique le plus le capitalisme.
   pourquoi : [endroit de la machine (clé de LIEUX), son nom, ce qu'en dit l'école] ; trois au plus, ceux qui pèsent le plus dans l'écart avec le site. */
const ECOLES = [
  { id: 'neoclassique', nom: 'Néoclassiques', les: 'les néoclassiques', devise: "Produire d'abord",
    idee: "Un pays vit de ce qu'il sait produire. Laissés libres, les marchés finissent par employer tous les bras et toutes les machines.",
    etat: "Il doit prélever peu et laisser les prix se fixer seuls. Un impôt sur le travail décourage de travailler.",
    salaires: "Ils suivent ce que chacun produit. Fixés trop haut, ils créent du chômage.",
    dette: "C'est un impôt remis à plus tard. Une relance payée à crédit ne dure pas.",
    reproche: "Croire que l'économie se remet toute seule, même après une grande crise.",
    figures: 'Léon Walras, Robert Lucas',
    pourquoi: [['revenus', 'Salaires', "Une hausse décidée par la loi passe en entier dans les prix. Le pays vend moins, en France comme à l'étranger."],
      ['epargne', 'Épargne', "Quand l'État s'endette, les ménages mettent de côté pour les impôts de demain. La relance s'efface."],
      ['impM', 'Impôts des ménages', "Avec plus d'impôts, on travaille un peu moins. Avec moins d'impôts, un peu plus."]] },
  { id: 'ordoliberal', nom: 'Ordolibéraux', les: 'les ordolibéraux', devise: 'Des règles claires',
    idee: "Un marché marche bien quand ses règles sont claires et les mêmes pour tous. L'État écrit ces règles, mais il ne joue pas la partie.",
    etat: "Il garantit la concurrence et des prix stables. Il n'aide pas une entreprise plutôt qu'une autre.",
    salaires: "Aux employeurs et aux salariés de les négocier. L'État n'intervient que pour éviter la misère.",
    dette: "Qui décide une dépense doit dire qui la paie.",
    reproche: "Des règles trop rigides peuvent aggraver une crise.",
    figures: 'Walter Eucken, Wilhelm Röpke',
    pourquoi: [['revenus', 'Salaires', "Une hausse fixée par la loi, et non négociée, passe surtout dans les prix."],
      ['commandes', 'Aides aux entreprises', "Elles font peu investir : beaucoup d'entreprises auraient investi sans elles."],
      ['apu', 'État', "Des économies annoncées sans dire comment ne sont comptées qu'aux deux tiers. Elles freinent moins l'activité, mais allègent moins la dette."]] },
  { id: 'neokeynesien', nom: 'Néo-keynésiens', les: 'les néo-keynésiens', devise: 'Relancer, puis se retirer',
    idee: "À court terme, l'activité dépend de ce que les gens dépensent. À long terme, de ce que le pays sait produire. Le modèle du site vient de cette famille.",
    etat: "Il relance quand l'activité cale, et se retire quand elle repart.",
    salaires: "Quand le chômage baisse, ils montent plus vite, et les prix suivent.",
    dette: "Utile pendant une crise, à réduire quand tout va bien.",
    reproche: "Trop dépensière pour les uns, trop proche du marché pour les autres.",
    figures: 'Paul Samuelson, James Tobin',
    note: "Le modèle du site est de la même famille : les résultats se ressemblent.",
    pourquoi: [['impE', 'Impôts des entreprises', "Des cotisations plus lourdes font un peu plus de chômage, des cotisations plus légères un peu moins."],
      ['revenus', 'Salaires', "Quand le chômage baisse, les salaires montent plus vite que dans le modèle du site."]] },
  { id: 'regulationniste', nom: 'Régulationnistes', les: 'les régulationnistes', devise: 'Chaque époque a ses règles',
    idee: "Chaque époque a ses règles du jeu : salaires, monnaie, concurrence, place de l'État. Une grande crise arrive quand elles ne tiennent plus ensemble.",
    etat: "Il organise les compromis entre employeurs, salariés et banques.",
    salaires: "Leur part dans la richesse vient d'un compromis social, pas d'une loi de l'économie.",
    dette: "Elle se défend quand elle paie des investissements qui préparent l'avenir.",
    reproche: "Elle explique mieux le passé qu'elle ne prévoit l'avenir.",
    figures: 'Michel Aglietta, Robert Boyer',
    pourquoi: [['conso', 'Consommation', "Une relance laisse des traces : des entreprises s'équipent, des salariés se forment. Une coupe aussi en laisse."],
      ['importations', 'Importations', "La France a perdu beaucoup d'usines. Une partie de la relance part donc en achats à l'étranger."]] },
  { id: 'postkeynesien', nom: 'Post-keynésiens', les: 'les post-keynésiens', devise: 'Des clients avant tout',
    idee: "Une entreprise embauche quand elle a des clients. C'est vrai cette année, et ce sera encore vrai dans dix ans.",
    etat: "Il soutient les dépenses du pays jusqu'au plein emploi.",
    salaires: "Un salaire est un coût pour un employeur, mais aussi le revenu d'un client.",
    dette: "La dette de l'État est l'épargne de quelqu'un. La réduire trop vite appauvrit le pays.",
    reproche: "Sous-estimer la hausse des prix et les achats à l'étranger.",
    figures: 'Joan Robinson, Hyman Minsky',
    pourquoi: [['conso', 'Consommation', "Des clients en plus enrichissent le pays pour longtemps. Des clients en moins l'appauvrissent pour longtemps."],
      ['impE', 'Impôts des entreprises', "Une baisse d'impôt ne fait pas investir une entreprise sans clients. Une hausse la freine peu."]] },
  // Les marxistes se divisent pour de bon : deux courants, deux réglages (fiche du 2 janvier 2027). Le second se choisit dans la fiche du premier.
  { id: 'marxiste', nom: 'Marxistes', court: 'Marxistes, rentabilité', les: 'les marxistes de la rentabilité', devise: 'Le profit commande', courant: ['Rentabilité', 'le profit manque'],
    idee: "La richesse vient du travail. Les propriétaires des entreprises en gardent une part, le profit, et n'investissent que s'il est assez élevé. Quand il baisse, la crise approche.",
    etat: "Une relance soutient l'emploi un moment, mais elle ne ramène pas une croissance durable.",
    salaires: "Ils dépendent d'un rapport de force. Une hausse se prend surtout sur le profit, peu sur les prix.",
    dette: "Elle rapporte à ceux qui prêtent à l'État.",
    reproche: "La plupart des économistes rejettent l'idée que seul le travail crée la richesse.",
    figures: 'Anwar Shaikh, Michael Roberts',
    savoir: "Ces chiffres montrent ce qui arrive quand on prend sur les profits en laissant aux propriétaires le choix d'investir. Ils ne disent rien d'un programme qui leur retirerait ce choix. Aucun auteur lu ne chiffre la fuite des capitaux : sa force est un choix du site.",
    pourquoi: [['ent', 'Entreprises', "Un euro de profit en moins, par le salaire ou par l'impôt, fait reculer l'investissement. Un euro de plus le fait monter."],
      ['revenus', 'Salaires', "Une hausse se prend surtout sur le profit : les prix montent moins que dans le modèle du site."],
      ['mar', 'Marchés', "Quand les profits baissent, des capitaux partent. La règle est la même pour les huit programmes."]] },
  { id: 'marxiste-debouches', branche: 'marxiste', nom: 'Marxistes', court: 'Marxistes, débouchés', les: 'les marxistes des débouchés', devise: 'Produire ne suffit pas, il faut vendre', courant: ['Débouchés', 'les clients manquent'],
    idee: "La richesse vient du travail. Mais des salariés mal payés ne peuvent pas acheter tout ce que le pays produit. Les profits montent, et l'investissement ne suit pas.",
    etat: "Il peut changer le partage entre salaires, dividendes et investissement, et réduire le temps de travail.",
    salaires: "Une hausse se prend sur les profits, et donne des clients aux entreprises.",
    dette: "Elle rapporte à ceux qui prêtent à l'État, et leur donne un moyen de pression.",
    reproche: "L'investissement ne tient que si les propriétaires acceptent des dividendes plus bas. Rien ne les y oblige.",
    figures: 'Michel Husson, Jean-Marie Harribey',
    savoir: "Ce courant met la demande au premier plan, comme les post-keynésiens. La différence : ici, une hausse de salaire est payée par les profits, pas par les prix.",
    pourquoi: [['conso', 'Consommation', "Des salaires plus hauts donnent des clients aux entreprises, et l'effet dure."],
      ['revenus', 'Salaires', "Une hausse se prend surtout sur le profit : les prix montent moins que dans le modèle du site."],
      ['ent', 'Entreprises', "Un profit qui monte part en dividendes, pas en investissement. Un profit qui baisse freine un peu l'investissement."]] }
];
const EC = {}; ECOLES.forEach(e => EC[e.id] = e);
const FAMILLES = ECOLES.filter(e => !e.branche), famille = e => e.branche || e.id; // les six écoles de la liste ; un courant ouvre la fiche de son école

// Icônes au trait (24 × 24) : des objets, ni visages ni couleurs de camp
const TRAITS = {
  neoclassique: '<path d="M3.5 20V11l5 3.5V11l5 3.5V6h3l.8 14z"/><path d="M3 20h18M7 17h1.5M11.5 17H13"/>',
  ordoliberal: '<path d="M12 4v16M7 20h10M5 7.5h14"/><path d="m5 7.5-2.5 6a2.7 2.7 0 0 0 5 0zM19 7.5l-2.5 6a2.7 2.7 0 0 0 5 0z"/>',
  neokeynesien: '<path d="M2.5 17h19M5 17V9M19 17V9M5 9c3 6 11 6 14 0M9.5 12.7V17M14.5 12.7V17"/>',
  regulationniste: '<circle cx="9" cy="9.5" r="4.5"/><circle cx="17" cy="16.5" r="3"/><path d="M9 3v2M9 14v2M2.5 9.5h2M13.5 9.5h2M4.4 4.9l1.4 1.4M12.2 12.7l1.4 1.4M13.6 4.9l-1.4 1.4M5.8 12.7l-1.4 1.4M17 12.2v1.3M17 19.5v1.3M12.7 16.5H14M20 16.5h1.3"/>',
  postkeynesien: '<path d="M4 9.5h16l-1.8 9.5H5.8z"/><path d="m8 9.5 3-5M16 9.5l-3-5M10 13v3M14 13v3"/>',
  marxiste: '<path d="M11 5a8 8 0 1 0 8 8h-8z"/><path d="M14.5 3.5a7 7 0 0 1 6 6h-6z"/>',
  site: '<path d="M4 4.5h4v15H4zM10 4.5h4v15h-4zM16 4.5h4v15h-4z"/>', avant: '<path d="m15 6-6 6 6 6"/>', apres: '<path d="m9 6 6 6-6 6"/>'
};
const ic = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${TRAITS[n] || TRAITS[EC[n].branche]}</svg>`;

/* ---------- Les chiffres ---------- */
const MES = {
  y: { t: 'Richesse', f: v => F.spct(v), quoi: 'la richesse de 2032 irait', fin: ", comparée à une France où rien ne change", zero: () => 'comme si rien ne changeait' },
  u: { t: 'Chômage', f: v => F.pct(v), quoi: 'le chômage de 2032 irait', fin: '', zero: v => 'sans changement : ' + F.pct(v) },
  debt: { t: 'Dette', f: v => F.pct(v, 0), quoi: 'la dette de 2032 irait', fin: ' du PIB', zero: v => 'sans changement : ' + F.pct(v, 0) },
  bas10: { t: '10 % les plus modestes', f: v => F.spct(v), quoi: "le pouvoir d'achat des 10 % les plus modestes irait", fin: '', zero: () => 'comme si rien ne changeait' }
};
const lire = (o, k) => k === 'bas10' ? (o.grp ? o.grp.bas10[T] : 0) : o[k][T];
const SITE = { ref: R.reference }; R.programmes.forEach(p => SITE[p.id] = p.central);
const site = (id, k) => id === 'ref' ? (k === 'y' || k === 'bas10' ? 0 : lire(SITE.ref, k)) : lire(SITE[id], k);
const S = { e: ECOLES[0].id, k: 'y' };
// Même échelle pour les six écoles : quand on change d'école, les points bougent, pas le cadre
const ECHELLE = {};
function echelle(k) {
  if (ECHELLE[k]) return ECHELLE[k];
  const v = [site('ref', k)].concat(IDS.map(i => site(i, k)), ...ECOLES.map(e => IDS.map(i => D[e.id][i][k])));
  let lo = Math.min(...v), hi = Math.max(...v); const m = (hi - lo) * .045; lo -= m; hi += m;
  return ECHELLE[k] = x => ((x - lo) / (hi - lo) * 100).toFixed(2) + '%';
}

/* ---------- La machine, en petit : les endroits qui comptent pour l'école, en jaune ---------- */
const el = (t, at, p) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); if (p) p.appendChild(e); return e; };
const BOITES = { mar: [116, 8, 128, 42, 'Marchés'], apu: [116, 94, 128, 44, 'État'], men: [6, 198, 128, 88, 'Ménages'], ent: [226, 198, 128, 88, 'Entreprises'], rdm: [286, 100, 68, 36, 'Monde'] };
// d : le tuyau ; p : la place du numéro ; l : la place du nom
const LIEUX = {
  conso: { d: 'M134 222H222', p: [178, 222], l: [180, 202, 'middle', 'Consommation'] }, revenus: { d: 'M226 264H138', p: [182, 264], l: [180, 302, 'middle', 'Salaires'] },
  impM: { d: 'M62 198 120 144', p: [88, 174], l: [79, 157, 'end', 'Impôts'] }, presta: { d: 'M150 138 104 198' }, impE: { d: 'M304 198 240 138', p: [275, 171], l: [292, 158, 'start', 'Impôts'] },
  commandes: { d: 'M214 138 262 198', p: [236, 166], l: [219, 184, 'end', 'Aides'] }, emprunt: { d: 'M165 50V88' }, interets: { d: 'M197 94V50' },
  epargne: { d: 'M22 198V29H112', p: [22, 112], l: [42, 118, 'start', 'Épargne'] }, importations: { d: 'M330 198V140', p: [330, 170], l: [311, 176, 'end', 'Importations'] },
  apu: { p: [244, 96] }, ent: { p: [340, 200] }, mar: { p: [240, 20] }
};
function machine(e) {
  const s = $('#ec-svg'); s.innerHTML = ''; const cles = e.pourquoi.map(x => x[0]);
  const defs = el('defs', {}, s); [['p', 'rgba(232,238,255,.32)'], ['j', '#FFD35C']].forEach(c => el('path', { d: 'M0 0 10 5 0 10z', fill: c[1] }, el('marker', { id: 'ec-' + c[0], viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 3.2, markerHeight: 3.2, orient: 'auto', markerUnits: 'strokeWidth' }, defs)));
  const tuyaux = Object.keys(LIEUX).filter(k => LIEUX[k].d).sort((a, b) => cles.includes(a) - cles.includes(b)); // les jaunes par-dessus
  tuyaux.forEach(k => { const on = cles.includes(k), d = LIEUX[k].d;
    el('path', { d, class: 'tu', stroke: on ? '#FFD35C' : 'rgba(232,238,255,.32)', 'stroke-width': on ? 8 : 3, 'marker-end': 'url(#ec-' + (on ? 'j' : 'p') + ')' }, s);
    if (on) el('path', { d, class: 'co', 'stroke-width': 3 }, s); });
  Object.keys(BOITES).forEach(k => { const b = BOITES[k]; el('rect', { x: b[0], y: b[1], width: b[2], height: b[3], rx: 3, class: 'bt' + (cles.includes(k) ? ' on' : '') }, s); el('text', { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 + 6, 'text-anchor': 'middle', class: 'bn' }, s).textContent = b[4]; });
  cles.forEach((k, i) => { const l = LIEUX[k];
    if (l.l) el('text', { x: l.l[0], y: l.l[1], 'text-anchor': l.l[2], class: 'nm' }, s).textContent = l.l[3];
    el('circle', { cx: l.p[0], cy: l.p[1], r: 13, class: 'rd' }, s); el('text', { x: l.p[0], y: l.p[1] + 6, 'text-anchor': 'middle', class: 'nb' }, s).textContent = i + 1; });
  s.setAttribute('aria-label', 'La machine. En jaune : ' + e.pourquoi.map(x => x[1].toLowerCase()).join(', ') + '.');
  $('#ec-raisons').innerHTML = e.pourquoi.map(x => `<li><b>${x[1]}</b>${x[2]}</li>`).join('');
}

/* ---------- L'école ---------- */
function carte(e) {
  $('#ec-carte').innerHTML = `<header><span class="rond">${ic(e.id)}</span><div><h3>${e.nom}</h3><p>${e.devise}</p></div></header>
    ${e.courant ? `<div class="ec-courants"><p>Les marxistes ne sont pas d'accord entre eux : qu'est-ce qui freine l'économie ?</p><div role="group" aria-label="Choisir un courant">${ECOLES.filter(x => famille(x) === famille(e)).map(x => `<button type="button" data-courant="${x.id}" aria-pressed="${x === e}"><b>${x.courant[0]}</b><small>${x.courant[1]}</small></button>`).join('')}</div></div>` : ''}
    <p class="idee">${e.idee}</p>
    <dl><div><dt>L'État</dt><dd>${e.etat}</dd></div><div><dt>Les salaires</dt><dd>${e.salaires}</dd></div><div><dt>La dette</dt><dd>${e.dette}</dd></div><div><dt>Ce qu'on lui reproche</dt><dd>${e.reproche}</dd></div></dl>
    <p class="fig">Deux noms à connaître : ${e.figures.replace(', ', ' et ')}.</p>`;
}

/* ---------- Les résultats ---------- */
// une ligne : un nom, sa valeur, celle du site, et les deux points sur l'échelle commune
const rang = (attr, nom, site) => { const t = attr ? 'button' : 'div';
  return `<li><${t}${attr ? ` type="button" ${attr} aria-pressed="false"` : ''} class="ec-rang"><span class="n">${nom}</span>${site ? '<span class="s"></span>' : ''}<b class="v"></b><span class="t" aria-hidden="true"><i class="z"></i><i class="d"></i><i class="ps"></i><i class="pe"></i></span></${t}></li>`; };
function poser(b, k, v, s, ref) { // b : la ligne ; v : la valeur de l'école ; s : celle du site
  const X = echelle(k), M = MES[k]; b.querySelector('.v').textContent = M.f(v); if (b.querySelector('.s')) b.querySelector('.s').textContent = 'site ' + M.f(s);
  const a = parseFloat(X(s)), c = parseFloat(X(v)), i = q => b.querySelector(q).style;
  i('.z').left = X(ref); i('.ps').left = X(s); i('.pe').left = X(v); i('.d').left = Math.min(a, c) + '%'; i('.d').width = Math.abs(a - c) + '%';
}
const zero = (z, k, ref) => { const x = echelle(k)(ref); z.style.left = x; z.style.transform = `translateX(-${x})`; z.textContent = MES[k].zero(ref); }; // décalée d'autant : jamais hors du cadre
function resultats(e) {
  const k = S.k, M = MES[k], de = D[e.id], ref = de.ref[k], tri = IDS.slice().sort((a, b) => de[a][k] - de[b][k]), bas = tri[0], haut = tri[7];
  const pire = IDS.slice().sort((a, b) => Math.abs(de[b][k] - site(b, k)) - Math.abs(de[a][k] - site(a, k)))[0], v1 = M.f(site(pire, k)), v2 = M.f(de[pire][k]);
  $('#ec-rt').textContent = 'Les huit programmes selon ' + e.les;
  $('#ec-phrase').innerHTML = `Selon cette école, ${M.quoi} de <b>${M.f(de[bas][k])}</b> avec ${F.nomComplet(bas)} à <b>${M.f(de[haut][k])}</b> avec ${F.nomComplet(haut)}${M.fin}.${v1 === v2 ? '' : ` Le plus grand écart avec le site concerne ${F.nomComplet(pire)} : ${v1} selon le site, ${v2} selon cette école.`}`;
  $('#ec-savoir').hidden = !e.savoir; $('#ec-savoir').innerHTML = e.savoir ? '<b>À savoir.</b> ' + e.savoir : '';
  document.querySelectorAll('#ec-k button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  document.querySelectorAll('#ec-huit .ec-rang').forEach(b => { const i = b.dataset.c; b.setAttribute('aria-pressed', i === FRISE.choisi); poser(b, k, de[i][k], site(i, k), ref); });
  zero($('#ec-zero'), k, ref);
  $('#ec-l').textContent = 'selon ' + e.les;
  $('#ec-aide').textContent = FRISE.choisi ? '' : 'Touchez un candidat pour voir son programme selon les six écoles.'; $('#ec-aide').hidden = !!FRISE.choisi;
  $('#ec-regl').hidden = !(window.REGLAGES && REGLAGES.actif);
}
// Le candidat choisi dans la frise, vu par les six écoles
function candidat() {
  const c = FRISE.choisi, z = $('#ec-cand'); z.hidden = !c; if (!c) return;
  const k = S.k, M = MES[k], s = site(c, k), l = ECOLES.map(e => [e, D[e.id][c][k]]).sort((a, b) => a[1] - b[1]);
  $('#ec-ct').textContent = F.nomComplet(c) + ' selon les six écoles';
  $('#ec-cp').innerHTML = `Avec son programme, ${M.quoi} de <b>${M.f(l[0][1])}</b> selon ${l[0][0].les} à <b>${M.f(l[l.length - 1][1])}</b> selon ${l[l.length - 1][0].les}${M.fin}. Le site donne ${M.f(s)}.`;
  document.querySelectorAll('#ec-six .ec-rang').forEach(b => { const e = b.dataset.e; if (e) b.setAttribute('aria-pressed', e === S.e); poser(b, k, e ? D[e][c][k] : s, s, site('ref', k)); });
  zero($('#ec-zero2'), k, site('ref', k));
}

/* ---------- Construction et commandes ---------- */
let pret = false;
function construire() {
  pret = true;
  $('#ec-choix').innerHTML = FAMILLES.map(e => `<button type="button" data-e="${e.id}" aria-pressed="false">${ic(e.id)}<span><b>${e.nom}</b><small>${e.courant ? 'Deux courants' : e.devise}</small></span></button>`).join('');
  $('#ec-choix').onclick = ev => { const b = ev.target.closest('[data-e]'); if (b) choisir(b.dataset.e); };
  $('#ec-carte').onclick = ev => { const b = ev.target.closest('[data-courant]'); if (b && b.dataset.courant !== S.e) { S.e = b.dataset.courant; montrer(); } };
  const barre = $('#ec-barre'); barre.innerHTML = `<button type="button" data-pas="-1" aria-label="École précédente">${ic('avant')}</button><button type="button" class="m" data-haut><span></span></button><button type="button" data-pas="1" aria-label="École suivante">${ic('apres')}</button>`;
  barre.onclick = ev => { const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.pas) { const n = FAMILLES.findIndex(e => e.id === famille(EC[S.e])) + +b.dataset.pas; if (FAMILLES[n]) choisir(FAMILLES[n].id); } else $('#ec-choix').scrollIntoView({ block: 'center' }); };
  if (!D) { $('#ec-res').innerHTML = '<h3>Les huit programmes selon cette école</h3><p>Les résultats des écoles ne se sont pas chargés.</p><p><button type="button" class="bouton" id="ec-recharger">Réessayer</button></p>'; $('#ec-recharger').onclick = () => location.reload(); return; }
  $('#ec-k').innerHTML = Object.keys(MES).map(k => `<button type="button" data-k="${k}" aria-pressed="false">${MES[k].t}</button>`).join('');
  $('#ec-huit').innerHTML = F.CANDIDATS.map(c => rang(`data-c="${c.id}"`, c.nom, true)).join('');
  $('#ec-six').innerHTML = rang('', ic('site') + 'Le site') + ECOLES.map(e => rang(`data-e="${e.id}"`, ic(e.id) + (e.court || e.nom))).join('');
  $('#ec-k').onclick = ev => { const b = ev.target.closest('[data-k]'); if (b) { S.k = b.dataset.k; resultats(EC[S.e]); candidat(); } };
  $('#ec-huit').onclick = ev => { const b = ev.target.closest('[data-c]'); if (b) FRISE.choisir(b.dataset.c === FRISE.choisi ? null : b.dataset.c); };
  $('#ec-six').onclick = ev => { const b = ev.target.closest('[data-e]'); if (b) choisir(b.dataset.e); };
  // sur téléphone, une barre en bas de l'écran pour passer d'une école à l'autre une fois le choix sorti de l'écran
  if ('IntersectionObserver' in window) { let passe = false, pied = false; const maj = () => { barre.hidden = !passe || pied; };
    new IntersectionObserver(l => { const x = l[l.length - 1]; passe = !x.isIntersecting && x.boundingClientRect.bottom < 80 && x.boundingClientRect.height > 0; maj(); }, { rootMargin: '-60px 0px 0px 0px' }).observe($('#ec-choix'));
    new IntersectionObserver(l => { pied = l[l.length - 1].isIntersecting; maj(); }).observe($('.pied-site')); }
}
function choisir(id) {
  S.e = id; montrer();
  const c = $('#ec-carte'), y = c.getBoundingClientRect().top; if (y < 0 || y > innerHeight * .5) c.scrollIntoView({ block: 'start' }); // sur téléphone, la fiche est sous la liste : on l'amène à l'écran
}
function montrer() {
  if (!pret) construire();
  const e = EC[S.e], n = FAMILLES.indexOf(EC[famille(e)]);
  document.querySelectorAll('#ec-choix button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === famille(e)));
  const b = $('#ec-barre'); b.querySelector('.m span').innerHTML = ic(e.id) + e.nom; b.querySelector('.m').setAttribute('aria-label', e.nom + ' : revenir au choix des écoles');
  b.querySelectorAll('[data-pas]').forEach(x => x.setAttribute('aria-disabled', !FAMILLES[n + +x.dataset.pas]));
  carte(e); machine(e); $('#ec-note').textContent = e.note || ''; $('#ec-note').hidden = !e.note;
  if (D) { resultats(e); candidat(); }
}
window.CONSEIL = { montrer };
})();
