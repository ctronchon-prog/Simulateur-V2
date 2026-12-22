/* La machine France en hauteur : le plan (vue d'ensemble), un acteur à la fois, et la visite pas à pas.
   Utilisé par expliquer.html sur téléphone ; la visite sert aussi sur ordinateur.
   Données attendues : D = { fl: [{ k, nom, court, de, a, v, v0, dv, sens }], ind: { men: { dec }, ent|apu|mar|rdm: { lab, v, v0 } } } */
(function () {
const NS = 'http://www.w3.org/2000/svg';
const el = (t, at, p) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); if (p) p.appendChild(e); return e; };
const fmt = (v, d = 0) => FR.fmt(v, d);
const ACTEURS = {
  mar: { t: 'Marchés et BCE', c: 'Marchés', ind: 'taux à 10 ans ', le: 'les marchés' },
  apu: { t: 'Administrations', c: 'État', ind: 'solde ', le: "l'État" },
  men: { t: 'Ménages', c: 'Ménages', ind: '', le: 'les ménages' },
  ent: { t: 'Entreprises', c: 'Entreprises', ind: 'marge ', le: 'les entreprises' },
  rdm: { t: 'Reste du monde', c: 'Monde', ind: 'balance ', le: "l'étranger" } };
const META = { conso: ['Consommation', 'men', 'ent'], revenus: ['Salaires', 'ent', 'men'], impM: ['Impôts', 'men', 'apu'], presta: ['Prestations', 'apu', 'men'],
  impE: ['Impôts', 'ent', 'apu'], commandes: ['Commandes', 'apu', 'ent'], importations: ['Importations', 'ent', 'rdm'], exportations: ['Exportations', 'rdm', 'ent'],
  emprunt: ['Emprunts', 'mar', 'apu'], interets: ['Intérêts', 'apu', 'mar'], epargne: ['Épargne', 'men', 'mar'] };
const COUL = { 1: '#8FB2FF', '-1': '#FF5A4E', 0: '#E8EEFF', hl: '#FFD35C' };
const ep = v => Math.max(1.5, Math.min(10, Math.sqrt(v) * 0.26));
const fmtD = f => f.sens === 0 ? 'stable' : (f.dv > 0 ? '+' : '−') + fmt(Math.abs(f.dv));
const BOX = { mar: { x: 110, y: 10, w: 150, h: 52 }, apu: { x: 110, y: 150, w: 150, h: 54 },
  men: { x: 6, y: 360, w: 130, h: 100 }, ent: { x: 224, y: 360, w: 130, h: 100 }, rdm: { x: 224, y: 570, w: 130, h: 54 } };
const TR = {
  emprunt: { d: 'M160 62 L160 150', l: [152, 100, 'end'] }, interets: { d: 'M215 150 L215 62', l: [222, 100, 'start'] },
  epargne: { d: 'M20 360 L20 36 L110 36', l: [28, 62, 'start'] },
  impM: { d: 'M60 360 L125 204', l: [90, 268, 'end'] }, presta: { d: 'M150 204 L85 360', l: [134, 256, 'start'] },
  impE: { d: 'M300 360 L235 204', l: [270, 268, 'start'] }, commandes: { d: 'M210 204 L275 360', l: [247, 310, 'end'] },
  conso: { d: 'M136 388 L224 388', l: [180, 378, 'middle'], v: [180, 408] }, revenus: { d: 'M224 434 L136 434', l: [180, 454, 'middle'], v: [180, 469] },
  importations: { d: 'M260 460 L260 570', l: [250, 494, 'end'], g: '↓ ' }, exportations: { d: 'M325 570 L325 460', l: [250, 536, 'end'], g: '↑ ' } };
const CSS = `.mm-pl{display:block;width:100%;max-width:440px;height:auto;margin:0 auto;overflow:visible}
.mm-pl text{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
.mm-pl .cadre{fill:#0B1747;stroke:#E8EEFF;stroke-width:1.5}
.mm-pl .act{cursor:pointer}.mm-pl .act.sel .cadre,.mm-pl .act:focus-visible .cadre{stroke:#FFD35C;stroke-width:2.5}.mm-pl .act:focus{outline:none}
.mm-pl .act .t{font-weight:700;font-size:18px;fill:#fff}.mm-pl .act .s{font-weight:600;font-size:13px;fill:rgba(232,238,255,.78)}
.mm-pl .fl{cursor:pointer}.mm-pl .fl:focus{outline:none}.mm-pl .fl.sel .l,.mm-pl .fl:focus-visible .l{filter:drop-shadow(0 0 4px rgba(255,211,92,.9))}
.mm-pl .l{fill:none;stroke-linecap:round;transition:stroke .3s,opacity .3s}
.mm-pl .anim{fill:none;stroke:#0B1747;stroke-dasharray:2 12;stroke-linecap:round;animation:mmcoule 1.6s linear infinite}
@keyframes mmcoule{to{stroke-dashoffset:-28}}
.mm-pl .n{font-weight:600;font-size:14px;fill:#fff;paint-order:stroke;stroke:#10205C;stroke-width:4px;stroke-linejoin:round}
.mm-pl .v{font-weight:700;font-size:13.5px;paint-order:stroke;stroke:#10205C;stroke-width:4px;stroke-linejoin:round}
.mm-pl .pale{opacity:.28}
.mm-pl .hit{stroke:transparent;stroke-width:26;fill:none}
@media (prefers-reduced-motion:reduce){.mm-pl .anim{display:none}}`;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

// ✓ ou ✗ après un texte du plan : bon ou mauvais signe pour l'économie (rien si sans verdict)
function glyphe(txt, vd) { if (!vd || vd === 'neutre') return; const t = el('tspan', { style: 'fill:var(--vd-' + vd + ');font-weight:700' }, txt); t.textContent = ' ' + FR.GLYPHE[vd]; el('title', {}, t).textContent = FR.VERDICTS[vd]; }
/* Le plan. o : { acteurs, surligne: [clés], neutre, pale: [clés], sel, clic(k), etiquettes } */
function plan(svg, D, o = {}) {
  const mont = o.acteurs || Object.keys(BOX), sur = o.surligne || [], etiq = o.etiquettes !== false;
  svg.innerHTML = ''; svg.classList.add('mm-pl'); if (!o.garderCadre) svg.setAttribute('viewBox', '0 0 360 632');
  const defs = el('defs', {}, svg);
  [['w', COUL[0]], ['b', COUL[1]], ['r', COUL[-1]], ['h', COUL.hl]].forEach(c => { const m = el('marker', { id: 'mm-' + c[0], viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 3.4, markerHeight: 3.4, orient: 'auto-start-reverse', markerUnits: 'strokeWidth' }, defs); el('path', { d: 'M0 0 L10 5 L0 10 z', fill: c[1] }, m); });
  D.fl.forEach(f => {
    if (mont.indexOf(f.de) < 0 || mont.indexOf(f.a) < 0) return;
    const t = TR[f.k], hl = sur.indexOf(f.k) >= 0, s = o.neutre ? 0 : f.sens, col = hl ? COUL.hl : COUL[s];
    const g = el('g', { class: 'fl' + (o.sel === f.k ? ' sel' : '') + ((o.pale || []).indexOf(f.k) >= 0 || (sur.length && !hl && o.palirAutres) ? ' pale' : ''), tabindex: o.clic ? 0 : -1, role: o.clic ? 'button' : 'presentation', 'data-k': f.k }, svg);
    if (!etiq) g.setAttribute('aria-label', f.nom + ', ' + fmt(f.v) + ' milliards d\'euros'); // sinon, le texte affiché sert de nom
    el('path', { d: t.d, class: 'hit' }, g);
    el('path', { d: t.d, class: 'l', stroke: col, 'stroke-width': ep(f.v) * (hl ? 1.25 : 1), 'marker-end': `url(#mm-${hl ? 'h' : s > 0 ? 'b' : s < 0 ? 'r' : 'w'})` }, g);
    el('path', { d: t.d, class: 'anim', 'stroke-width': Math.max(1, ep(f.v) * 0.35) }, g);
    if (etiq) { const [x, y, a] = t.l; el('text', { x, y, 'text-anchor': a, class: 'n', fill: hl ? COUL.hl : '#fff', style: hl ? 'fill:' + COUL.hl : '' }, g).textContent = (t.g || '') + META[f.k][0];
      const v = el('text', { x: t.v ? t.v[0] : x, y: t.v ? t.v[1] : y + 15, 'text-anchor': a, class: 'v' }, g); el('tspan', { fill: hl ? COUL.hl : '#fff' }, v).textContent = fmt(f.v) + ' Md€' + (o.neutre ? '' : ' ');
      if (!o.neutre) el('tspan', { fill: f.sens ? COUL[f.sens] : 'rgba(232,238,255,.6)' }, v).textContent = fmtD(f);
      if (!o.neutre) glyphe(v, f.vd); }
    if (o.clic) { g.onclick = () => o.clic(f.k); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.clic(f.k); } }; }
  });
  Object.keys(BOX).forEach(k => {
    if (mont.indexOf(k) < 0) return;
    const b = BOX[k], x = D.ind[k];
    const g = el('g', { class: 'act' + (o.sel === k ? ' sel' : ''), tabindex: o.clic ? 0 : -1, role: o.clic ? 'button' : 'presentation', 'data-k': k }, svg);
    if (!etiq) g.setAttribute('aria-label', ACTEURS[k].t);
    el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, class: 'cadre' }, g);
    if (!etiq) { el('text', { x: b.x + b.w / 2, y: b.y + b.h / 2 + 9, class: 't', 'text-anchor': 'middle', style: 'font-size:24px' }, g).textContent = ACTEURS[k].c; }
    else {
      el('text', { x: b.x + 10, y: b.y + 23, class: 't' }, g).textContent = ACTEURS[k].t;
      if (k === 'men') {
        el('text', { x: b.x + 10, y: b.y + 42, class: 's' }, g).textContent = o.neutre ? '31 millions de foyers' : "pouvoir d'achat";
        if (!o.neutre) { const m = Math.max(2, Math.max.apply(null, x.dec.map(Math.abs)));
          x.dec.forEach((v, d) => { const h = Math.abs(v) / m * 22, y0 = b.y + 76; el('rect', { x: b.x + 10 + d * 10.6, y: v >= 0 ? y0 - h : y0, width: 7.5, height: Math.max(1, h), fill: v >= 0 ? COUL[1] : COUL[-1] }, g); });
          el('line', { x1: b.x + 8, x2: b.x + b.w - 8, y1: b.y + 76, y2: b.y + 76, stroke: 'rgba(232,238,255,.4)' }, g);
          el('text', { x: b.x + 10, y: b.y + 96, class: 's' }, g).textContent = 'modestes → aisés'; }
      } else if (!o.neutre) { const tx = el('text', { x: b.x + 10, y: b.y + 42, class: 's' }, g); tx.textContent = ACTEURS[k].ind + FR.pct(x.v); glyphe(tx, x.vd); }
    }
    if (o.clic) { g.onclick = () => o.clic(k); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.clic(k); } }; }
  });
}

/* Petite carte des cinq acteurs, pour choisir */
const POS = { mar: [118, 6, 116], apu: [118, 50, 116], men: [8, 96, 116], ent: [228, 96, 116], rdm: [262, 50, 90] };
const LIENS = [['mar', 'apu'], ['men', 'mar'], ['men', 'apu'], ['ent', 'apu'], ['men', 'ent'], ['ent', 'rdm']];
function carte(svg, act, choisir) {
  svg.innerHTML = ''; svg.setAttribute('viewBox', '0 0 360 132');
  const ctr = k => [POS[k][0] + POS[k][2] / 2, POS[k][1] + 15];
  LIENS.forEach(([a, b]) => { const [x1, y1] = ctr(a), [x2, y2] = ctr(b); el('line', { x1, y1, x2, y2, stroke: a === act || b === act ? COUL.hl : 'rgba(232,238,255,.25)', 'stroke-width': a === act || b === act ? 2.5 : 1.5 }, svg); });
  Object.keys(POS).forEach(k => { const [x, y, w] = POS[k], on = k === act;
    const g = el('g', { tabindex: 0, role: 'button', 'aria-pressed': on, 'aria-label': ACTEURS[k].t, 'data-k': k, style: 'cursor:pointer' }, svg);
    el('rect', { x, y, width: w, height: 30, rx: 2, fill: on ? COUL.hl : '#0B1747', stroke: on ? COUL.hl : 'rgba(232,238,255,.55)', 'stroke-width': 1.2 }, g);
    const t = el('text', { x: x + w / 2, y: y + 20, 'text-anchor': 'middle', fill: on ? '#0B1747' : '#E8EEFF', style: "font:700 15px 'Barlow Condensed',sans-serif" }, g); t.textContent = k === 'rdm' ? 'Monde' : ACTEURS[k].t;
    g.onclick = () => choisir(k); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisir(k); } }; });
}

/* Listes « ce qu'il reçoit / ce qu'il verse » d'un acteur */
function listes(D, act, ouvert, textes) {
  const max = Math.max.apply(null, D.fl.map(f => f.v));
  const ligne = (f, autre, mot) => `<li class="${ouvert === f.k ? 'ouvert' : ''}"><button class="mm-l" data-k="${f.k}" aria-expanded="${ouvert === f.k}"><span class="nom">${f.nom}</span><span class="avec">${mot} ${ACTEURS[autre].le}</span>`
    + `<span class="val">${fmt(f.v)} Md€<small class="${f.sens > 0 ? 'up' : f.sens < 0 ? 'down' : 'flat'}">${fmtD(f)}${FR.icone(f.k, f.vd === 'neutre' ? null : f.vd, { span: true })}</small></span><span class="barre-v"><i style="width:${f.v / max * 100}%;background:${COUL[f.sens]}"></i></span></button>`
    + `<div class="plus"><p>${textes[f.k][0]} ${textes[f.k][1]}</p><p class="vd-p">${FR.icone(f.k, f.vd || (FR.estNeutre(f.k) ? 'neutre' : null), { span: true })}<span>${f.vd ? '<b>' + FR.VERDICTS[f.vd] + '.</b> ' : FR.estNeutre(f.k) ? '<b>' + FR.VERDICTS.neutre + '.</b> ' : ''}${FR.SIGNES[f.k].t}</span></p><p>Sans programme : ${fmt(f.v0)} Md€.</p><button class="aller" data-aller="${autre}">Voir ${ACTEURS[autre].le} →</button></div></li>`;
  const e = D.fl.filter(f => f.a === act).sort((a, b) => b.v - a.v).map(f => ligne(f, f.de, 'versé par'));
  const s = D.fl.filter(f => f.de === act).sort((a, b) => b.v - a.v).map(f => ligne(f, f.a, 'pour'));
  return `<h3 class="mm-sens">Ce qu'il reçoit</h3><ul class="mm-flux">${e.join('')}</ul><h3 class="mm-sens">Ce qu'il verse</h3><ul class="mm-flux">${s.join('')}</ul>`;
}

/* La visite pas à pas. Chaque étape : acteurs montrés, tuyaux allumés, titre, texte (fonctions de D) et « le mot à retenir ». */
const V = (D, k) => fmt(D.fl.find(f => f.k === k).v);
const ETAPES = [
  { a: ['men', 'ent'], y: [344, 130], h: [], t: () => "L'argent circule comme dans des tuyaux",
    p: () => "Imaginez l'économie du pays comme une machine. L'argent y circule entre quelques grands acteurs, dans des tuyaux plus ou moins gros. Commençons par les deux principaux : <b>les ménages</b>, c'est-à-dire vous et les 31 millions de foyers du pays, et <b>les entreprises</b>, où l'on travaille et où l'on fait ses achats." },
  { a: ['men', 'ent'], y: [344, 130], h: ['revenus'], t: () => 'Les entreprises vous paient',
    p: D => `Quand vous travaillez, l'entreprise vous verse un salaire. Elle paie aussi les indépendants qui travaillent pour elle et verse des dividendes à ceux qui possèdent ses actions. En un an, ce tuyau transporte environ <b>${V(D, 'revenus')} milliards d'euros</b>.` },
  { a: ['men', 'ent'], y: [344, 130], h: ['conso'], t: () => 'Vous dépensez cet argent chez elles',
    p: D => `Avec ce revenu, vous faites vos courses, payez un loyer, partez en vacances. Tout cela revient aux entreprises : <b>${V(D, 'conso')} milliards</b> par an. L'argent a fait une boucle.`,
    mot: ['Le circuit', "Ce que l'un dépense, c'est ce qu'un autre gagne. Si les ménages dépensent plus, les entreprises vendent plus, embauchent, et les salaires suivent. C'est pour ça qu'on parle de circuit."] },
  { a: ['men', 'ent', 'apu'], y: [140, 336], h: ['impM'], t: () => "L'État prélève sur les ménages",
    p: D => `Une partie de vos revenus part en impôts : l'impôt sur le revenu, la CSG prélevée sur la fiche de paie, et la TVA, payée à chaque achat sans qu'on la voie. Au total, <b>${V(D, 'impM')} milliards</b>.` },
  { a: ['men', 'ent', 'apu'], y: [140, 336], h: ['impE'], t: () => '… et sur les entreprises',
    p: D => `Les entreprises paient aussi : impôt sur leurs bénéfices, cotisations patronales sur chaque salaire, impôts sur la production. <b>${V(D, 'impE')} milliards</b>.`,
    mot: ['Les prélèvements obligatoires', "L'ensemble des impôts et des cotisations. En France, ils représentent un peu plus de 40 % de la richesse produite chaque année, l'un des niveaux les plus élevés au monde."] },
  { a: ['men', 'ent', 'apu'], y: [140, 336], h: ['presta'], t: () => "Puis l'État redistribue",
    p: D => `L'essentiel revient aux ménages : retraites, allocations familiales, indemnités chômage, remboursements de soins, et salaires des fonctionnaires (enseignants, soignants, policiers…). <b>${V(D, 'presta')} milliards</b>.` },
  { a: ['men', 'ent', 'apu'], y: [140, 336], h: ['commandes'], t: () => "Et il achète aux entreprises",
    p: D => `L'État commande des routes, des hôpitaux, du matériel militaire, et verse des aides aux entreprises : <b>${V(D, 'commandes')} milliards</b>. Quand l'État commande, les entreprises produisent tout de suite : c'est le levier le plus direct sur l'activité.` },
  { a: ['men', 'ent', 'apu', 'rdm'], y: [140, 492], h: ['importations'], t: () => "Une partie de l'argent part à l'étranger",
    p: D => `Téléphone, voiture, vêtements, pétrole : une bonne part de ce que nous achetons est fabriquée ailleurs. Ces <b>${V(D, 'importations')} milliards</b> font travailler des entreprises étrangères.`,
    mot: ['La fuite', "Chaque euro dépensé en produits importés sort du circuit français. C'est pour ça qu'une relance profite en partie à nos voisins."] },
  { a: ['men', 'ent', 'apu', 'rdm'], y: [140, 492], h: ['exportations'], t: () => "Et l'étranger nous achète",
    p: D => `Avions, parfums, vins, voyages en France : les étrangers achètent aussi français, pour <b>${V(D, 'exportations')} milliards</b>. Cet argent entre dans le circuit. Il dépend de la santé de nos clients et de nos prix face à ceux des concurrents.` },
  { a: ['men', 'ent', 'apu', 'rdm', 'mar'], y: [0, 632], h: ['epargne'], t: () => 'Les ménages mettent de côté',
    p: D => `Ce que les ménages ne dépensent pas, ils l'épargnent : livret A, assurance-vie, remboursement d'un crédit immobilier. <b>${V(D, 'epargne')} milliards</b>. Cette épargne est prêtée, notamment à l'État, par l'intermédiaire des banques et des marchés.` },
  { a: ['men', 'ent', 'apu', 'rdm', 'mar'], y: [0, 632], h: ['emprunt', 'interets'], t: () => "Quand l'État dépense plus qu'il ne prélève",
    p: D => `Il emprunte la différence : <b>${V(D, 'emprunt')} milliards</b> cette année. Puis il paie des intérêts à ses prêteurs : <b>${V(D, 'interets')} milliards</b>. Plus la dette est grosse et les taux élevés, plus ce tuyau-là grossit, au détriment des autres dépenses.`,
    mot: ['Le déficit et la dette', "Le déficit, c'est ce que l'État emprunte en un an. La dette, c'est le total de tout ce qu'il a emprunté et pas encore remboursé. Un déficit, chaque année, fait grossir la dette."] },
  { a: ['men', 'ent', 'apu', 'rdm', 'mar'], y: [0, 632], prog: true, t: (D, nom) => `Ce que change le programme de ${nom}`,
    p: (D, nom, an) => { const top = D.fl.filter(f => f.sens !== 0).sort((a, b) => Math.abs(b.dv / b.v0) - Math.abs(a.dv / a.v0)).slice(0, 3), dec = D.ind.men.dec;
      return `Maintenant, comparons avec une France sans programme, en ${an}. Les tuyaux <b class="up">en bleu</b> grossissent, ceux <b class="down">en rouge</b> rétrécissent. ` + (top.length ? 'Ce qui change le plus : ' + top.map(f => `<b class="${f.dv > 0 ? 'up' : 'down'}">${f.nom.toLowerCase()} ${f.dv > 0 ? '+' : '−'}${fmt(Math.abs(f.dv))} milliards</b>`).join(', ') + '. ' : 'Presque aucun tuyau ne change de taille. ')
        + `Pour les ménages, le pouvoir d'achat ${dec[0] >= 0 ? 'augmenterait' : 'baisserait'} de ${FR.fmt(Math.abs(dec[0]), 1)} % pour les 10 % les plus modestes et ${dec[9] >= 0 ? 'augmenterait' : 'baisserait'} de ${FR.fmt(Math.abs(dec[9]), 1)} % pour les 10 % les plus aisés : ce sont les petites barres dans la case des ménages.`; } },
  { a: ['men', 'ent', 'apu', 'rdm', 'mar'], y: [0, 632], fin: true, t: () => 'Vous savez lire la machine',
    p: () => "La taille de chaque tuyau, c'est l'argent qu'il transporte en un an. Sa couleur dit si le programme le fait grossir ou rétrécir. Vous pouvez maintenant explorer par vous-même : touchez un acteur pour voir tout ce qu'il reçoit et tout ce qu'il verse, ou un tuyau pour son explication." } ];

function visite(boite, D, o) {
  let n = o.depart || 0, vb = ETAPES[n].y.slice();
  boite.innerHTML = `<div class="mm-visite"><div class="mm-prog" aria-hidden="true"><i></i></div><p class="mm-num"></p><div class="mm-v-schema"><svg class="mm-v-svg" role="img"></svg></div>
    <div class="mm-v-texte" aria-live="polite"></div><div class="mm-v-nav"><button class="mm-prec">Précédent</button><button class="mm-suiv">Suivant</button></div><button class="mm-quitter">Quitter la visite</button></div>`;
  const svg = boite.querySelector('svg'), red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cadrer = c => { const d = vb.slice(), t0 = performance.now(); const pas = t => { const k = red ? 1 : Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - k, 3); vb = [d[0] + (c[0] - d[0]) * e, d[1] + (c[1] - d[1]) * e]; svg.setAttribute('viewBox', '0 ' + vb[0] + ' 360 ' + vb[1]); if (k < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); };
  const rendre = () => {
    const E = ETAPES[n], nom = o.nom(), an = o.an();
    plan(svg, D, { acteurs: E.a, surligne: E.h || [], neutre: !E.prog && !E.fin, garderCadre: true, clic: E.fin ? k => o.explorer(k) : null });
    svg.setAttribute('viewBox', '0 ' + vb[0] + ' 360 ' + vb[1]); cadrer(E.y);
    svg.setAttribute('aria-label', 'Schéma : ' + E.a.map(k => ACTEURS[k].t).join(', '));
    boite.querySelector('.mm-prog i').style.width = ((n + 1) / ETAPES.length * 100) + '%';
    boite.querySelector('.mm-num').textContent = 'Étape ' + (n + 1) + ' sur ' + ETAPES.length;
    boite.querySelector('.mm-v-texte').innerHTML = `<h2>${E.t(D, nom, an)}</h2><p>${E.p(D, nom, an)}</p>` + (E.mot ? `<aside class="mm-mot"><b>Le mot à retenir : ${E.mot[0]}</b>${E.mot[1]}</aside>` : '');
    boite.querySelector('.mm-prec').disabled = n === 0;
    boite.querySelector('.mm-suiv').textContent = E.fin ? 'Explorer la machine' : n === ETAPES.length - 3 ? 'Voir le programme' : 'Suivant';
  };
  boite.querySelector('.mm-prec').onclick = () => { if (n > 0) { n--; rendre(); } };
  boite.querySelector('.mm-suiv').onclick = () => { if (ETAPES[n].fin) return o.explorer(null); n++; rendre(); boite.querySelector('.mm-visite').scrollIntoView({ block: 'start', behavior: red ? 'auto' : 'smooth' }); };
  boite.querySelector('.mm-quitter').onclick = () => o.explorer(null);
  boite.onkeydown = e => { if (e.key === 'ArrowRight' && !ETAPES[n].fin) { n++; rendre(); } if (e.key === 'ArrowLeft' && n > 0) { n--; rendre(); } };
  rendre();
  return { maj: D2 => { D = D2; rendre(); } };
}

window.MACHINE_MOBILE = { plan, carte, listes, visite, ACTEURS, META, fmtD, COUL, NB_ETAPES: ETAPES.length };
})();
