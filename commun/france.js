/* Couche commune aux pistes de design : lit commun/resultats.js (précalculé à partir du moteur),
   met en forme les chiffres, écrit les phrases de résumé et dessine les graphiques.
   Toutes les phrases sont produites par les mêmes règles pour chaque candidat. */
(function () {
'use strict';
const R = window.RESULTATS;
const A = R.annees;
const ti = a => A.indexOf(a);

/* ---------- Candidats et repères ----------
   Ordre alphabétique des noms, pour ne favoriser personne. Pas de couleur de parti. */
const CANDIDATS = [
  { id: 'arthaud', prenom: 'Nathalie', nom: 'Arthaud', parti: 'Lutte ouvrière', ini: 'NA' },
  { id: 'attal', prenom: 'Gabriel', nom: 'Attal', parti: 'Renaissance', ini: 'GA' },
  { id: 'glucksmann', prenom: 'Raphaël', nom: 'Glucksmann', parti: 'Place publique', ini: 'RG' },
  { id: 'rn', prenom: 'Marine', nom: 'Le Pen', parti: 'Rassemblement national', ini: 'MLP' },
  { id: 'lisnard', prenom: 'David', nom: 'Lisnard', parti: 'Nouvelle Énergie', ini: 'DL' },
  { id: 'lfi', prenom: 'Jean-Luc', nom: 'Mélenchon', parti: 'La France insoumise', ini: 'JLM' },
  { id: 'philippe', prenom: 'Édouard', nom: 'Philippe', parti: 'Horizons', ini: 'ÉP' },
  { id: 'roussel', prenom: 'Fabien', nom: 'Roussel', parti: 'Parti communiste français', ini: 'FR' },
  { id: 'villepin', prenom: 'Dominique', nom: 'de Villepin', parti: 'La France humaniste', ini: 'DV' },
  { id: 'zemmour', prenom: 'Éric', nom: 'Zemmour', parti: 'Reconquête', ini: 'ÉZ' }
];
const REPERES = []; // repère Avant-garde retiré du site le 3 décembre 2026
const TOUS = CANDIDATS.concat(REPERES);
const QUI = {}; TOUS.forEach(c => QUI[c.id] = c);
QUI.ref = { id: 'ref', prenom: '', nom: 'Sans changement', parti: 'Budget 2027 prolongé à politique inchangée', ini: '=' };
const nomComplet = id => { const c = QUI[id]; return c.prenom ? c.prenom + ' ' + c.nom : c.nom; };
// Réglages du visiteur : au milieu (null), les résultats précalculés ; sinon le moteur (commun/calcul.js) les refait, programme par programme
let regl = window.REGLAGES && REGLAGES.actif && window.CALCUL ? { l: REGLAGES.l, e: REGLAGES.e } : null, refaits = {};
const brut = id => R.programmes.find(p => p.id === id);
const prog = id => { const p = brut(id); if (!regl || !p) return p;
  return refaits[id] || (refaits[id] = Object.assign({}, p, { central: CALCUL.pack(CALCUL.simuler(source(id).measures, regl.l, regl.e)), mesures: [], interactions: null, attente: true })); };
const source = id => CALCUL.programmes().find(p => p.id === id);
function regler(l, e) { const n = l === 0.5 && e === 0 ? null : { l, e }; if (JSON.stringify(n) === JSON.stringify(regl)) return; regl = n; refaits = {}; }
// L'apport de chaque mesure demande un calcul par mesure : fait par petits morceaux, sans figer la page. Rend faux si les réglages ont changé entre-temps.
const pret = id => !prog(id).attente;
const enCours = {};
function preparer(id) {
  const q = prog(id), moi = regl; if (!q.attente) return Promise.resolve(true);
  if (enCours[id] && enCours[id].moi === moi) return enCours[id].p;
  const it = CALCUL.apports(source(id), moi.l, moi.e);
  const p = new Promise(ok => { const pas = () => { if (regl !== moi) return ok(false); const t0 = performance.now(); let x; do x = it.next(); while (!x.done && performance.now() - t0 < 14);
    if (!x.done) return setTimeout(pas, 0); Object.assign(q, x.value, { attente: false }); ok(true); }; setTimeout(pas, 0); });
  enCours[id] = { moi, p }; return p;
}
const serie = (id, k) => { const o = id === 'ref' ? R.reference : prog(id).central; return k.indexOf('.') < 0 ? o[k] : k.split('.').reduce((x, y) => x[y], o); };
const val = (id, k, a) => serie(id, k)[ti(a)];
const cle = k => R.cles.indexOf(k);
const bande = (id, k, a) => id === 'ref' ? null : prog(id).bande[k][ti(a)];
const groupe = (id, g, a) => id === 'ref' ? 0 : prog(id).central.grp[g][ti(a)];

/* ---------- Nombres à la française ---------- */
const NB = ' '; // espace fine insécable
function fmt(x, d) {
  if (x === null || x === undefined || isNaN(x)) return '–';
  d = d === undefined ? 1 : d;
  let s = Math.abs(x).toFixed(d).replace('.', ',');
  const p = s.split(','); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, NB);
  s = p.join(',');
  return (x < 0 && Number(Math.abs(x).toFixed(d)) !== 0 ? '−' : '') + s;
}
const sgn = (x, d) => (Number(Math.abs(x).toFixed(d === undefined ? 1 : d)) === 0 ? '' : x > 0 ? '+' : '') + fmt(x, d);
const pct = (x, d) => fmt(x, d) + NB + '%';
const spct = (x, d) => sgn(x, d) + NB + '%';
const milliers = x => fmt(Math.round(Math.abs(x) / 10) * 10 * 1000, 0); // x en milliers
const euros = x => fmt(Math.round(x / 10) * 10, 0) + NB + '€';
const seuros = x => sgn(Math.round(x / 10) * 10, 0) + NB + '€';
const md = x => fmt(x, 0) + NB + 'Md€';

/* ---------- Apports des mesures (pourquoi) ---------- */
function apports(id, k, a) {
  const p = prog(id), j = cle(k), aa = R.anneesApport.indexOf(a) >= 0 ? a : 2032;
  return { liste: p.mesures.map(m => ({ nom: m.nom, rubrique: m.rubrique, src: m.src, debut: m.debut, v: m.apport[aa][j] })),
    ensemble: p.interactions ? p.interactions[aa][j] : 0, total: /^d\d+$/.test(k) ? val(id, 'dec.' + (+k.slice(1) - 1), aa) : null };
}
function raisons(id, k, a, n) {
  const ap = apports(id, k, a); n = n || 3;
  const tri = ap.liste.slice().sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
  return { hausse: tri.filter(m => m.v > 0).slice(0, n), baisse: tri.filter(m => m.v < 0).slice(0, n), ensemble: ap.ensemble, toutes: tri };
}
// libellé court d'une mesure : coupe avant les deux-points ou les parenthèses
function court(nom, max) {
  max = max || 70; let s = nom.split(' (')[0];
  if (s.length > max) { const c = s.lastIndexOf(' ', max - 1); s = s.slice(0, c > 30 ? c : max - 1) + '…'; }
  return s;
}

// libellés et unités des apports, par indicateur
const POURQUOI = {
  y: { lib: "l'activité", haut: "Ce qui soutient l'activité", bas: "Ce qui la freine" },
  dE: { lib: "l'emploi", haut: 'Ce qui crée des emplois', bas: 'Ce qui en supprime' },
  u: { lib: 'le chômage', haut: 'Ce qui fait monter le chômage', bas: 'Ce qui le fait baisser' },
  def: { lib: 'le déficit', haut: 'Ce qui creuse le déficit', bas: 'Ce qui le réduit' },
  debt: { lib: 'la dette', haut: 'Ce qui alourdit la dette', bas: "Ce qui l'allège" },
  bas10: { lib: 'les 10 % les plus modestes', haut: 'Ce qui les enrichit', bas: 'Ce qui les appauvrit' },
  bas50: { lib: 'la moitié la moins aisée', haut: "Ce qui l'enrichit", bas: "Ce qui l'appauvrit" },
  haut10: { lib: 'les 10 % les plus aisés', haut: 'Ce qui les enrichit', bas: 'Ce qui les appauvrit' },
  infl: { lib: 'les prix', haut: 'Ce qui fait monter les prix', bas: 'Ce qui les modère' }
};
for (let d = 1; d <= 10; d++) POURQUOI['d' + d] = { lib: 'votre dixième', haut: 'Ce qui vous enrichit', bas: 'Ce qui vous appauvrit' };
function fmtApport(k, v) {
  if (k === 'dE') return Math.abs(v) < 5 ? 'moins de 5' + NB + '000 emplois' : (v > 0 ? '+' : '−') + milliers(v) + ' emplois';
  const d = Math.abs(v) < 0.1 ? 2 : 1;
  if (k === 'y') return sgn(v, d) + NB + '% de PIB';
  if (k === 'u' || k === 'def' || k === 'debt') return sgn(v, d) + NB + 'pt';
  return sgn(v, d) + NB + '%';
}

/* ---------- Phrases de résumé ----------
   Conditionnel partout : ce sont des projections. Mêmes règles pour tous. */
const ecartPib = x => Math.abs(x) < 0.15 ? "à peu près autant de richesses que si rien ne changeait"
  : (x > 0 ? fmt(x) + NB + '% de richesses en plus' : fmt(-x) + NB + '% de richesses en moins') + ' que si rien ne changeait';
// Sous la dette : ce qu'il manque pour qu'elle cesse de monter, les prêts publics, les entreprises achetées
const fin = id => id === 'ref' ? R.reference.fin : prog(id).central.fin;
const mdAn = x => md(Math.max(1, x)) + ' par an';
function suiteDette(id) {
  const e = fin(id), r = fin('ref'), det = val(id, 'debt', 2032);
  return (e.manque > 1 ? "Elle monterait encore : avec une croissance ordinaire, il manquerait au moins " + mdAn(e.manque) + ' pour arrêter la hausse (' + md(r.manque) + ' sans changement).' : "Elle cesserait de monter avec une croissance ordinaire (sans changement, il manquerait au moins " + mdAn(r.manque) + ').')
    + (e.nat >= 0.5 ? ' Dans cette dette, ' + fmt(e.nat, 0) + " points de PIB viennent d'entreprises achetées par l'État." : '')
    + (e.prets >= 0.5 ? ' Avec les prêts des banques publiques, en principe remboursés, elle serait de ' + pct(det + e.prets, 0) + '.' : '');
}
// Ce que suppose le calcul, et ce que le candidat n'explique pas (critère : glossaire, « sans mécanisme »)
function suppose(id) {
  const x = prog(id).flou, mot = '<span class="mot" data-g="flou" tabindex="0">sans mécanisme</span>';
  return 'Ces résultats supposent que son programme est appliqué en entier et à temps. ' + (x ? 'Il compte sur environ ' + mdAn(x) + " d'économies ou de recettes annoncées " + mot + '.' : "Aucune de ses économies ni de ses recettes n'est annoncée " + mot + '.');
}
// Ce que le site a estimé lui-même, faute de chiffre du candidat, et qui change le plus un résultat. Même critère pour tous : les mesures non chiffrées par le candidat, classées selon leur apport
function estimees(id, k, a, n) {
  return apports(id, k, a).liste.filter(m => m.src !== 'c' && Math.abs(m.v) >= (k === 'dE' ? 50 : 0.2)).sort((x, y) => Math.abs(y.v) - Math.abs(x.v)).slice(0, n || 2).map(m => ({ nom: m.nom, sans: (k === 'bas10' || k === 'bas50' || k === 'haut10' ? groupe(id, k, a) : val(id, k, a)) - m.v }));
}
// La dette, prêts des banques publiques compris, pour les programmes qui en prévoient (calcul aux réglages du milieu, en 2032)
const notePrets = () => { const l = CANDIDATS.filter(c => fin(c.id).prets >= 0.5); return l.length ? 'Cette dette ne compte pas les prêts des banques publiques, en principe remboursés. Avec eux, en 2032 et aux réglages du milieu : ' + l.map(c => QUI[c.id].nom + ' ' + pct(R.programmes.find(p => p.id === c.id).central.debt[ti(2032)] + fin(c.id).prets, 0)).join(', ').replace(/, ([^,]*)$/, ' et $1') + '.' : ''; };
function resume(id, a) {
  a = a || 2032;
  const y = val(id, 'y', a), u = val(id, 'u', a), uR = val('ref', 'u', a), dE = val(id, 'dE', a);
  const def = val(id, 'def', a), defR = val('ref', 'def', a), det = val(id, 'debt', a), detR = val('ref', 'debt', a);
  const b10 = groupe(id, 'bas10', a), h10 = groupe(id, 'haut10', a), b50 = groupe(id, 'bas50', a);
  const by = bande(id, 'y', a);
  const ph = [];
  ph.push({ k: 'y', t: 'En ' + a + ', la France produirait ' + ecartPib(y) + '.',
    f: 'Fourchette : de ' + spct(by[0]) + ' à ' + spct(by[1]) + ', cas extrêmes compris.' });
  ph.push({ k: 'u', t: 'Le chômage serait de ' + pct(u) + ' (' + pct(uR) + ' sans changement)' + (Math.abs(dE) < 50 ? " et le nombre d'emplois presque inchangé." : " ; la France compterait " + milliers(dE) + ' emplois ' + (dE >= 0 ? 'de plus' : 'de moins') + '.') });
  ph.push({ k: 'def', t: 'Le déficit public atteindrait ' + pct(def) + ' du PIB (' + pct(defR) + ' sans changement) et la dette ' + pct(det, 0) + ' (' + pct(detR, 0) + ').', f: a === 2032 ? suiteDette(id) : '' });
  const sens = x => Math.abs(x) < 0.3 ? 'resterait à peu près stable' : (x > 0 ? 'progresserait de ' : 'reculerait de ') + (Math.abs(x) < 0.3 ? '' : pct(Math.abs(x)));
  ph.push({ k: 'pa', t: "Le pouvoir d'achat des 10 % les plus modestes " + sens(b10) + ", celui de la moitié la moins aisée " + sens(b50) + ", celui des 10 % les plus aisés " + sens(h10) + '.' });
  return ph;
}
// titre en une ligne, sans adjectif : ce qui bouge le plus, en écart à la référence
function titre(id, a) {
  a = a || 2032;
  const dE = val(id, 'dE', a), dd = val(id, 'debt', a) - val('ref', 'debt', a), b10 = groupe(id, 'bas10', a), h10 = groupe(id, 'haut10', a);
  const bits = [];
  bits.push(Math.abs(dE) < 50 ? 'presque autant d\'emplois' : milliers(dE) + ' emplois de ' + (dE > 0 ? 'plus' : 'moins'));
  bits.push(Math.abs(dd) < 0.5 ? 'dette presque égale' : 'dette plus ' + (dd > 0 ? 'haute' : 'basse') + ' de ' + fmt(Math.abs(dd), 0) + ' point' + (Math.abs(dd) >= 1.5 ? 's' : ''));
  bits.push((Math.abs(b10 - h10) < 1 ? 'écarts de revenus presque inchangés' : b10 > h10 ? 'écarts de revenus resserrés' : 'écarts de revenus élargis'));
  return 'Face à une France sans changement : ' + bits.join(', ');
}

/* ---------- Glossaire ---------- */
const GLOSSAIRE = {
  pib: ['PIB', "La valeur de tout ce que le pays produit en un an : biens, services, travail public. Ici, on le compare à ce qu'il serait si rien ne changeait."],
  reference: ['Sans changement', "Le point de comparaison : le budget 2027 prolongé à politique inchangée. Tous les résultats sont des écarts à ce scénario, pas des prévisions absolues."],
  chomage: ['Chômage', "La part des personnes qui cherchent un emploi sans en trouver, parmi celles qui travaillent ou en cherchent un."],
  deficit: ['Déficit public', "Ce que l'État, les collectivités et la Sécurité sociale dépensent de plus que ce qu'ils encaissent en un an. Il s'ajoute à la dette."],
  dette: ['Dette publique', "Tout ce que les administrations doivent, rapporté à la richesse produite en un an. 130 % : la dette vaut 1,3 année de PIB."],
  pa: ["Pouvoir d'achat", "Ce que les revenus d'un ménage permettent d'acheter, une fois les prix pris en compte. Ici, l'écart avec le scénario sans changement."],
  dixieme: ['Dixième', "On range les ménages du plus modeste au plus aisé, puis on les coupe en dix groupes de même taille. Le premier dixième réunit les 10 % les plus modestes."],
  flou: ['Sans mécanisme', "Le candidat annonce un total, sans dire quelle règle change ni qui y perd. Le simulateur compte quand même la somme en entier, et choisit lui-même où la prendre. Même critère pour les dix programmes. La fraude à retrouver n'est pas comptée ici : son rendement incertain est déjà dans la fourchette."],
  fourchette: ['Fourchette', "Le modèle ne sait pas tout : une mesure peut rapporter plus ou moins que prévu, l'économie peut réagir à l'offre ou à la demande, et les entreprises peuvent payer les hausses de salaires sur leurs marges ou dans leurs prix. Chaque programme est calculé 135 fois, pour croiser les trois. La fourchette va du résultat le plus bas au plus haut : à ses deux bouts, tout va dans le même sens. Ce sont des cas extrêmes, pas les plus probables."],
  prudence: ['Pourquoi ce curseur descend plus qu\'il ne monte', "Il va de −25 % à +10 % pour les recettes et les économies, de +15 % à −5 % pour les coûts. Il ne touche que les comptes publics. L'activité ne change que si la dette, plus haute ou plus basse, fait bouger les taux d'intérêt. Il part du principe que les annonces des candidats sont plus souvent optimistes que prudentes. C'est un choix du simulateur, le même pour tous."],
  multiplicateur: ['Multiplicateur', "Quand l'État dépense 1 € de plus, l'activité augmente de plus ou moins 1 € selon que cet argent circule (salaires, achats) ou fuit (épargne, importations)."],
  marge: ['Taux de marge', "La part de la valeur ajoutée des entreprises qui leur reste une fois payés les salaires et les impôts sur la production."],
  salaires: ['Part des salaires', "La part de la richesse produite par les entreprises qui revient aux salariés."],
  apport: ['Apport d\'une mesure', "On recalcule le programme sans cette mesure : la différence est son apport. Les mesures se renforcent ou se contrarient entre elles, d'où une ligne « effet d'ensemble »."]
};

/* ---------- Seuils de niveau de vie (€ par an et par unité de consommation, 2024) ----------
   D1, médiane et D9 : Insee, niveaux de vie 2024 (13 970, 26 740, 48 580 €). Seuils intermédiaires interpolés
   sur la forme de la distribution 2021 (Insee Références 2024) : approchés.
   Unités de consommation : 1 pour le premier adulte, 0,5 par personne de 14 ans ou plus, 0,3 par enfant plus jeune. */
const SEUILS = [13970, 17800, 21100, 23960, 26740, 29870, 33440, 38740, 48580];
const dixiemeDe = nvAnnuel => { let d = 0; while (d < 9 && nvAnnuel >= SEUILS[d]) d++; return d; }; // 0 à 9
const uc = (adultes, ados, enfants) => 1 + 0.5 * (Math.max(1, adultes) - 1 + ados) + 0.3 * enfants;

/* ---------- Infobulle commune ---------- */
let tip;
function bulle(html, x, y) {
  if (!tip) { tip = document.createElement('div'); tip.className = 'fr-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  if (html === null) { tip.style.opacity = 0; return; }
  tip.innerHTML = html; tip.style.opacity = 1;
  const w = tip.offsetWidth, h = tip.offsetHeight, vw = document.documentElement.clientWidth;
  let l = x + 14, t = y - h - 12; if (l + w > vw - 8) l = x - w - 14; if (l < 8) l = Math.max(8, Math.min(vw - w - 8, x - w / 2)); if (t < 8) t = y + 16;
  tip.style.left = (l + window.scrollX) + 'px'; tip.style.top = (t + window.scrollY) + 'px';
}
const css = (el, v, d) => (getComputedStyle(el).getPropertyValue(v) || '').trim() || d;
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, at, par) => { const e = document.createElementNS(NS, tag); Object.keys(at || {}).forEach(k => e.setAttribute(k, at[k])); if (par) par.appendChild(e); return e; };
function graduations(lo, hi, n) {
  const span = hi - lo || 1, step0 = span / (n || 4), mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= step0) || 10 * mag;
  const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10)); return out;
}
function surRedim(el, f) { f(); if (window.ResizeObserver) { let w = el.clientWidth; new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 2) { w = el.clientWidth; f(); } }).observe(el); } }

/* ---------- Courbes ----------
   o = { annees:[...], series:[{nom, data, role:'focus'|'ref'|'autre'}], bande:[[lo,hi],...], unite:'%', dec:1, hauteur:240, de:2026, a:2037, zero:true } */
function courbes(el, o) {
  surRedim(el, () => {
    el.innerHTML = '';
    const W = Math.max(280, el.clientWidth), H = o.hauteur || 240, m = { l: 44, r: o.etiquettes === false ? 12 : 96, t: 12, b: 26 };
    const de = o.de || 2026, a = o.a || 2037, idx = A.map((y, i) => i).filter(i => A[i] >= de && A[i] <= a);
    let vs = []; o.series.forEach(s => idx.forEach(i => vs.push(s.data[i]))); if (o.bande) idx.forEach(i => vs.push(o.bande[i][0], o.bande[i][1]));
    let lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs); if (o.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    if (o.cadre) { lo = Math.min(lo, o.cadre[0]); hi = Math.max(hi, o.cadre[1]); } // échelle fixe : les courbes bougent, pas le cadre
    const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    const X = i => m.l + (A[i] - de) / (a - de) * (W - m.l - m.r), Yv = v => m.t + (hi - v) / (hi - lo) * (H - m.t - m.b);
    const s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'fr-chart', role: 'img', 'aria-label': o.titre || 'Graphique' }, el);
    const grid = css(el, '--fr-grid', '#e3e5ee'), axe = css(el, '--fr-axe', '#b9bdcc'), ink2 = css(el, '--fr-ink2', '#5a5f75');
    const gr = graduations(lo, hi, 4), decG = [0, 1, 2].find(d => gr.every(v => Math.abs(+v.toFixed(d) - v) < 1e-9)); // assez de décimales pour que 2,5 ne s'écrive pas 3
    gr.forEach(v => {
      sv('line', { x1: m.l, x2: W - m.r, y1: Yv(v), y2: Yv(v), stroke: Math.abs(v) < 1e-9 ? axe : grid, 'stroke-width': 1 }, s);
      const t = sv('text', { x: m.l - 6, y: Yv(v) + 4, 'text-anchor': 'end', class: 'fr-ax' }, s); t.textContent = fmt(v, decG);
    });
    idx.forEach(i => { if ((A[i] - de) % (W < 480 ? 2 : 1) && i !== idx[idx.length - 1]) return; const t = sv('text', { x: X(i), y: H - 6, 'text-anchor': 'middle', class: 'fr-ax' }, s); t.textContent = W < 480 ? "'" + String(A[i]).slice(2) : A[i]; });
    // jusqua : la trajectoire du candidat n'est tracée que jusqu'à cette année (récit année par année)
    const jq = o.jusqua ? idx.filter(i => A[i] <= o.jusqua) : idx;
    // après le mandat (2032) : zone grisée, traits en pointillés, fourchette plus pâle — une tendance, pas une prévision
    const MD = o.mandat === false ? null : (o.mandat || 2032), apres = MD && a > MD && de < MD;
    if (apres) { const x0 = X(A.indexOf(MD)); sv('rect', { x: x0, y: m.t, width: W - m.r - x0, height: H - m.t - m.b, fill: css(el, '--fr-apres', 'rgba(13,16,38,.045)') }, s);
      const t = sv('text', { x: x0 + 6, y: m.t + 12, class: 'fr-ax fr-apres-l' }, s); t.textContent = W < 480 ? 'Après le mandat' : 'Après le mandat : une tendance'; }
    const coupe = (pts, f) => { if (!apres) return [pts.map(f), []]; return [pts.filter(i => A[i] <= MD).map(f), pts.filter(i => A[i] >= MD).map(f)]; };
    const chemin = l => l.map((p, j) => (j ? 'L' : 'M') + p[0] + ' ' + p[1]).join('');
    if (o.bande) { const bd = (pts, op) => { if (pts.length < 2) return; const d = pts.map((i, j) => (j ? 'L' : 'M') + X(i) + ' ' + Yv(o.bande[i][1])).join('') + pts.slice().reverse().map(i => 'L' + X(i) + ' ' + Yv(o.bande[i][0])).join(''); sv('path', { d: d + 'Z', fill: css(el, '--fr-band', 'rgba(46,73,200,.14)'), 'fill-opacity': op }, s); };
      if (apres) { bd(jq.filter(i => A[i] <= MD), 1); bd(jq.filter(i => A[i] >= MD), 0.5); } else bd(jq, 1); }
    const labs = [];
    o.series.forEach(se => {
      const col = se.role === 'focus' ? css(el, '--fr-focus', '#2E49C8') : se.role === 'ref' ? css(el, '--fr-ref', '#8a8fa3') : (se.couleur || css(el, '--fr-autre', '#b5b9c9'));
      const pts = se.role === 'focus' ? jq : idx;
      const [av, ap] = coupe(pts, i => [X(i), Yv(se.data[i])]);
      if (se.role === 'focus' && o.jusqua && jq.length < idx.length) { let d2 = ''; idx.filter(i => A[i] >= o.jusqua).forEach((i, j) => d2 += (j ? 'L' : 'M') + X(i) + ' ' + Yv(se.data[i])); sv('path', { d: d2, fill: 'none', stroke: col, 'stroke-width': 1.5, 'stroke-dasharray': '1 4', 'stroke-linecap': 'round', opacity: 0.45 }, s); }
      const sw = se.role === 'focus' ? 2.5 : 1.5;
      if (av.length > 1) sv('path', { d: chemin(av), fill: 'none', stroke: col, 'stroke-width': sw, 'stroke-dasharray': se.role === 'ref' ? '5 4' : 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, s);
      if (ap.length > 1) sv('path', { d: chemin(ap), fill: 'none', stroke: col, 'stroke-width': sw, 'stroke-dasharray': se.role === 'ref' ? '5 4' : '2 5', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: 0.6 }, s);
      const li = pts[pts.length - 1];
      if (se.role === 'focus' && o.jusqua) sv('circle', { cx: X(li), cy: Yv(se.data[li]), r: 5, fill: col, stroke: css(el, '--fr-surface', '#fff'), 'stroke-width': 2 }, s);
      labs.push({ y: Yv(se.data[li]), nom: se.nom, col: se.role === 'focus' ? css(el, '--fr-ink', '#0D1026') : ink2, x: X(li) });
    });
    if (o.etiquettes !== false) { labs.sort((p, q) => p.y - q.y); for (let j = 1; j < labs.length; j++) if (labs[j].y - labs[j - 1].y < 14) labs[j].y = labs[j - 1].y + 14;
      // trop de noms en bas : on les remonte, pour qu'aucun ne sorte du graphique
      const bas = H - m.b - 4; if (labs.length && labs[labs.length - 1].y > bas) { labs[labs.length - 1].y = bas; for (let j = labs.length - 2; j >= 0; j--) labs[j].y = Math.min(labs[j].y, labs[j + 1].y - 14); }
      labs.forEach(l => { const t = sv('text', { x: l.x + 6, y: l.y + 4, class: 'fr-lab', fill: l.col }, s); t.textContent = l.nom; }); }
    // survol
    const vl = sv('line', { y1: m.t, y2: H - m.b, stroke: axe, 'stroke-width': 1, opacity: 0 }, s);
    const zone = sv('rect', { x: m.l, y: 0, width: W - m.l - m.r, height: H, fill: 'transparent' }, s);
    const u = o.unite || '';
    const bouge = ev => { const r = s.getBoundingClientRect(), x = ev.clientX - r.left; let best = idx[0]; idx.forEach(i => { if (Math.abs(X(i) - x) < Math.abs(X(best) - x)) best = i; });
      vl.setAttribute('x1', X(best)); vl.setAttribute('x2', X(best)); vl.setAttribute('opacity', 1);
      bulle('<b>' + A[best] + '</b>' + o.series.map(se => '<div><span>' + se.nom + '</span><span>' + (o.signe ? sgn : fmt)(se.data[best], o.dec === undefined ? 1 : o.dec) + NB + u + '</span></div>').join('') + (o.bande ? '<div class="fr-tip-n"><span>Fourchette</span><span>' + fmt(o.bande[best][0], o.dec === undefined ? 1 : o.dec) + ' à ' + fmt(o.bande[best][1], o.dec === undefined ? 1 : o.dec) + '</span></div>' : ''), ev.clientX, ev.clientY); };
    zone.addEventListener('pointermove', bouge); zone.addEventListener('pointerdown', bouge);
    zone.addEventListener('pointerleave', () => { vl.setAttribute('opacity', 0); bulle(null); });
  });
}

/* ---------- Barres par dixième (écart en %, gain au-dessus, perte au-dessous) ---------- */
function dixiemes(el, v, o) {
  o = o || {};
  surRedim(el, () => {
    el.innerHTML = '';
    const W = Math.max(260, el.clientWidth), H = o.hauteur || 200, m = { l: 36, r: 8, t: 14, b: 34 };
    const lim = Math.max(2, Math.max.apply(null, v.map(Math.abs)) * 1.15);
    const s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'fr-chart', role: 'img', 'aria-label': o.titre || "Pouvoir d'achat par dixième" }, el);
    const Yv = x => m.t + (lim - x) / (2 * lim) * (H - m.t - m.b), bw = (W - m.l - m.r) / 10;
    const grid = css(el, '--fr-grid', '#e3e5ee'), axe = css(el, '--fr-axe', '#b9bdcc');
    graduations(-lim, lim, 4).forEach(g => { sv('line', { x1: m.l, x2: W - m.r, y1: Yv(g), y2: Yv(g), stroke: g === 0 ? axe : grid }, s); const t = sv('text', { x: m.l - 6, y: Yv(g) + 4, 'text-anchor': 'end', class: 'fr-ax' }, s); t.textContent = sgn(g, 0); });
    v.forEach((x, d) => {
      const x0 = m.l + d * bw + 3, w = bw - 6, y0 = Yv(0), y1 = Yv(x), hh = Math.abs(y1 - y0), r = Math.min(4, hh / 2, w / 2);
      const col = x >= 0 ? css(el, '--fr-up', '#2E49C8') : css(el, '--fr-down', '#D12F23');
      const focus = o.focus === d;
      // extrémité arrondie côté donnée, base droite côté zéro
      const top = x >= 0, ya = top ? y1 : y0, yb = top ? y0 : y1;
      const dPath = top ? `M${x0} ${yb}V${ya + r}Q${x0} ${ya} ${x0 + r} ${ya}H${x0 + w - r}Q${x0 + w} ${ya} ${x0 + w} ${ya + r}V${yb}Z`
        : `M${x0} ${ya}V${yb - r}Q${x0} ${yb} ${x0 + r} ${yb}H${x0 + w - r}Q${x0 + w} ${yb} ${x0 + w} ${yb - r}V${ya}Z`;
      const p = sv('path', { d: dPath, fill: col, opacity: o.focus === undefined || focus ? 1 : 0.35 }, s);
      const t = sv('text', { x: x0 + w / 2, y: H - 18, 'text-anchor': 'middle', class: 'fr-ax' + (focus ? ' fr-ax-f' : '') }, s); t.textContent = 'D' + (d + 1);
      const hit = sv('rect', { x: m.l + d * bw, y: m.t, width: bw, height: H - m.t - m.b, fill: 'transparent' }, s);
      const tx = '<b>' + (d + 1) + (d ? 'e' : 'er') + ' dixième</b><div><span>' + (d === 0 ? '10 % les plus modestes' : d === 9 ? '10 % les plus aisés' : 'de ' + (d * 10) + ' à ' + ((d + 1) * 10) + ' %') + '</span><span>' + spct(x) + '</span></div>' + (o.euros ? '<div><span>par ménage et par an</span><span>' + seuros(o.euros[d] * x / 100) + '</span></div>' : '');
      ['pointermove', 'pointerdown'].forEach(e => hit.addEventListener(e, ev => bulle(tx, ev.clientX, ev.clientY))); hit.addEventListener('pointerleave', () => bulle(null));
      if (o.cliquable) { hit.style.cursor = 'pointer'; hit.addEventListener('click', () => o.cliquable(d)); }
    });
    const l1 = sv('text', { x: m.l, y: H - 3, class: 'fr-ax' }, s); l1.textContent = '← plus modestes';
    const l2 = sv('text', { x: W - m.r, y: H - 3, 'text-anchor': 'end', class: 'fr-ax' }, s); l2.textContent = 'plus aisés →';
  });
}

/* ---------- Points et fourchettes : une ligne par candidat ----------
   items = [{id, nom, v, lo, hi}], o = {ref: valeur, unite, dec, focus, signe} */
function fourchettes(el, items, o) {
  o = o || {};
  surRedim(el, () => {
    el.innerHTML = '';
    const W = Math.max(280, el.clientWidth), rowH = o.ligne || 34, m = { l: Math.min(150, W * 0.36), r: 16, t: 8, b: 24 }, H = m.t + m.b + rowH * items.length;
    let vs = []; items.forEach(it => vs.push(it.v, it.lo === undefined ? it.v : it.lo, it.hi === undefined ? it.v : it.hi)); if (o.ref !== undefined) vs.push(o.ref);
    let lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs); const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    const X = v => m.l + (v - lo) / (hi - lo) * (W - m.l - m.r);
    const s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'fr-chart', role: 'img', 'aria-label': o.titre || 'Comparaison' }, el);
    const grid = css(el, '--fr-grid', '#e3e5ee'), axe = css(el, '--fr-axe', '#b9bdcc'), dec = o.dec === undefined ? 1 : o.dec;
    graduations(lo, hi, W < 480 ? 3 : 5).forEach(g => { sv('line', { x1: X(g), x2: X(g), y1: m.t, y2: H - m.b, stroke: grid }, s); const t = sv('text', { x: X(g), y: H - 6, 'text-anchor': 'middle', class: 'fr-ax' }, s); t.textContent = (o.signe ? sgn : fmt)(g, Math.abs(hi - lo) < 4 ? 1 : 0); });
    if (o.ref !== undefined) { sv('line', { x1: X(o.ref), x2: X(o.ref), y1: m.t - 4, y2: H - m.b, stroke: css(el, '--fr-ref', '#8a8fa3'), 'stroke-dasharray': '4 3', 'stroke-width': 1.5 }, s); }
    items.forEach((it, j) => {
      const y = m.t + rowH * j + rowH / 2, f = o.focus === it.id, col = f ? css(el, '--fr-focus', '#2E49C8') : css(el, '--fr-pt', '#3b3f55');
      const g = sv('g', { class: 'fr-row' + (f ? ' is-f' : ''), opacity: o.focus && !f ? 0.5 : 1 }, s); // un candidat choisi : les autres passent en retrait
      const t = sv('text', { x: m.l - 10, y: y + 4, 'text-anchor': 'end', class: 'fr-lab' + (f ? ' fr-lab-f' : '') }, g); t.textContent = it.nom;
      if (it.lo !== undefined) sv('line', { x1: X(it.lo), x2: X(it.hi), y1: y, y2: y, stroke: col, 'stroke-width': f ? 6 : 4, 'stroke-linecap': 'round', opacity: 0.28 }, g);
      sv('circle', { cx: X(it.v), cy: y, r: f ? 7 : 5.5, fill: col, stroke: css(el, '--fr-surface', '#fff'), 'stroke-width': 2 }, g);
      const hit = sv('rect', { x: 0, y: y - rowH / 2, width: W, height: rowH, fill: 'transparent' }, g);
      const tx = '<b>' + it.nom + '</b><div><span>' + (o.libelle || (regl ? 'Avec vos réglages' : 'Résultat central')) + '</span><span>' + (o.signe ? sgn : fmt)(it.v, dec) + NB + (o.unite || '') + '</span></div>' + (it.lo !== undefined ? '<div class="fr-tip-n"><span>Fourchette</span><span>' + fmt(it.lo, dec) + ' à ' + fmt(it.hi, dec) + '</span></div>' : '') + (o.ref !== undefined ? '<div class="fr-tip-n"><span>Sans changement</span><span>' + fmt(o.ref, dec) + '</span></div>' : '');
      ['pointermove', 'pointerdown'].forEach(e => hit.addEventListener(e, ev => bulle(tx, ev.clientX, ev.clientY))); hit.addEventListener('pointerleave', () => bulle(null));
      if (o.clic) { hit.style.cursor = 'pointer'; hit.addEventListener('click', () => o.clic(it.id)); }
    });
  });
}

/* ---------- Styles minimaux des graphiques (chaque piste fixe les variables --fr-*) ---------- */
const st = document.createElement('style');
st.textContent = `.fr-chart{display:block;overflow:visible;font-family:inherit}.fr-ax{font-size:11px;fill:var(--fr-ink2,#5a5f75);font-variant-numeric:tabular-nums}.fr-ax-f{font-weight:700;fill:var(--fr-ink,#0D1026)}.fr-lab{font-size:12px;fill:var(--fr-ink2,#5a5f75)}.fr-lab-f{font-weight:700;fill:var(--fr-ink,#0D1026)}
.fr-tip{position:absolute;z-index:50;pointer-events:none;opacity:0;transition:opacity .12s;background:var(--fr-tip-bg,#0D1026);color:var(--fr-tip-ink,#fff);font:12px/1.4 var(--fr-tip-font,system-ui,sans-serif);padding:8px 10px;border-radius:6px;min-width:150px;max-width:280px;box-shadow:0 6px 20px rgba(13,16,38,.25)}
.fr-tip b{display:block;margin-bottom:4px;font-size:13px}.fr-tip div{display:flex;justify-content:space-between;gap:14px;font-variant-numeric:tabular-nums}.fr-tip .fr-tip-n{opacity:.75}
@media (prefers-reduced-motion:reduce){.fr-tip{transition:none}}`;
document.head.appendChild(st);

// Noms courts des secteurs, pour les tableaux et graphiques
/* ---------- Avertissements propres à un programme ----------
   Hypothèse forte de la maquette, incluse par défaut : le visiteur est prévenu, avec ce que donnerait le programme sans elle. */
const AVERTISSEMENTS = {
  arthaud: { mesures: ['Réaction des marchés'], texte: "Ce résultat compte une réaction des marchés aux expropriations sans indemnité : le CAC 40 perd la moitié de sa valeur, le crédit coûte plus cher et l'écart de taux avec l'Allemagne monte, puis ces effets s'effacent peu à peu. C'est une hypothèse de la maquette, pas une mesure de la candidate." },
  zemmour: { mesures: ['« Réduire de 2 millions', '240 000 étrangers au chômage'], texte: "Ce résultat prend à la lettre une promesse du candidat : deux millions d'immigrés de moins à la fin du quinquennat, soit 400 000 départs de plus que d'arrivées chaque année. En 2025, hors outre-mer, la France a éloigné environ 23 500 étrangers en situation irrégulière. Le pays compterait environ 4 % d'habitants de moins : la richesse par habitant baisserait donc moins que la richesse totale." }
};
function avertissement(id, a) {
  const w = AVERTISSEMENTS[id]; if (!w) return null;
  const l = pret(id) ? w.mesures.map(n => prog(id).mesures.find(x => x.nom.indexOf(n) === 0)) : []; if (!l.length || l.some(m => !m)) return { texte: w.texte };
  const sans = k => val(id, k, a) - l.reduce((s, m) => s + m.apport[a][cle(k)], 0);
  return { texte: w.texte, sans: { y: sans('y'), debt: sans('debt'), u: sans('u') } };
}
/* ---------- Bon ou mauvais signe pour l'économie ----------
   Le bleu et le rouge disent si ça monte ou si ça baisse ; une petite icône dit si c'est un bon signe pour l'économie :
   ✓ bon signe, ✗ mauvais signe, i ni bon ni mauvais (au toucher ou au survol : à quoi sert l'indicateur).
   sens : 1 bon signe quand ça monte, −1 quand ça baisse, 0 ni l'un ni l'autre ; cible : bon signe quand ça s'en rapproche.
   seuil : en dessous de cet écart, pas d'icône (presque pas de différence). Choix de l'utilisateur, 11 décembre 2026 :
   dette et déficit qui montent sont un mauvais signe ; pas de ✓ sur une dette qui monte encore d'une année à l'autre, même plus basse que sans changement ; le pouvoir d'achat des dixièmes n'a pas de verdict (il dit qui gagne et qui perd). */
const PA_NEUTRE = "Cet indicateur dit qui gagne et qui perd. Pour ces ménages, le bleu est un gain et le rouge une perte. Un euro de plus chez les plus modestes est presque tout dépensé et fait tourner l'économie ; chez les plus aisés, il est surtout épargné.";
const SIGNES = {
  y: { sens: 1, seuil: 0.1, t: "Plus de richesse produite, c'est plus de revenus à partager, plus d'emplois et plus d'impôts encaissés sans hausse de taux." },
  dE: { sens: 1, seuil: 5, t: "Plus d'emplois, c'est plus de revenus pour les ménages, plus de cotisations pour la Sécurité sociale et moins d'allocations chômage." },
  u: { sens: -1, seuil: 0.05, t: "Le chômage prive des personnes de revenu et de travail, coûte des allocations et fait perdre des compétences quand il dure." },
  def: { sens: -1, seuil: 0.05, t: "Le déficit s'ajoute chaque année à la dette et coûte des intérêts. Au-delà de 3 % du PIB, la France enfreint la règle européenne." },
  debt: { sens: -1, seuil: 0.3, t: "Plus de dette, c'est plus d'intérêts à payer chaque année, moins de marge en cas de crise et plus de dépendance envers les prêteurs.",
    n: "Cette dette serait plus basse que celle d'une France sans changement, mais elle monterait encore, cette année-là ou les suivantes. Pas de bon signe tant que la hausse n'est pas arrêtée." },
  infl: { cible: 2, seuil: 0.05, t: "La Banque centrale européenne vise 2 % par an. Au-dessus, la hausse des prix rogne le pouvoir d'achat ; nettement en dessous, l'économie risque de stagner. Bon signe quand l'inflation se rapproche de 2 %, mauvais signe quand elle s'en éloigne." },
  pa: { sens: 0, t: PA_NEUTRE },
  wsh: { sens: 0, t: "C'est un choix de partage. Plus de salaires, c'est plus de consommation ; plus de marges, c'est plus de moyens pour investir et verser des dividendes." },
  margin: { sens: 0, t: "C'est un choix de partage. Plus de marges, c'est plus de moyens pour investir et verser des dividendes ; plus de salaires, c'est plus de consommation." },
  va: { sens: 1, seuil: 0.05, t: "Plus d'activité, c'est plus de ventes, d'emplois et de moyens pour investir." },
  emp: { sens: 1, seuil: 5, t: "Plus d'emplois dans ce secteur, c'est plus de revenus pour les ménages et de cotisations pour la Sécurité sociale." },
  solde: { sens: 1, seuil: 0.5, t: "Un solde qui s'améliore, c'est moins à emprunter, donc moins de dette et d'intérêts." },
  oat: { sens: -1, seuil: 0.02, t: "Des taux plus élevés renchérissent la dette de l'État, mais aussi les crédits des ménages et des entreprises." },
  bal: { sens: 1, seuil: 0.05, t: "Un solde extérieur qui s'améliore desserre la contrainte extérieure : la France dépend moins de l'étranger pour financer ce qu'elle achète." },
  // tuyaux de la machine
  conso: { sens: 1, seuil: 2, t: "Plus de consommation, c'est plus de ventes pour les entreprises, qui embauchent : c'est le moteur du circuit." },
  revenus: { sens: 1, seuil: 2, t: "Plus de salaires et de revenus versés, c'est plus de pouvoir d'achat et de consommation." },
  exportations: { sens: 1, seuil: 2, t: "Plus d'exportations, c'est de l'activité payée par l'étranger, sans creuser la dette du pays." },
  emprunt: { sens: -1, seuil: 2, t: "Ce que l'État emprunte chaque année, c'est le déficit : il s'ajoute à la dette et coûte des intérêts." },
  interets: { sens: -1, seuil: 2, t: "Les intérêts de la dette ne financent ni école ni hôpital ; plus de la moitié part à l'étranger." },
  impM: { sens: 0, t: "Ces impôts financent les services publics et les prestations. Plus d'impôts pèse sur le revenu des ménages, mais réduit le déficit." },
  presta: { sens: 0, t: "C'est le revenu des retraités, des ménages aidés et des agents publics. Plus de prestations soutient la consommation, mais coûte plus cher à l'État." },
  impE: { sens: 0, t: "Ces impôts financent l'action publique. Plus d'impôts réduit les marges des entreprises, donc leurs moyens d'investir ; moins d'impôts creuse le déficit." },
  commandes: { sens: 0, t: "La dépense publique fait travailler les entreprises tout de suite, mais elle doit être payée, par l'impôt ou par l'emprunt." },
  importations: { sens: 0, t: "Les importations montent quand les Français consomment et investissent davantage, mais chaque euro importé fait travailler une entreprise étrangère." },
  epargne: { sens: 0, t: "L'épargne protège les ménages et finance l'investissement, mais quand elle grossit, la consommation, et donc l'activité, recule." }
};
['bas10', 'bas50', 'haut10', 'b10', 'h10', 'dec'].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(d => 'd' + d)).forEach(k => SIGNES[k] = SIGNES.pa);
const VERDICTS = { bon: "Bon signe pour l'économie", mauvais: "Mauvais signe pour l'économie", neutre: 'Ni bon ni mauvais : à quoi ça sert' };
// verdict d'une valeur v comparée à ref (0 si v est déjà un écart) : 'bon', 'mauvais', 'neutre', ou null si presque rien ne change
function signe(k, v, ref) {
  const s = SIGNES[k]; if (!s) return null;
  if (s.sens === 0) return 'neutre';
  ref = ref || 0;
  const d = s.cible !== undefined ? Math.abs(ref - s.cible) - Math.abs(v - s.cible) : (v - ref) * s.sens;
  return Math.abs(d) < s.seuil ? null : d > 0 ? 'bon' : 'mauvais';
}
// verdict quand l'indicateur monte (dir = 1) ou baisse (dir = −1) : pour les titres « ce qui fait monter… »
const signeSens = (k, dir) => { const s = SIGNES[k]; if (!s) return null; if (s.sens === 0 || s.cible !== undefined) return 'neutre'; return s.sens * dir > 0 ? 'bon' : 'mauvais'; };
const estNeutre = k => !!SIGNES[k] && SIGNES[k].sens === 0;
const SVG_VD = { bon: '<path d="M4.2 8.4l2.6 2.6 5-5.4"/>', mauvais: '<path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6"/>', neutre: '<path d="M8 7.3v4.2"/><circle cx="8" cy="4.7" r=".4"/>' };
const GLYPHE = { bon: '✓', mauvais: '✗', neutre: 'i' };
// l'icône, en HTML. o.span : dans un bouton (pas de bouton dans un bouton)
function icone(k, vd, o) {
  if (!vd) return '';
  o = o || {};
  const tag = o.span ? 'span' : 'button', lab = VERDICTS[vd];
  return `<${tag}${o.span ? ' role="img"' : ' type="button"'} class="vd vd-${vd}" data-vd="${k}" data-vv="${vd}" aria-label="${lab}" title="${o.span ? lab : ''}"><svg viewBox="0 0 16 16" aria-hidden="true">${SVG_VD[vd]}</svg></${tag}>`;
}
const iconeVal = (k, v, ref, o) => icone(k, signe(k, v, ref), o);
// la dette (serie : ses valeurs, t : l'année) : pas de bon signe si elle monte encore cette année-là ou plus tard
const signeDette = (serie, ref, t) => { const vd = signe('debt', serie[t], ref); return vd === 'bon' && serie.some((v, i) => i >= t && v > serie[i - 1] + 0.05) ? 'neutre' : vd; };
const iconeDette = (serie, ref, t, o) => icone('debt', signeDette(serie, ref, t), o);
const legendeSignes = () => `<p class="vd-legende"><span>${icone('y', 'bon', { span: true })} bon signe pour l'économie</span><span>${icone('debt', 'mauvais', { span: true })} mauvais signe</span><span>${icone('pa', 'neutre', { span: true })} ni bon ni mauvais</span><span class="vd-l2">Le bleu et le rouge disent seulement si ça monte ou si ça baisse. Touchez une icône pour savoir pourquoi.</span></p>`;
const texteSigne = (k, vd) => { const s = SIGNES[k]; return s && VERDICTS[vd] ? '<b>' + (vd === 'neutre' && s.n ? 'Ni bon ni mauvais signe' : VERDICTS[vd]) + '</b>' + (vd === 'neutre' && s.n || s.t) : null; };
const vdSt = document.createElement('style');
vdSt.textContent = `.vd{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;min-width:0;min-height:0;padding:0!important;margin:0 0 0 5px;border:1.5px solid currentColor!important;border-radius:50%!important;background:none!important;box-shadow:none!important;transform:none!important;color:var(--vd-neutre,#6b7090)!important;vertical-align:.12em;cursor:help;flex:none;position:relative;font:inherit;line-height:1}
.vd::after{content:'';position:absolute;inset:-12px}
.vd svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.vd-neutre svg circle{fill:currentColor}
.vd-bon{color:var(--vd-bon,#1E8E5A)!important}.vd-mauvais{color:var(--vd-mauvais,#B86E00)!important}
.vd:focus-visible{outline:2px solid currentColor;outline-offset:2px}
span.vd{cursor:inherit}span.vd::after{display:none}
.vd-legende{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;font-size:13.5px;color:var(--encre2,#4d5270);margin:10px 0 0}
.vd-legende>span{display:inline-flex;align-items:center;gap:2px}.vd-legende .vd{margin:0 4px 0 0}
.vd-legende .vd-l2{flex-basis:100%;display:block}`;
document.head.appendChild(vdSt);

const SEC_COURT = { indus: 'Autre industrie', aero: 'Aéronautique', energie: 'Énergie, eau', transp: 'Transports', hr: 'Hôtels, restaurants', tech: 'Numérique', finimmo: 'Finance, immobilier', servent: 'Services aux entreprises', nonmar: 'Services publics', autres: 'Autres services' };
const secNom = s => SEC_COURT[s.id] || s.nom;
window.FR = { SEC_COURT, secNom, R, A, CANDIDATS, REPERES, TOUS, QUI, nomComplet, prog, regler, pret, preparer, serie, val, bande, groupe, apports, raisons, court, resume, suppose, estimees, notePrets, titre,
  fmt, sgn, pct, spct, milliers, euros, seuros, md, NB, GLOSSAIRE, POURQUOI, fmtApport, SEUILS, dixiemeDe, uc, courbes, dixiemes, fourchettes, bulle, avertissement,
  SIGNES, VERDICTS, GLYPHE, legendeSignes, estNeutre, signe, signeSens, signeDette, icone, iconeVal, iconeDette,  texteSigne };
})();
