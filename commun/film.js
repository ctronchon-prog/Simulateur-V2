/* Le film des cinq ans (page « Comparer ») : les huit programmes partent du même point, la France de 2026, et se déplacent année après année jusqu'en 2032.
   Mêmes séries que le reste de la page (VIVANT), donc mêmes réglages. FILM.maj() : à rappeler quand un réglage ou le candidat choisi change.
   Les portraits trop proches s'écartent un peu ; un trait les relie à leur vraie place, marquée par un point. */
(function () {
'use strict';
const F = window.FR, $ = s => document.querySelector(s), IDS = F.CANDIDATS.map(c => c.id), DEBUT = 2026, FIN = 2032, NB = F.NB;
const AXES = { dE: { n: 'Emplois en plus ou en moins, face à une France sans changement', u: 'milliers', d: 0, e: true, f: v => Math.abs(v) < 5 ? 'presque autant d\'emplois' : F.milliers(v) + ' emplois ' + (v > 0 ? 'de plus' : 'de moins') }, debt: { n: 'Dette publique', u: '% du PIB', d: 0, f: v => F.pct(v, 0) + ' du PIB' }, y: { n: 'Richesse produite, face à une France sans changement', u: '%', d: 1, e: true, f: v => F.spct(v) },
  bas10: { n: 'Pouvoir d\'achat des 10 % les plus modestes', u: '%', d: 1, e: true, f: v => F.spct(v) }, haut10: { n: 'Pouvoir d\'achat des 10 % les plus aisés', u: '%', d: 1, e: true, f: v => F.spct(v) } };
const VUES = [
  { n: 'Plus aisés et plus modestes', x: 'haut10', y: 'bas10', bg: 'les deux perdent', hd: 'les deux gagnent', dit: (x, y) => 'pouvoir d\'achat des plus aisés ' + x + ', des plus modestes ' + y },
  { n: 'Emplois et dette', x: 'dE', y: 'debt', bd: 'plus d\'emplois, moins de dette', hg: 'moins d\'emplois, plus de dette', dit: (x, y) => x + ', dette à ' + y },
  { n: 'Richesse et plus modestes', x: 'y', y: 'bas10', bg: 'pays moins riche, modestes perdants', hd: 'pays plus riche, modestes gagnants', dit: (x, y) => 'richesse ' + x + ', pouvoir d\'achat des plus modestes ' + y }
];
const S = { vue: 0, t: DEBUT, joue: false }, place = {}; let L = 0, H = 0, ech, dernier = 0;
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
  $('#film-an').classList.toggle('g', !!V.hd); $('#film-y').textContent = AXES[V.y].n + ', en ' + AXES[V.y].u; $('#film-x').textContent = AXES[V.x].n + ', en ' + AXES[V.x].u;
  $('#film-note').textContent = 'Le point donne la vraie valeur ; le portrait est parfois décalé pour rester lisible.' + (V.y === 'debt' ? ' ' + F.notePrets() : '');
  z.querySelectorAll('.film-p').forEach(b => { delete place[b.dataset.c]; });
}
function image(pose) {
  const V = VUES[S.vue], r = L < 560 ? 17 : 22, l = L < 560 ? 2 * r + 4 : 80, h = L < 560 ? 2 * r + 4 : 64, c = FRISE.choisi, but = {}; // l, h : la place que prend un portrait, avec son nom sur grand écran
  IDS.forEach(i => { but[i] = [ech.X(lire(i, V.x, S.t)), ech.Y(lire(i, V.y, S.t))]; });
  IDS.forEach((i, n) => { if (!place[i]) { const a = n / IDS.length * 2 * Math.PI; place[i] = [but[i][0] + Math.cos(a) * r, but[i][1] + Math.sin(a) * r]; } });
  const R = [ech.X(lire('ref', V.x, S.t)), ech.Y(lire('ref', V.y, S.t))], loin = r + 11, nom = L < 560 ? 0 : 20; // nom : sous le portrait, il ne doit pas cacher le losange non plus
  for (let k = 0; k < (pose ? 140 : 6); k++) { // chacun revient vers sa place, puis on écarte ceux qui se touchent ou qui cachent le losange
    IDS.forEach(i => { place[i][0] += (but[i][0] - place[i][0]) * 0.12; place[i][1] += (but[i][1] - place[i][1]) * 0.12; });
    for (let a = 0; a < IDS.length; a++) for (let b = a + 1; b < IDS.length; b++) { const p = place[IDS[a]], q = place[IDS[b]], dx = (q[0] - p[0]) / l, dy = (q[1] - p[1]) / h, d = Math.hypot(dx, dy) || 0.01; if (d < 1) { const m = (1 - d) / 2 / d; p[0] -= dx * m * l; p[1] -= dy * m * h; q[0] += dx * m * l; q[1] += dy * m * h; } }
    IDS.forEach(i => { const p = place[i], dx = p[0] - R[0], dy = p[1] - R[1], d = Math.hypot(dx, dy) || 0.01, l = loin + (dy < 0 ? nom : 0); if (d < l) { p[0] += dx / d * (l - d); p[1] += dy / d * (l - d); } });
    IDS.forEach(i => { place[i][0] = Math.min(L - r - 2, Math.max(r + 2, place[i][0])); place[i][1] = Math.min(H - r - 34, Math.max(r + 22, place[i][1])); });
  }
  const chemin = i => { let d = ''; for (let a = DEBUT; a < S.t; a += 0.25) d += (d ? 'L' : 'M') + ech.X(lire(i, V.x, a)).toFixed(1) + ' ' + ech.Y(lire(i, V.y, a)).toFixed(1); return d + (d ? 'L' : 'M') + but[i][0].toFixed(1) + ' ' + but[i][1].toFixed(1); };
  $('#film-trace').innerHTML = IDS.map(i => `<path d="${chemin(i)}"${i === c ? ' class="on"' : ''}/><line x1="${but[i][0]}" y1="${but[i][1]}" x2="${place[i][0]}" y2="${place[i][1]}"/>`).join('') + IDS.map(i => `<circle cx="${but[i][0]}" cy="${but[i][1]}" r="3.5"${i === c ? ' class="on"' : ''}/>`).join('');
  $('#film-r').style.transform = `translate(${R[0].toFixed(1)}px,${R[1].toFixed(1)}px) rotate(45deg)`;
  document.querySelectorAll('.film-p').forEach(b => { const p = place[b.dataset.c]; b.style.transform = `translate(${(p[0] - r).toFixed(1)}px,${(p[1] - r).toFixed(1)}px)`; b.style.width = b.style.height = 2 * r + 'px'; b.setAttribute('aria-pressed', b.dataset.c === c); });
  const an = String(Math.floor(S.t + 0.001)); if (S.joue && $('#film-dit').textContent !== 'En ' + an) $('#film-dit').textContent = 'En ' + an;
  $('#film-an').textContent = an; $('#film-t').value = S.t;
}
function dire() { const V = VUES[S.vue], a = Math.round(S.t), c = FRISE.choisi, d = i => V.dit(AXES[V.x].f(lire(i, V.x, a)), AXES[V.y].f(lire(i, V.y, a)));
  $('#film-dit').textContent = c ? F.nomComplet(c) + ' en ' + a + ' : ' + d(c) + '.' + (AXES[V.x].e && AXES[V.y].e ? '' : ' Sans changement, la dette serait à ' + AXES[V.y].f(lire('ref', V.y, a)) + '.') : a === DEBUT ? 'Touchez un portrait pour suivre son trajet.' : 'En ' + a + '. Touchez un portrait pour lire ses chiffres.'; }
function boucle(h) {
  if (!S.joue) return; const dt = Math.min(60, h - dernier || 16); dernier = h; S.t = Math.min(FIN, S.t + dt / 1500); image(); if (S.t >= FIN) { arreter(); image(true); dire(); } else requestAnimationFrame(boucle); }
function arreter() { S.joue = false; bouton(); }
function bouton() { const b = $('#film-jouer'); b.textContent = S.joue ? 'Pause' : S.t >= FIN ? 'Revoir le film' : S.t > DEBUT ? 'Continuer' : 'Lancer le film'; }
function jouer() {
  if (S.joue) { arreter(); dire(); return; } if (S.t >= FIN) S.t = DEBUT; S.joue = true; dernier = 0; bouton(); $('#film-dit').textContent = '';
  if (lent()) { const pas = () => { if (!S.joue) return; S.t = Math.min(FIN, Math.floor(S.t) + 1); image(true); if (S.t >= FIN) { arreter(); dire(); } else setTimeout(pas, 1100); }; image(true); setTimeout(pas, 900); } else requestAnimationFrame(boucle);
}
function mesurer() { const z = $('#film-plan'), l = z.clientWidth; if (!l || l === L) return false; L = l; H = Math.round(l < 560 ? Math.min(440, l * 1.18) : Math.min(560, l * 0.5)); z.style.height = H + 'px'; ['#film-fond', '#film-trace'].forEach(s => $(s).setAttribute('viewBox', `0 0 ${L} ${H}`)); return true; }
function maj() { if (!$('#film-plan') || !window.VIVANT) return; mesurer(); if (!L) return; $('#film-vues').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === S.vue)); cadre(); image(true); bouton(); dire(); }
function construire() {
  const z = $('#film-plan'); if (!z) return;
  $('#film-vues').innerHTML = VUES.map((v, i) => `<button type="button" data-v="${i}">${v.n}</button>`).join('');
  z.innerHTML = '<i class="film-r" id="film-r" aria-hidden="true"></i><span class="film-an" id="film-an" aria-hidden="true"></span><svg id="film-fond" aria-hidden="true"></svg><svg id="film-trace" aria-hidden="true"></svg>' + IDS.map(i => `<button type="button" class="film-p" data-c="${i}" aria-label="${F.nomComplet(i)}" title="${F.nomComplet(i)}">${F.portrait(i)}<span>${F.QUI[i].nom}</span></button>`).join('');
  $('#film-vues').onclick = e => { const b = e.target.closest('button'); if (b) { S.vue = +b.dataset.v; maj(); } };
  z.onclick = e => { const b = e.target.closest('.film-p'); if (b) FRISE.choisir(b.dataset.c === FRISE.choisi ? null : b.dataset.c); };
  $('#film-jouer').onclick = jouer; $('#film-t').oninput = e => { arreter(); S.t = +e.target.value; image(true); dire(); bouton(); };
  if (window.ResizeObserver) new ResizeObserver(() => { if (mesurer()) { cadre(); image(true); } }).observe(z);
}
construire(); window.FILM = { maj };
})();
