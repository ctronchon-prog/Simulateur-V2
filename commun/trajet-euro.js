/* « Où passe un euro ? » (page « Expliquer ») : cent pièces d'un centime. Celles que l'État touchait déjà, puis celles que le ralentissement lui fait perdre, tombent ; il reste les autres.
   Données : commun/euro.js, tiré du modèle par outils/precalculer-euro.js. EURO_VUE.montrer() affiche la vue, appelée par commun/page-expliquer.js. */
(function () {
'use strict';
const F = FR, $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
// t : la décision ; taille : ce qui est testé ; deja, perdu, gagne : ce que montre chaque étape ; x : pourquoi
const D = {
  tva: { t: 'Relever la TVA', taille: 'un taux normal relevé de 1 point, de 20 à 21 %', perdu: 'Les prix montent : les ménages achètent moins, et l\'État relève les pensions et les aides qui suivent les prix',
    x: 'La TVA fait monter les prix. Comme les pensions et les aides suivent les prix, l\'État en rend une partie.' },
  impot: { t: 'Relever l\'impôt sur le revenu', taille: '10 milliards d\'euros d\'impôt en plus par an', perdu: 'Les ménages achètent un peu moins : moins de TVA et d\'emplois',
    x: 'Cet impôt est payé surtout par des ménages aisés. Ils réduisent leurs économies plus que leurs achats.' },
  societes: { t: 'Relever l\'impôt sur les sociétés', taille: 'un taux relevé de 2 points, de 25 à 27 %', perdu: 'Les entreprises investissent moins et s\'installent un peu moins en France',
    x: 'L\'impôt réduit ce que les entreprises gardent pour investir. L\'activité baisse peu les premières années.' },
  postes: { t: 'Supprimer des postes publics', taille: '100 000 postes publics supprimés', deja: 'Les cotisations et la CSG prises sur ces salaires : l\'État les touchait déjà', perdu: 'L\'activité ralentit : moins d\'impôts, plus d\'allocations chômage',
    x: 'Un salaire public versé revient en partie à l\'État le jour même, en cotisations. Le reste est surtout dépensé, et les emplois supprimés ne sont pas remplacés tout de suite ailleurs.' },
  aides: { t: 'Baisser les aides aux plus modestes', taille: '10 milliards d\'euros d\'aides en moins par an', perdu: 'Les achats baissent : moins de TVA, moins d\'emplois, moins d\'impôts',
    x: 'Les ménages modestes dépensent presque tout ce qu\'ils touchent. Chaque euro retiré manque vite dans les magasins.' },
  pensions: { t: 'Moins augmenter les pensions', taille: 'des pensions relevées de 2 points de moins que les prix', deja: 'La CSG prise sur les pensions : l\'État la touchait déjà', perdu: 'Les retraités achètent moins : moins de TVA, moins d\'emplois',
    x: 'Les retraités mettent plus d\'argent de côté que les ménages modestes. Leurs achats baissent donc moins.' },
  chantiers: { t: 'Réduire les chantiers publics', taille: '10 milliards d\'euros de travaux en moins par an', perdu: 'Les entreprises du bâtiment perdent des commandes : moins d\'emplois et d\'impôts',
    x: 'Une école ou une ligne de train en moins, ce sont des commandes perdues tout de suite. Plus tard, le pays produit aussi un peu moins bien.' },
  age: { t: 'Repousser l\'âge de la retraite', taille: 'un an de travail en plus', perdu: 'Au début, l\'emploi ne suit pas : certains restent au chômage au lieu d\'être à la retraite', gagne: 'Plus de personnes travaillent : elles paient des cotisations et des impôts',
    x: 'C\'est la décision qui change le plus avec le temps. Les premières années, tous ne gardent pas leur emploi. Ensuite, ceux qui travaillent plus longtemps rapportent plus que les pensions économisées.' }
};
const IDS = Object.keys(D), LECTURES = ['L\'offre', 'Les deux', 'La demande'], ANS = [2030, 2036], S = { d: 'tva', l: 1, a: 0 };
let minuteries = [], faite = false;
const lu = (d, l = S.l, a = S.a) => { const o = EURO.decisions[d][a], r = o.reste[l]; return { r, deja: o.deja, perdu: 100 - o.deja - r, pib: o.pib[l], dette: o.dette[l] }; };
const cts = n => Math.abs(n) + (Math.abs(n) > 1 ? ' centimes' : ' centime'), pts = x => F.fmt(Math.abs(x), 1) + (Math.abs(x) >= 2 ? ' points' : ' point');

function construire() {
  faite = true;
  $('#eu-d').innerHTML = IDS.map(i => `<button type="button" data-d="${i}">${D[i].t}</button>`).join('');
  $('#eu-l').innerHTML = LECTURES.map((t, i) => `<button type="button" data-l="${i}">${t}</button>`).join('');
  $('#eu-a').innerHTML = ['Trois ans après', 'Neuf ans après'].map((t, i) => `<button type="button" data-a="${i}">${t}</button>`).join('');
  const choisir = (e, k, f) => { const b = e.target.closest('button'); if (b) { S[k] = f(b.dataset[k]); dessiner(true); } };
  $('#eu-d').onclick = e => choisir(e, 'd', String); $('#eu-l').onclick = e => choisir(e, 'l', Number); $('#eu-a').onclick = e => choisir(e, 'a', Number);
  $('#eu-huit').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.d = b.dataset.d; dessiner(true); const h = $('#eu-t2'); if (h.getBoundingClientRect().top < 60 || h.getBoundingClientRect().top > innerHeight - 200) h.scrollIntoView({ block: 'start' }); };
  $('#eu-rejouer').onclick = () => dessiner(true);
  const s = EURO.tresor.depense; $('#eu-tresor').textContent = 'Un repère : pour un même panier de dépenses, le modèle du ministère de l\'Économie garde ' + s.mesange.coute[1] + ' centimes d\'un euro après deux ans et ' + s.mesange.coute[3] + ' après dix ans. Celui du site en garde ' + s.site.coute[1] + ' et ' + s.site.coute[3] + '. ';
}
// Les pièces : d'abord celles qui restent, puis celles que l'État touchait déjà, puis celles qui se perdent ; au-delà de cent (ou en dessous de zéro), de petites pièces sous la grille
function pieces(v) {
  const r = Math.max(0, Math.min(100, v.r)), bord = Math.min(100, r + v.deja), plus = v.r > 100 ? v.r - 100 : v.r < 0 ? -v.r : 0, lignes = Math.ceil(plus / 20), h = 308 + (plus ? 26 + lignes * 15 : 0);
  let s = '';
  for (let i = 0; i < 100; i++) { const x = 19 + (i % 10) * 30, y = 19 + Math.floor(i / 10) * 30, k = i < r ? 'reste' : i < bord ? 'deja' : 'perdu';
    s += `<g class="pc ${k}" transform="translate(${x} ${y})"><circle class="trou" r="11"/><g class="or" style="--i:${k === 'deja' ? i - r : k === 'perdu' ? i - bord : 0}"><circle r="12.5"/><text y="4.6" text-anchor="middle">1</text></g></g>`; }
  if (plus) { s += `<text class="eu-pl" x="6" y="322">${v.r > 100 ? 'Et ' + cts(plus) + ' de plus' : 'Et ' + cts(plus) + ' de plus à trouver'}</text>`;
    for (let i = 0; i < plus; i++) s += `<circle class="petite ${v.r > 100 ? 'gain' : 'manque'}" style="--i:${i}" cx="${12 + (i % 20) * 15}" cy="${338 + Math.floor(i / 20) * 15}" r="5.6"/>`; }
  const svg = $('#eu-svg'); svg.setAttribute('viewBox', '0 0 308 ' + h); svg.innerHTML = s; return svg;
}
function dessiner(anime) {
  const d = D[S.d], v = lu(S.d), svg = pieces(v), calme = !anime || matchMedia('(prefers-reduced-motion:reduce)').matches;
  [['#eu-d', 'd', S.d], ['#eu-l', 'l', S.l], ['#eu-a', 'a', S.a]].forEach(([q, k, x]) => document.querySelectorAll(q + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(x))));
  const b = $('#eu-d [aria-pressed=true]'), boite = $('#eu-d'); if (boite.scrollWidth > boite.clientWidth) boite.scrollTo({ left: b.offsetLeft - boite.offsetLeft - 16, behavior: calme ? 'auto' : 'smooth' });
  const etapes = [['or', '100', 'Ce que la décision rapporte sur le papier']];
  if (v.deja) etapes.push(['deja', '−' + v.deja, d.deja]);
  if (v.perdu > 0) etapes.push(['perdu', '−' + v.perdu, d.perdu]);
  if (v.perdu < 0) etapes.push(['gain', '+' + -v.perdu, d.gagne || 'L\'activité repart et rapporte des impôts']);
  etapes.push(['reste', String(v.r).replace('-', '−'), v.r > 0 ? (v.r > 1 ? 'centimes restent' : 'centime reste') + ' dans les caisses, pour un euro annoncé' : 'Il ne reste rien : l\'État perd plus qu\'il n\'économise']);
  $('#eu-pas').innerHTML = etapes.map(e => `<li class="${e[0]}"><b>${e[1]}</b><span>${e[2]}</span></li>`).join('');
  $('#eu-t2').textContent = d.t; $('#eu-taille').textContent = 'Décision testée : ' + d.taille + '.';
  $('#eu-dit').textContent = (v.r > 0 ? 'Sur un euro, il reste ' + cts(v.r) + ' ' : 'Sur un euro, il ne reste rien ') + (S.a ? 'neuf ans après.' : 'trois ans après.');
  $('#eu-pq').textContent = d.x;
  const x = Math.round(v.dette * 10) / 10, p = Math.round(v.pib * 10) / 10;
  $('#eu-dette').innerHTML = `<b>Et la dette ?</b> ` + (x === 0 ? `En ${ANS[S.a]}, elle ne bouge presque pas.` : `En ${ANS[S.a]}, elle ${x > 0 ? 'monte' : 'baisse'} de ${pts(x)} de PIB.`) + ' ' +
    (x > 0 ? `Elle se mesure par rapport au PIB, et le PIB a baissé de ${F.fmt(Math.abs(v.pib), 1)} %. Il reste trop peu d'euros pour compenser cette baisse : voilà comment des économies peuvent faire monter la dette.`
      : x === 0 ? (v.pib < 0 ? 'Les euros gagnés la font baisser, le recul du PIB la fait monter, et les deux se compensent.' : 'Le PIB change peu, et l\'État n\'a pas encore gagné grand-chose.')
      : S.d === 'tva' ? `Le PIB recule de ${F.fmt(Math.abs(v.pib), 1)} %, mais les prix montent : la même dette pèse donc moins lourd face à un PIB compté en euros.`
      : p < 0 ? `Le PIB recule de ${F.fmt(Math.abs(v.pib), 1)} %, mais il reste assez d'euros pour l'emporter.` : p > 0 ? `Le PIB monte de ${F.fmt(v.pib, 1)} %, ce qui aide aussi.` : 'Le PIB, lui, change très peu.');
  const m = Math.max(100, ...IDS.map(i => lu(i).r)); // la barre la plus longue donne l'échelle
  $('#eu-huit').innerHTML = IDS.map(i => { const w = lu(i), r = Math.max(0, w.r), large = k => (k / m * 100) + '%'; return `<li><button type="button" data-d="${i}"${i === S.d ? ' aria-pressed="true"' : ' aria-pressed="false"'}><span>${D[i].t}</span><span class="piste" aria-hidden="true"><i class="reste" style="width:${large(Math.min(100, r))}"></i>${w.r > 100 ? `<i class="gain" style="width:${large(w.r - 100)}"></i>` : `<i class="creux" style="width:${large(100 - r)}"></i>`}</span><b>${String(w.r).replace('-', '−')}</b></button></li>`; }).join('');
  // Le trajet : les pièces tombent groupe par groupe, et chaque ligne du calcul s'allume avec elles
  minuteries.forEach(clearTimeout); minuteries = []; const lis = [...$('#eu-pas').children];
  svg.setAttribute('class', calme ? 'fini' : ''); lis.forEach((li, i) => li.classList.toggle('vu', calme || i === 0));
  if (calme) return;
  let t = 700; const plus = (f, n) => { minuteries.push(setTimeout(f, t)); t += n; };
  etapes.forEach((e, i) => { if (!i) return; plus(() => { svg.classList.add('v-' + e[0]); if (e[0] === 'reste') svg.classList.add('fini'); lis[i].classList.add('vu'); }, e[0] === 'perdu' || e[0] === 'deja' ? 1500 : 900); });
}
// Le trajet se joue quand les pièces sont à l'écran, pas avant
let veille; window.EURO_VUE = { montrer() { if (!faite) construire(); dessiner(false); if (veille) veille.disconnect(); if (!('IntersectionObserver' in window)) return;
  veille = new IntersectionObserver(l => { if (l[l.length - 1].isIntersecting) { veille.disconnect(); dessiner(true); } }, { threshold: 0.6 }); veille.observe($('#eu-svg')); } };
})();
