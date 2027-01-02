/* La machine France : le plan (vue d'ensemble, en hauteur sur téléphone et en largeur sur ordinateur), un acteur à la fois sur téléphone, et la visite pas à pas.
   Utilisé par expliquer.html. Les roues, les personnages et leur mise en place sont dans commun/rouages.js.
   Données attendues : D = { compare: { sans, france, titre }, fl: [{ k, nom, court, de, a, v, v0, dv, sens }], ind: { men: { dec }, ent|apu|mar|rdm: { lab, v, v0 } } } */
(function () {
const NS = 'http://www.w3.org/2000/svg';
const el = (t, at, p) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); if (p) p.appendChild(e); return e; };
const fmt = (v, d = 0) => FR.fmt(v, d);
const ACTEURS = {
  mar: { t: 'Marchés et BCE', c: 'Marchés', ind: 'taux à 10 ans ', dit: 'prêteurs et banques', le: 'les marchés' },
  apu: { t: 'Administrations', c: 'État', ind: 'solde ', dit: 'État, Sécu', le: "l'État" },
  men: { t: 'Ménages', c: 'Ménages', ind: '', le: 'les ménages' },
  ent: { t: 'Entreprises', c: 'Entreprises', ind: 'marge ', dit: 'petites et grandes', le: 'les entreprises' },
  rdm: { t: 'Reste du monde', c: 'Monde', ind: 'balance ', dit: 'clients, fournisseurs', le: "l'étranger" } };
const META = { conso: ['Consommation', 'men', 'ent'], revenus: ['Salaires', 'ent', 'men'], impM: ['Impôts', 'men', 'apu'], presta: ['Prestations', 'apu', 'men'],
  impE: ['Impôts', 'ent', 'apu'], commandes: ['Commandes', 'apu', 'ent'], importations: ['Importations', 'ent', 'rdm'], exportations: ['Exportations', 'rdm', 'ent'],
  emprunt: ['Emprunts', 'mar', 'apu'], interets: ['Intérêts', 'apu', 'mar'], epargne: ['Épargne', 'men', 'mar'] };
const COUL = { 1: '#8FB2FF', '-1': '#FF5A4E', 0: '#E8EEFF', hl: '#FFD35C' };
const ep = (v, f) => f === 'w' ? Math.max(2, Math.min(11, Math.sqrt(v) * .24)) : Math.max(2, Math.min(8.5, Math.sqrt(v) * .18));
const fmtD = f => f.sens === 0 ? 'stable' : (f.dv > 0 ? '+' : '−') + fmt(Math.abs(f.dv));
const CSS = `.mm-pl{display:block;width:100%;max-width:470px;height:auto;margin:0 auto;overflow:visible}.mm-pl.large{max-width:none}
.mm-pl text{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
.mm-pl .cadre{fill:#0B1747;stroke:#E8EEFF;stroke-width:1.5}
.mm-pl .act,.mm-pl .fl{cursor:pointer}.mm-pl .act:focus,.mm-pl .fl:focus{outline:none}
.mm-pl .act.on .cadre,.mm-pl .act:hover .cadre,.mm-pl .act:focus-visible .cadre{stroke:#FFD35C;stroke-width:2.6}
.mm-pl .act .t{font-weight:700;font-size:16.5px;fill:#fff}.mm-pl .act .s{font-weight:600;font-size:13px;fill:rgba(232,238,255,.85)}
.mm-pl .tourne{animation:mmtourne 9s linear infinite}@keyframes mmtourne{to{transform:rotate(360deg)}}
.mm-pl .fl:hover .l,.mm-pl .fl:focus-visible .l{filter:drop-shadow(0 0 4px rgba(255,211,92,.9))}
.mm-pl .l,.mm-pl .halo{fill:none;stroke-linecap:round;transition:stroke .3s}.mm-pl .halo{stroke:#FFD35C;opacity:.55}
.mm-pl .fl{transition:opacity .25s}
.mm-pl .anim{fill:none;stroke:#0B1747;stroke-dasharray:2 12;stroke-linecap:round;animation:mmcoule 1.6s linear infinite}
@keyframes mmcoule{to{stroke-dashoffset:-28}}
.mm-pl .n,.mm-pl .v,.mm-pl .tag{font-weight:600;font-size:14px;fill:#fff;paint-order:stroke;stroke:#10205C;stroke-width:4px;stroke-linejoin:round}
.mm-pl .v{font-weight:700}.mm-pl .tag{fill:#FFD35C;font-size:14px}
.mm-pl.large .n,.mm-pl.large .v{font-size:16.5px}.mm-pl.large .act .t{font-size:23px}.mm-pl.large .act .s{font-size:16px}
.mm-pl .pale{opacity:.28}
.mm-pl .hit{stroke:transparent;stroke-width:26;fill:none}
@media (prefers-reduced-motion:reduce){.mm-pl .anim{display:none}.mm-pl .tourne{animation:none}}`;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

// ✓ ou ✗ après un texte du plan : bon ou mauvais signe pour l'économie (rien si sans verdict)
function glyphe(txt, vd) { if (!vd || vd === 'neutre') return; const t = el('tspan', { style: 'fill:var(--vd-' + vd + ');font-weight:700' }, txt); t.textContent = ' ' + FR.GLYPHE[vd]; el('title', {}, t).textContent = FR.VERDICTS[vd]; }
// un réglage trop long passe à la ligne
const lignes = t => t.split(' ').reduce((a, m) => { const d = a.length - 1; if (d >= 0 && (a[d] + ' ' + m).length <= 20) a[d] += ' ' + m; else a.push(m); return a; }, []);
/* Le plan. o : { large, acteurs, surligne: [clés], neutre, palirAutres, sel, palir, clic(k), garderCadre, rouages: { clé: réglage affiché sous le tuyau } }
   sel : l'acteur ou le tuyau choisi ; sa roue tourne, ses tuyaux s'éclairent, et les autres pâlissent si palir est vrai. */
function plan(svg, D, o = {}) {
  const f = o.large ? 'w' : 'm', P = ROUAGES.PLANS[f], L = o.large, mont = o.acteurs || Object.keys(P.n), sur = o.surligne || [], sel = o.sel;
  const lie = k => !!sel && (sel === k || META[k][1] === sel || META[k][2] === sel), vif = k => sel === k || sur.concat(META[sel] ? sel : []).some(x => META[x][1] === k || META[x][2] === k);
  const activer = (g, k) => { if (!o.clic) return; g.onclick = () => o.clic(k); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.clic(k); } }; };
  svg.innerHTML = ''; svg.classList.add('mm-pl'); svg.classList.toggle('large', !!L); if (!o.garderCadre) svg.setAttribute('viewBox', '0 0 ' + P.vb.join(' '));
  const defs = el('defs', {}, svg), pre = (svg.id || 'mm') + '-';
  [['w', COUL[0]], ['b', COUL[1]], ['r', COUL[-1]], ['h', COUL.hl]].forEach(c => { const m = el('marker', { id: pre + c[0], viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 3, markerHeight: 3, orient: 'auto', markerUnits: 'strokeWidth' }, defs); el('path', { d: 'M0 0 L10 5 L0 10 z', fill: c[1] }, m); });
  D.fl.forEach(x => {
    if (mont.indexOf(x.de) < 0 || mont.indexOf(x.a) < 0) return;
    const k = x.k, c = ROUAGES.chemin(f, k, x.de, x.a), d = c.d, hl = sur.indexOf(k) >= 0, s = o.neutre ? 0 : x.sens, ec = ep(x.v, f) * (hl || lie(k) ? 1.25 : 1), tag = o.rouages && o.rouages[k];
    const g = el('g', { class: 'fl' + (sel === k ? ' sel' : '') + (sur.length && !hl && o.palirAutres || o.palir && sel && !lie(k) ? ' pale' : ''), tabindex: o.clic ? 0 : -1, role: o.clic ? 'button' : 'presentation', 'data-k': k }, svg);
    el('path', { d, class: 'hit' }, g);
    if (lie(k)) el('path', { d, class: 'halo', 'stroke-width': ec + 7 }, g);
    el('path', { d, class: 'l', stroke: hl ? COUL.hl : COUL[s], 'stroke-width': ec, 'marker-end': `url(#${pre}${hl ? 'h' : s > 0 ? 'b' : s < 0 ? 'r' : 'w'})` }, g);
    el('path', { d, class: 'anim', 'stroke-width': Math.max(1.2, ec * .36) }, g);
    const q = P.t[k], tx = q[3] ? q[0] : c.m[0] + q[0], pas = L ? 17 : 14.5, ty = (q[3] ? q[1] : c.m[1] + q[1]) - (tag && q[1] < -20 && !q[3] ? pas : 0), at = { x: tx, 'text-anchor': q[2] };
    el('text', Object.assign({ y: ty, class: 'n', style: hl ? 'fill:' + COUL.hl : '' }, at), g).textContent = (L ? '' : k === 'importations' ? '↓ ' : k === 'exportations' ? '↑ ' : '') + META[k][0];
    const v = el('text', Object.assign({ y: ty + pas, class: 'v' }, at), g); el('tspan', { fill: hl ? COUL.hl : '#fff' }, v).textContent = fmt(x.v) + ' Md€' + (o.neutre ? '' : ' ');
    if (!o.neutre && x.sens) { el('tspan', { fill: COUL[x.sens] }, v).textContent = fmtD(x); glyphe(v, x.vd); }
    if (tag) (q[2] === 'middle' ? [tag] : lignes(tag)).forEach((t, i) => { el('text', Object.assign({ y: ty + (2 + i) * pas, class: 'tag' }, at), g).textContent = t; });
    activer(g, k);
  });
  mont.forEach(k => {
    const b = ROUAGES.boite(f, k), h0 = o.neutre ? P.h : b.h, [cx, cy] = P.n[k], x = D.ind[k], on = vif(k), ligne = (L ? 20 : 15), y1 = b.y + P.fs * 1.1;
    const g = el('g', { class: 'act' + (on ? ' on' : '') + (sel === k ? ' sel' : ''), tabindex: o.clic ? 0 : -1, role: o.clic ? 'button' : 'presentation', 'data-k': k }, svg);
    el('g', {}, g).innerHTML = ROUAGES.roue(k, cx, cy, P.e, on);
    el('rect', { x: b.x, y: b.y, width: b.w, height: h0, class: 'cadre' }, g);
    el('text', { x: cx, y: y1, class: 't', 'text-anchor': 'middle' }, g).textContent = ACTEURS[k].t;
    const s = el('text', { x: cx, y: y1 + ligne, class: 's', 'text-anchor': 'middle' }, g);
    if (k === 'men') {
      s.textContent = o.neutre ? '31 millions de foyers' : "pouvoir d'achat";
      if (!o.neutre) { const m = Math.max(2, Math.max.apply(null, x.dec.map(Math.abs))), p = (b.w - 20) / 10, h = L ? 17 : 14, y0 = b.y + b.h - h - 4;
        x.dec.forEach((v, d) => { const q = Math.abs(v) / m * h; el('rect', { x: b.x + 11.5 + d * p, y: v >= 0 ? y0 - q : y0, width: p * .7, height: Math.max(1, q), fill: v >= 0 ? COUL[1] : COUL[-1] }, g); });
        el('line', { x1: b.x + 9, x2: b.x + b.w - 9, y1: y0, y2: y0, stroke: 'rgba(232,238,255,.45)' }, g); }
    } else if (o.neutre) s.textContent = ACTEURS[k].dit;
    else { s.textContent = ACTEURS[k].ind + FR.pct(x.v); glyphe(s, x.vd); }
    activer(g, k);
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
    + `<div class="plus"><p>${textes[f.k][0]} ${textes[f.k][1]}</p><p class="vd-p">${FR.icone(f.k, f.vd || (FR.estNeutre(f.k) ? 'neutre' : null), { span: true })}<span>${f.vd ? '<b>' + FR.VERDICTS[f.vd] + '.</b> ' : FR.estNeutre(f.k) ? '<b>' + FR.VERDICTS.neutre + '.</b> ' : ''}${FR.SIGNES[f.k].t}</span></p><p>${D.compare.sans} : ${fmt(f.v0)} Md€.</p><button class="aller" data-aller="${autre}">Voir ${ACTEURS[autre].le} →</button></div></li>`;
  const e = D.fl.filter(f => f.a === act).sort((a, b) => b.v - a.v).map(f => ligne(f, f.de, 'versé par'));
  const s = D.fl.filter(f => f.de === act).sort((a, b) => b.v - a.v).map(f => ligne(f, f.a, 'pour'));
  return `<h3 class="mm-sens">Ce qu'il reçoit</h3><ul class="mm-flux">${e.join('')}</ul><h3 class="mm-sens">Ce qu'il verse</h3><ul class="mm-flux">${s.join('')}</ul>`;
}

/* La visite pas à pas. Chaque étape : acteurs montrés, tuyaux allumés, titre, texte (fonctions de D) et « le mot à retenir ». */
const V = (D, k) => fmt(D.fl.find(f => f.k === k).v);
const ETAPES = [
  { a: ['men', 'ent'], y: [424, 172], h: [], t: () => "L'argent circule comme dans des tuyaux",
    p: () => "Imaginez l'économie du pays comme une machine. L'argent y circule entre quelques grands acteurs, dans des tuyaux plus ou moins gros. Commençons par les deux principaux : <b>les ménages</b>, c'est-à-dire vous et les 31 millions de foyers du pays, et <b>les entreprises</b>, où l'on travaille et où l'on fait ses achats." },
  { a: ['men', 'ent'], y: [424, 172], h: ['revenus'], t: () => 'Les entreprises vous paient',
    p: D => `Quand vous travaillez, l'entreprise vous verse un salaire. Elle paie aussi les indépendants qui travaillent pour elle et verse des dividendes à ceux qui possèdent ses actions. En un an, ce tuyau transporte environ <b>${V(D, 'revenus')} milliards d'euros</b>.` },
  { a: ['men', 'ent'], y: [424, 172], h: ['conso'], t: () => 'Vous dépensez cet argent chez elles',
    p: D => `Avec ce revenu, vous faites vos courses, payez un loyer, partez en vacances. Tout cela revient aux entreprises : <b>${V(D, 'conso')} milliards</b> par an. L'argent a fait une boucle.`,
    mot: ['Le circuit', "Ce que l'un dépense, c'est ce qu'un autre gagne. Si les ménages dépensent plus, les entreprises vendent plus, embauchent, et les salaires suivent. C'est pour ça qu'on parle de circuit."] },
  { a: ['men', 'ent', 'apu'], y: [184, 412], h: ['impM'], t: () => "L'État prélève sur les ménages",
    p: D => `Une partie de vos revenus part en impôts : l'impôt sur le revenu, la CSG prélevée sur la fiche de paie, et la TVA, payée à chaque achat sans qu'on la voie. Au total, <b>${V(D, 'impM')} milliards</b>.` },
  { a: ['men', 'ent', 'apu'], y: [184, 412], h: ['impE'], t: () => '… et sur les entreprises',
    p: D => `Les entreprises paient aussi : impôt sur leurs bénéfices, cotisations patronales sur chaque salaire, impôts sur la production. <b>${V(D, 'impE')} milliards</b>.`,
    mot: ['Les prélèvements obligatoires', "L'ensemble des impôts et des cotisations. En France, ils représentent un peu plus de 40 % de la richesse produite chaque année, l'un des niveaux les plus élevés au monde."] },
  { a: ['men', 'ent', 'apu'], y: [184, 412], h: ['presta'], t: () => "Puis l'État redistribue",
    p: D => `L'essentiel revient aux ménages : retraites, allocations familiales, indemnités chômage, remboursements de soins, et salaires des fonctionnaires (enseignants, soignants, policiers…). <b>${V(D, 'presta')} milliards</b>.` },
  { a: ['men', 'ent', 'apu'], y: [184, 412], h: ['commandes'], t: () => "Et il achète aux entreprises",
    p: D => `L'État commande des routes, des hôpitaux, du matériel militaire, et verse des aides aux entreprises : <b>${V(D, 'commandes')} milliards</b>. Quand l'État commande, les entreprises produisent tout de suite : c'est le levier le plus direct sur l'activité.` },
  { a: ['men', 'ent', 'rdm'], y: [424, 390], h: ['importations'], t: () => "Une partie de l'argent part à l'étranger",
    p: D => `Téléphone, voiture, vêtements, pétrole : une bonne part de ce que nous achetons est fabriquée ailleurs. Ces <b>${V(D, 'importations')} milliards</b> font travailler des entreprises étrangères.`,
    mot: ['La fuite', "Chaque euro dépensé en produits importés sort du circuit français. C'est pour ça qu'une relance profite en partie à nos voisins."] },
  { a: ['men', 'ent', 'rdm'], y: [424, 390], h: ['exportations'], t: () => "Et l'étranger nous achète",
    p: D => `Avions, parfums, vins, voyages en France : les étrangers achètent aussi français, pour <b>${V(D, 'exportations')} milliards</b>. Cet argent entre dans le circuit. Il dépend de la santé de nos clients et de nos prix face à ceux des concurrents.` },
  { a: ['men', 'ent', 'apu', 'mar'], y: [0, 596], h: ['epargne'], t: () => 'Les ménages mettent de côté',
    p: D => `Ce que les ménages ne dépensent pas, ils l'épargnent : livret A, assurance-vie, remboursement d'un crédit immobilier. <b>${V(D, 'epargne')} milliards</b>. Cette épargne est prêtée, notamment à l'État, par l'intermédiaire des banques et des marchés.` },
  { a: ['apu', 'mar'], y: [0, 320], h: ['emprunt', 'interets'], t: () => "Quand l'État dépense plus qu'il ne prélève",
    p: D => `Il emprunte la différence : <b>${V(D, 'emprunt')} milliards</b> cette année. Puis il paie des intérêts à ses prêteurs : <b>${V(D, 'interets')} milliards</b>. Plus la dette est grosse et les taux élevés, plus ce tuyau-là grossit, au détriment des autres dépenses.`,
    mot: ['Le déficit et la dette', "Le déficit, c'est ce que l'État emprunte en un an. La dette, c'est le total de tout ce qu'il a emprunté et pas encore remboursé. Un déficit, chaque année, fait grossir la dette."] },
  { a: ['men', 'ent', 'apu', 'rdm', 'mar'], y: [0, 838], prog: true, t: D => D.compare.titre,
    p: (D, an) => { const top = D.fl.filter(f => f.sens !== 0).sort((a, b) => Math.abs(b.dv / b.v0) - Math.abs(a.dv / a.v0)).slice(0, 3), dec = D.ind.men.dec;
      return `Maintenant, comparons avec ${D.compare.france}, en ${an}. Les tuyaux <b class="up">en bleu</b> grossissent, ceux <b class="down">en rouge</b> rétrécissent. ` + (top.length ? 'Ce qui change le plus : ' + top.map(f => `<b class="${f.dv > 0 ? 'up' : 'down'}">${f.nom.toLowerCase()} ${f.dv > 0 ? '+' : '−'}${fmt(Math.abs(f.dv))} milliards</b>`).join(', ') + '. ' : 'Presque aucun tuyau ne change de taille. ')
        + `Pour les ménages, le pouvoir d'achat ${dec[0] >= 0 ? 'augmenterait' : 'baisserait'} de ${FR.fmt(Math.abs(dec[0]), 1)} % pour les 10 % les plus modestes et ${dec[9] >= 0 ? 'augmenterait' : 'baisserait'} de ${FR.fmt(Math.abs(dec[9]), 1)} % pour les 10 % les plus aisés : ce sont les petites barres dans la case des ménages.`; } },
  { a: ['men', 'ent', 'apu', 'rdm', 'mar'], y: [0, 838], fin: true, t: () => 'Vous savez lire la machine',
    p: () => "La taille de chaque tuyau, c'est l'argent qu'il transporte en un an. Sa couleur dit si le programme le fait grossir ou rétrécir. Vous pouvez maintenant explorer par vous-même : touchez un acteur pour voir tout ce qu'il reçoit et tout ce qu'il verse, ou un tuyau pour son explication." } ];

function visite(boite, D, o) {
  let n = o.depart || 0, vb = ETAPES[n].y.slice();
  boite.innerHTML = `<div class="mm-visite"><div class="mm-prog" aria-hidden="true"><i></i></div><p class="mm-num"></p><div class="mm-v-schema"><svg class="mm-v-svg" role="img"></svg></div>
    <div class="mm-v-texte" aria-live="polite"></div><div class="mm-v-nav"><button class="mm-prec">Précédent</button><button class="mm-suiv">Suivant</button></div><button class="mm-quitter">Quitter la visite</button></div>`;
  const svg = boite.querySelector('svg'), red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cadrer = c => { const d = vb.slice(), t0 = performance.now(); const pas = t => { const k = red ? 1 : Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - k, 3); vb = [d[0] + (c[0] - d[0]) * e, d[1] + (c[1] - d[1]) * e]; svg.setAttribute('viewBox', '0 ' + vb[0] + ' 360 ' + vb[1]); if (k < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); };
  const rendre = () => {
    const E = ETAPES[n], an = o.an();
    plan(svg, D, { acteurs: E.a, surligne: E.h || [], neutre: !E.prog && !E.fin, garderCadre: true, clic: E.fin ? k => o.explorer(k) : null });
    svg.setAttribute('viewBox', '0 ' + vb[0] + ' 360 ' + vb[1]); cadrer(E.y);
    svg.setAttribute('aria-label', 'Schéma : ' + E.a.map(k => ACTEURS[k].t).join(', '));
    boite.querySelector('.mm-prog i').style.width = ((n + 1) / ETAPES.length * 100) + '%';
    boite.querySelector('.mm-num').textContent = 'Étape ' + (n + 1) + ' sur ' + ETAPES.length;
    boite.querySelector('.mm-v-texte').innerHTML = `<h2>${E.t(D)}</h2><p>${E.p(D, an)}</p>` + (E.mot ? `<aside class="mm-mot"><b>Le mot à retenir : ${E.mot[0]}</b>${E.mot[1]}</aside>` : '');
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

if (window.ROUAGES) window.MACHINE_MOBILE = { plan, carte, listes, visite, ACTEURS, META, fmtD, COUL, NB_ETAPES: ETAPES.length };
})();
