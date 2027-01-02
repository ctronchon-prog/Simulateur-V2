/* Le film des cinq ans (page « Comparer ») : les dix programmes partent du même point, la France de 2026, et se déplacent année après année jusqu'en 2032.
   Mêmes séries que le reste de la page (VIVANT), donc mêmes réglages. FILM.maj() : à rappeler quand un réglage ou le candidat choisi change.
   Avant le départ, les deux axes s'affichent seuls, en grand. Ensuite chaque portrait reste au bout de sa ligne, même s'il en cache un autre. */
(function () {
'use strict';
const F = window.FR, $ = s => document.querySelector(s), IDS = F.CANDIDATS.map(c => c.id), DEBUT = 2026, FIN = 2032, NB = F.NB;
const AXES = { dE: { n: 'Emplois en plus ou en moins, face à une France sans changement', u: 'milliers', d: 0, e: true, f: v => Math.abs(v) < 5 ? 'presque autant d\'emplois' : F.milliers(v) + ' emplois ' + (v > 0 ? 'de plus' : 'de moins') }, debt: { n: 'Dette publique', u: '% du PIB', d: 0, f: v => F.pct(v, 0) + ' du PIB' }, y: { n: 'Richesse produite, face à une France sans changement', u: '%', d: 1, e: true, f: v => F.spct(v) },
  bas10: { n: 'Pouvoir d\'achat des 10 % les plus modestes', u: '%', d: 1, e: true, f: v => F.spct(v) }, haut10: { n: 'Pouvoir d\'achat des 10 % les plus aisés', u: '%', d: 1, e: true, f: v => F.spct(v) } };
const VUES = [
  { n: 'Plus aisés et plus modestes', x: 'haut10', y: 'bas10', axes: [['les plus aisés', 'perdent'], ['les plus aisés', 'gagnent'], ['les plus modestes', 'gagnent'], ['les plus modestes', 'perdent']], sens: 'Vers la droite, les 10 % les plus aisés gagnent. Vers le haut, les 10 % les plus modestes gagnent.', bg: 'les deux perdent', hd: 'les deux gagnent', dit: (x, y) => 'pouvoir d\'achat des plus aisés ' + x + ', des plus modestes ' + y },
  { n: 'Emplois et dette', x: 'dE', y: 'debt', axes: [['moins', 'd\'emplois'], ['plus', 'd\'emplois'], ['plus', 'de dette'], ['moins', 'de dette']], sens: 'Vers la droite, plus d\'emplois. Vers le bas, moins de dette.', bd: 'plus d\'emplois, moins de dette', hg: 'moins d\'emplois, plus de dette', dit: (x, y) => x + ', dette à ' + y },
  { n: 'Richesse et plus modestes', x: 'y', y: 'bas10', axes: [['pays', 'moins riche'], ['pays', 'plus riche'], ['les plus modestes', 'gagnent'], ['les plus modestes', 'perdent']], sens: 'Vers la droite, un pays plus riche. Vers le haut, les 10 % les plus modestes gagnent.', bg: 'pays moins riche, modestes perdants', hd: 'pays plus riche, modestes gagnants', dit: (x, y) => 'richesse ' + x + ', pouvoir d\'achat des plus modestes ' + y }
];
// k : 0, les deux axes seuls et en grand ; 1, le graphique. ph, pv : ce qui est déjà tracé de l'axe horizontal et de l'axe vertical
const S = { vue: 0, t: DEBUT, joue: false, k: 0, ph: 1, pv: 1, tps: 0 }, nom = {}, vues = new Set(); let L = 0, H = 0, ech, dernier = 0;
const doux = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const lent = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const serie = (i, k) => i !== 'ref' ? VIVANT.serie(i, k) : AXES[k].e ? F.A.map(() => 0) : F.serie('ref', k);
const lire = (i, k, t) => { const s = serie(i, k), a = Math.min(FIN - DEBUT, Math.max(0, t - DEBUT)), n = Math.floor(a), d = F.A.indexOf(DEBUT); return n >= FIN - DEBUT ? s[d + n] : s[d + n] + (s[d + n + 1] - s[d + n]) * (a - n); };

function rondes(lo, hi) { const pas = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(p => (hi - lo) / p <= 7) || 2000, l = []; for (let v = Math.ceil(lo / pas) * pas; v <= hi + 1e-9; v += pas) l.push(v); return l; }
function cadre() { // échelles fixes pour tout le film : ce sont les portraits qui bougent, pas le cadre
  const V = VUES[S.vue], z = $('#film-plan'), g = L < 560 ? 34 : 46, tout = ['ref'].concat(IDS), dom = k => { const l = [].concat(...tout.map(i => Array.from({ length: FIN - DEBUT + 1 }, (_, n) => lire(i, k, DEBUT + n)))), a = Math.min(...l), b = Math.max(...l), m = (b - a) * 0.1 || 1; return [a - m, b + m]; };
  const [x0, x1] = dom(V.x), [y0, y1] = dom(V.y), X = v => g + (v - x0) / (x1 - x0) * (L - g - 12), Y = v => H - 34 - (v - y0) / (y1 - y0) * (H - 34 - 30); ech = { X, Y };
  const nb = (v, k) => (AXES[k].e ? F.sgn(v, 0) : F.fmt(v, 0)) + (AXES[k].d === 1 && v % 1 ? ',5' : '');
  $('#film-fond').innerHTML = rondes(x0, x1).map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="26" y2="${H - 32}"${AXES[V.x].e && v === 0 ? ' class="z"' : ''}/><text x="${X(v)}" y="${H - 16}" text-anchor="middle">${nb(v, V.x)}</text>`).join('') + rondes(y0, y1).map(v => `<line y1="${Y(v)}" y2="${Y(v)}" x1="${g - 4}" x2="${L - 8}"${AXES[V.y].e && v === 0 ? ' class="z"' : ''}/><text x="${g - 9}" y="${Y(v) + 4}" text-anchor="end">${nb(v, V.y)}</text>`).join('')
    + [['bg', g + 6, H - 42, 'start'], ['bd', L - 12, H - 42, 'end'], ['hg', g + 6, 40, 'start'], ['hd', L - 12, 40, 'end']].map(c => V[c[0]] ? `<text class="coin" x="${c[1]}" y="${c[2]}" text-anchor="${c[3]}">${V[c[0]]}</text>` : '').join('');
  $('#film-an').classList.toggle('g', !!V.hd); $('#film-y').textContent = '↑ ' + AXES[V.y].n + ', en ' + AXES[V.y].u; $('#film-x').textContent = AXES[V.x].n + ', en ' + AXES[V.x].u + ' →';
  $('#film-note').textContent = 'Le centre du portrait donne la valeur. Deux portraits qui se chevauchent ont presque le même résultat.' + (V.y === 'debt' ? ' ' + F.notePrets() : '');
}
/* Les deux axes en grand, avant le départ. Leur croisement est la France de 2026 : il glisse ensuite jusqu'à sa vraie place dans le graphique. */
function axes() {
  const V = VUES[S.vue], s = $('#film-axes'), k = doux(S.k), T = L < 560 ? 16 : 27, h = T * 1.25, D = [ech.X(lire('ref', V.x, DEBUT)), ech.Y(lire('ref', V.y, DEBUT))], cx = L / 2 + (D[0] - L / 2) * k, cy = H / 2 + (D[1] - H / 2) * k, [ga, dr, ha, ba] = V.axes;
  s.style.opacity = 1 - doux(S.k * 1.4); if (S.k >= 1) { s.innerHTML = ''; return [cx, cy]; }
  const a = doux(S.ph), b = doux(S.pv), x0 = cx - (cx - 14) * a, x1 = cx + (L - 14 - cx) * a, hy = 2 * h + 26, by = H - 2 * h - 27, y0 = cy - (cy - hy) * b, y1 = cy + (by - cy) * b, f = T * .5;
  const deux = (l, x, y, ou, o, c) => `<text class="${c}" x="${x}" y="${y}" text-anchor="${ou}" font-size="${T}" opacity="${o}"><tspan x="${x}">${l[0]}</tspan><tspan x="${x}" dy="${h}">${l[1]}</tspan></text>`, oa = doux((S.ph - .45) / .55), ob = doux((S.pv - .45) / .55);
  s.innerHTML = (a ? `<path class="h" d="M${x0} ${cy}H${x1}M${x0 + f} ${cy - f}L${x0} ${cy}L${x0 + f} ${cy + f}M${x1 - f} ${cy - f}L${x1} ${cy}L${x1 - f} ${cy + f}"/>` : '') + (b ? `<path class="v" d="M${cx} ${y0}V${y1}M${cx - f} ${y0 + f}L${cx} ${y0}L${cx + f} ${y0 + f}M${cx - f} ${y1 - f}L${cx} ${y1}L${cx + f} ${y1 - f}"/>` : '')
    + deux(ga, 14, cy - h - f - 6, 'start', oa, 'h') + deux(dr, L - 14, cy - h - f - 6, 'end', oa, 'h') + deux(ha, cx, T + 12, 'middle', ob, 'v') + deux(ba, cx, H - h - 17, 'middle', ob, 'v')
    + `<text class="d" x="${cx + 14}" y="${cy + 27}">la France de 2026</text>`;
  return [cx, cy];
}
/* Le nom se met sous le portrait, ou à côté si la place est prise ; sans place, il s'efface. Il garde sa place tant qu'elle est libre, pour ne pas sauter. */
function noms(P, R, r, pose) {
  const c = FRISE.choisi, tot = S.t < DEBUT + .35, pris = [], tous = IDS.slice().sort((a, b) => (b === c) - (a === c));
  tous.forEach(i => { const e = nom[i], b = P[i], w = e.w / 2 + 3, h = e.h / 2, lieux = [[0, r + 11], [r + 6 + w, 0], [-r - 6 - w, 0], [0, -r - 11]];
    const libre = q => { const x = b[0] + q[0], y = b[1] + q[1]; return !tot && x - w > 2 && x + w < L - 2 && y - h > 2 && y + h < H - 2 && IDS.every(j => j === i || Math.abs(P[j][0] - x) > r + w - 2 || Math.abs(P[j][1] - y) > r + h - 2) && (Math.abs(R[0] - x) > w + 9 || Math.abs(R[1] - y) > h + 9) && pris.every(o => Math.abs(o[0] - x) > o[2] + w || Math.abs(o[1] - y) > 2 * h); };
    let n = L < 560 && i !== c ? -1 : e.n >= 0 && libre(lieux[e.n]) ? e.n : lieux.findIndex(libre); if (n < 0 && i === c && !tot) n = 0;
    if (n >= 0) { const q = lieux[n]; pris.push([b[0] + q[0], b[1] + q[1], w]); if (e.o < .05 || pose) e.p = q.slice(); e.p[0] += (q[0] - e.p[0]) * .25; e.p[1] += (q[1] - e.p[1]) * .25; }
    e.n = n; e.o = pose ? +(n >= 0) : e.o + ((n >= 0) - e.o) * .2; e.el.style.transform = `translate(${e.p[0].toFixed(1)}px,${e.p[1].toFixed(1)}px)`; e.el.style.opacity = e.o.toFixed(2); });
}
function image(pose) {
  if (!S.joue) { S.k = S.t > DEBUT ? 1 : 0; S.ph = S.pv = 1; } // à l'arrêt sur 2026, les axes en grand ; ailleurs, le graphique
  const V = VUES[S.vue], r = L < 560 ? 17 : 22, c = FRISE.choisi, P = {}, D = axes(), sort = doux((S.k - .55) / .45); // sort : les portraits sortent du point de départ quand le graphique arrive
  IDS.forEach(i => { P[i] = S.k < 1 ? D : [ech.X(lire(i, V.x, S.t)), ech.Y(lire(i, V.y, S.t))]; });
  const R = S.k < 1 ? D : [ech.X(lire('ref', V.x, S.t)), ech.Y(lire('ref', V.y, S.t))];
  const chemin = i => { let d = ''; for (let a = DEBUT; a < S.t; a += 0.25) d += (d ? 'L' : 'M') + ech.X(lire(i, V.x, a)).toFixed(1) + ' ' + ech.Y(lire(i, V.y, a)).toFixed(1); return d + (d ? 'L' : 'M') + P[i][0].toFixed(1) + ' ' + P[i][1].toFixed(1); };
  $('#film-trace').innerHTML = S.k < 1 ? '' : IDS.map(i => `<path d="${chemin(i)}"${i === c ? ' class="on"' : ''}/>`).join('');
  $('#film-plan').classList.toggle('debut', !sort); $('#film-fond').style.opacity = $('#film-an').style.opacity = doux((S.k - .3) / .7);
  $('#film-r').style.transform = `translate(${R[0].toFixed(1)}px,${R[1].toFixed(1)}px) rotate(45deg)`;
  document.querySelectorAll('.film-p').forEach(b => { const p = P[b.dataset.c]; b.style.width = b.style.height = 2 * r + 'px'; b.style.transform = `translate(${(p[0] - r).toFixed(1)}px,${(p[1] - r).toFixed(1)}px)` + (sort < 1 ? ` scale(${sort.toFixed(2)})` : ''); b.setAttribute('aria-pressed', b.dataset.c === c); });
  noms(P, R, r, pose);
  const an = String(Math.floor(S.t + 0.001)); if (S.joue && S.k >= 1 && $('#film-dit').textContent !== 'En ' + an) $('#film-dit').textContent = 'En ' + an;
  $('#film-an').textContent = an; $('#film-t').value = S.t;
}
function dire() { const V = VUES[S.vue], a = Math.round(S.t), c = FRISE.choisi, d = i => V.dit(AXES[V.x].f(lire(i, V.x, a)), AXES[V.y].f(lire(i, V.y, a)));
  $('#film-dit').textContent = a === DEBUT ? V.sens + (S.joue ? '' : c ? ' Lancez le film pour suivre ' + F.nomComplet(c) + '.' : ' Lancez le film.') : c ? F.nomComplet(c) + ' en ' + a + ' : ' + d(c) + '.' + (AXES[V.x].e && AXES[V.y].e ? '' : ' Sans changement, la dette serait à ' + AXES[V.y].f(lire('ref', V.y, a)) + '.') : 'En ' + a + '. Touchez un portrait pour lire ses chiffres.'; }
function boucle(h) {
  if (!S.joue) return; const dt = Math.min(60, h - dernier || 16); dernier = h;
  if (S.k < 1) { // d'abord les axes, l'un après l'autre (plus vite si on revoit le film), puis le graphique
    S.tps += dt; const vu = vues.has(S.vue), fin = vu ? 1500 : 4000; S.ph = vu ? 1 : S.tps / 900; S.pv = vu ? 1 : (S.tps - 1400) / 900; S.k = Math.max(0, (S.tps - fin) / 800);
    if (S.k >= 1) { S.k = 1; vues.add(S.vue); } image(); requestAnimationFrame(boucle); return; }
  S.t = Math.min(FIN, S.t + dt / 1500); image(); if (S.t >= FIN) { arreter(); image(true); dire(); } else requestAnimationFrame(boucle); }
function arreter() { S.joue = false; bouton(); }
function bouton() { const b = $('#film-jouer'); b.textContent = S.joue ? 'Pause' : S.t >= FIN ? 'Revoir le film' : S.t > DEBUT ? 'Continuer' : 'Lancer le film'; }
function jouer() {
  if (S.joue) { arreter(); image(true); dire(); return; } if (S.t >= FIN) S.t = DEBUT; S.joue = true; dernier = 0; bouton();
  if (S.t <= DEBUT) { S.t = DEBUT; S.k = S.tps = 0; S.ph = S.pv = +(lent() || vues.has(S.vue)); dire(); } else { S.k = 1; $('#film-dit').textContent = ''; }
  if (lent()) { const pas = () => { if (!S.joue) return; S.k = 1; S.t = Math.min(FIN, Math.floor(S.t) + 1); image(true); if (S.t >= FIN) { arreter(); dire(); } else setTimeout(pas, 1100); }; image(true); setTimeout(pas, S.k ? 900 : 3000); } else requestAnimationFrame(boucle);
}
function mesurer() { IDS.forEach(i => { const e = nom[i]; e.w = e.el.offsetWidth || e.w; e.h = e.el.offsetHeight || e.h; }); const z = $('#film-plan'), l = z.clientWidth; if (!l || l === L) return false; L = l; H = Math.round(l < 560 ? Math.min(440, l * 1.18) : Math.min(560, l * 0.5)); z.style.height = H + 'px'; ['#film-fond', '#film-trace', '#film-axes'].forEach(s => $(s).setAttribute('viewBox', `0 0 ${L} ${H}`)); return true; }
function maj() { if (!$('#film-plan') || !window.VIVANT) return; mesurer(); if (!L) return; $('#film-vues').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === S.vue)); cadre(); if (!S.joue) image(true); bouton(); if (!S.joue) dire(); }
function construire() {
  const z = $('#film-plan'); if (!z) return;
  $('#film-vues').innerHTML = VUES.map((v, i) => `<button type="button" data-v="${i}">${v.n}</button>`).join('');
  z.innerHTML = '<i class="film-r" id="film-r" aria-hidden="true"></i><span class="film-an" id="film-an" aria-hidden="true"></span><svg id="film-fond" aria-hidden="true"></svg><svg id="film-axes" aria-hidden="true"></svg><svg id="film-trace" aria-hidden="true"></svg>' + IDS.map(i => `<button type="button" class="film-p" data-c="${i}" aria-label="${F.nomComplet(i)}" title="${F.nomComplet(i)}">${F.portrait(i).replace('<svg ', '<svg preserveAspectRatio="xMidYMin slice" ')}<span>${F.QUI[i].nom}</span></button>`).join('');
  z.querySelectorAll('.film-p').forEach(b => { nom[b.dataset.c] = { el: b.lastElementChild, w: 0, h: 17, n: 0, p: [0, 0], o: 0 }; });
  $('#film-vues').onclick = e => { const b = e.target.closest('button'); if (b) { S.vue = +b.dataset.v; if (S.joue) { arreter(); S.t = DEBUT; } maj(); } };
  z.onclick = e => { const b = e.target.closest('.film-p'); if (b) FRISE.choisir(b.dataset.c === FRISE.choisi ? null : b.dataset.c); };
  $('#film-jouer').onclick = jouer; $('#film-t').oninput = e => { arreter(); S.t = +e.target.value; image(true); dire(); bouton(); };
  if (window.ResizeObserver) new ResizeObserver(() => { if (mesurer()) { cadre(); image(true); } }).observe(z);
}
construire(); window.FILM = { maj };
})();
