/* Page « Comparer » : les courbes des dix candidats qui bougent avec les deux curseurs.
   CURSEURS (commun/curseurs.js, précalculé) : résultats du modèle pour 45 combinaisons par candidat ; entre deux, on interpole.

   VIVANT.serie(id, k)     série 2026-2037 d'un indicateur aux réglages en cours
   VIVANT.bande(id, k)     [minimum, maximum] de chaque année, tous réglages confondus : la fourchette complète
   VIVANT.cadre(k, de, a)  [minimum, maximum] des dix candidats à toutes les positions des curseurs : une échelle qui ne bouge pas
   VIVANT.figer()          prend les résultats exacts du moteur ; VIVANT.juste() : ils correspondent aux réglages en cours
   VIVANT.etat()           { l, e } : les réglages en cours
   VIVANT.reglages()       phrase qui décrit les réglages en cours
   VIVANT.monter(el, o)    construit curseurs et graphique ; o.indicateurs, o.choisi(), o.choisir(id), o.change()
   VIVANT.marquer()        redessine quand le candidat choisi dans la frise change */
(function () {
'use strict';
const F = window.FR, C = window.CURSEURS, A = F.A, NL = C.lectures.length, NE = C.efficacites.length, NA = C.annees.length, I0 = A.indexOf(C.annees[0]);
const GRP = { bas10: 1, bas50: 1, haut10: 1 };
/* Une couleur par candidat. Choisies pour se distinguer entre elles sur fond nuit et pour ne rappeler aucun parti
   (pas de rouge à gauche, pas de bleu à droite) ; le nom est toujours écrit au bout de la courbe. */
const COULEURS = { arthaud: '#7680F5', attal: '#31BAEF', glucksmann: '#FDE16B', rn: '#85C83F', lisnard: '#C94FB2', lfi: '#D07A10', philippe: '#4F9D70', roussel: '#CFD6FF', villepin: '#EE9AA6', zemmour: '#77FCBB' };
const etat = { l: REGLAGES.l, e: REGLAGES.e }; // lecture : 0 offre, 1 demande ; efficacité : −1 décevante, 0 comme annoncé, +1 meilleure

const depart = (id, k) => GRP[k] ? 0 : F.serie('ref', k)[0];
// Pendant que le curseur bouge, on interpole ; une fois arrêté, la page fait refaire les calculs (F.regler) puis figer() prend
// leurs résultats, pour que « Comparer » donne exactement les mêmes chiffres que les autres pages.
// En repartant, la valeur interpolée garde l'écart constaté au dernier arrêt, de moins en moins en s'éloignant : sans cela,
// chaque petit geste ferait reculer puis avancer le chiffre.
let exact = null;
const juste = () => !!exact && exact.l === etat.l && exact.e === etat.e;
function interpoler(id, k, l, e) {
  const g = C.p[id][k], p = l * (NL - 1), q = (e + 1) / 2 * (NE - 1), i = Math.min(NL - 2, Math.floor(p)), j = Math.min(NE - 2, Math.floor(q)), u = p - i, v = q - j;
  const c = (y, x, t) => g[(y * NL + x) * NA + t];
  return A.map((a, n) => { const t = n - I0; return t < 0 ? depart(id, k) : (1 - v) * ((1 - u) * c(j, i, t) + u * c(j, i + 1, t)) + v * ((1 - u) * c(j + 1, i, t) + u * c(j + 1, i + 1, t)); });
}
function figer() {
  exact = { l: etat.l, e: etat.e, p: {}, ecart: {} };
  Object.keys(C.p).forEach(id => { exact.p[id] = {}; exact.ecart[id] = {}; Object.keys(C.p[id]).forEach(k => { const v = exact.p[id][k] = F.serie(id, GRP[k] ? 'grp.' + k : k), a = interpoler(id, k, etat.l, etat.e); exact.ecart[id][k] = v.map((x, n) => x - a[n]); }); });
}
function serie(id, k) {
  if (juste()) return exact.p[id][k];
  const s = interpoler(id, k, etat.l, etat.e); if (!exact) return s;
  const reste = Math.max(0, 1 - Math.abs(etat.l - exact.l) * (NL - 1)) * Math.max(0, 1 - Math.abs(etat.e - exact.e) / 2 * (NE - 1)); // 1 à l'arrêt, 0 une case de la grille plus loin
  return reste ? s.map((x, n) => x + reste * exact.ecart[id][k][n]) : s;
}
// fourchette complète (135 calculs, voir outils/precalculer-curseurs.js)
const etendue = (id, k) => A.map((a, n) => { const t = n - I0, d = depart(id, k), b = t < 0 ? [d, d] : C.b[id][k][t]; return { lo: b[0], hi: b[1] }; });
const bande = (id, k) => etendue(id, k).map(x => [x.lo, x.hi]);

const cadre = (k, de, a) => { let lo = Infinity, hi = -Infinity; Object.keys(C.p).forEach(id => C.p[id][k].forEach((v, n) => { const an = C.annees[n % NA]; if (an >= de && an <= a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } })); const p = (hi - lo) * 0.002; return [lo - p, hi + p]; }; // un rien de marge : les valeurs précalculées sont arrondies, le calcul exact peut les dépasser d'un cheveu et faire bouger l'échelle

const { motL, motE } = window.REGLAGES;
const reglages = () => `l'économie réagit ${motL(etat.l)}, les mesures marchent ${motE(etat.e)}`;
// réglages qui donnent un extrême : lecture, efficacité, et qui paie les hausses de salaires
const motM = m => m === 0 ? 'les entreprises répercutent toutes les hausses de salaires dans leurs prix' : `les entreprises paient ${Math.round(m * 100)}${F.NB}% des hausses de salaires sur leurs marges`;
const combi = c => { const l = C.lectures[c % NL], e = C.efficacites[Math.floor(c / NL) % NE], m = C.marges[Math.floor(c / NL / NE)]; return `l'économie réagit ${motL(l)}, les mesures marchent ${motE(e)} et ${motM(m)}`; };

const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, at, par) => { const e = document.createElementNS(NS, tag); Object.keys(at || {}).forEach(k => e.setAttribute(k, at[k])); if (par) par.appendChild(e); return e; };
const pas = (lo, hi, n) => { const b = (hi - lo) / n, m = Math.pow(10, Math.floor(Math.log10(b))), s = [1, 2, 5, 10].map(x => x * m).find(x => x >= b), o = []; for (let v = Math.ceil(lo / s) * s; v <= hi + 1e-9; v += s) o.push(+v.toFixed(6)); return o; };

let redessiner = () => {};
function monter(el, o) {
  const IDS = F.CANDIDATS.map(c => c.id), nom = id => F.QUI[id].nom, FIN = A.indexOf(2032), idx = A.map((a, i) => i).filter(i => i <= FIN);
  let ind = o.indicateurs[0], survol = null;
  const vif = () => survol || o.choisi();
  el.innerHTML = `<div class="cv-regl">
      <div class="cv-c"><div class="cv-n"><label for="cv-l">L'économie réagit <output id="cv-lo" for="cv-l"></output></label></div>
        <input type="range" id="cv-l" autocomplete="off" min="0" max="100" value="50">
        <div class="cv-b" aria-hidden="true"><span><b>L'offre</b>ce que le pays peut produire</span><span><b>La demande</b>ce que les gens et l'État dépensent</span></div></div>
      <div class="cv-c"><div class="cv-n"><label for="cv-e">Les mesures marchent <output id="cv-eo" for="cv-e"></output></label><span class="mot cv-i" data-g="prudence" tabindex="0" role="button" aria-label="Pourquoi ce curseur descend plus qu'il ne monte">i</span></div>
        <input type="range" id="cv-e" autocomplete="off" min="-100" max="100" value="0">
        <div class="cv-b" aria-hidden="true"><span><b>Moins bien</b>recettes et économies −25 %, coûts +15 %</span><span><b>Mieux</b>recettes et économies +10 %, coûts −5 %</span></div></div>
      <button type="button" class="cv-zero" id="cv-0">Remettre au milieu</button>
    </div>
    <label class="cv-garder"><input type="checkbox" id="cv-g" autocomplete="off"${REGLAGES.garde ? ' checked' : ''}><span>Conserver ces réglages pour tout le site<small id="cv-gn"></small></span></label>
    <div class="cv-graphe">
      <div class="chips cv-ind" role="group" aria-label="Ce que montrent les courbes">${o.indicateurs.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${!i}">${x.bouton}</button>`).join('')}</div>
      <p class="cv-titre"></p>
      <div class="cv-zone"></div>
      <p class="cv-lu"></p>
    </div>`;
  const $ = s => el.querySelector(s), zone = $('.cv-zone'), lu = $('.cv-lu'), il = $('#cv-l'), ie = $('#cv-e');
  const ecrire = (v, unite) => (ind.ecart ? F.sgn : F.fmt)(v, ind.dec) + (unite === false ? '' : F.NB + '%');
  const texte = v => ind.k === 'dE' ? (Math.abs(v) < 5 ? '0' : (v > 0 ? '+' : '−') + F.milliers(v)) : ecrire(v);
  // En glissant, un chiffre ne change que si la valeur passe franchement l'arrondi : sinon il clignoterait entre 1,2 et 1,3. À l'arrêt, le chiffre exact.
  const marge = () => ind.k === 'dE' ? 1 : ind.k === 'debt' ? 0.1 : 0.01;
  const chiffre = (v, avant) => { const t = texte(v); return !avant || juste() || t === avant || (texte(v - marge()) !== avant && texte(v + marge()) !== avant) ? t : avant; };
  let G = null; // éléments du graphique, reconstruits seulement quand la taille ou l'indicateur change

  // le texte d'un curseur passe parfois à la ligne : on garde toujours la place du plus long, sinon le graphique saute pendant qu'on glisse
  function reserver() {
    [['#cv-lo', motL, [0, 0.25, 0.5, 0.75, 1]], ['#cv-eo', motE, [-1, -0.5, 0, 0.5, 1]]].forEach(([s, mot, vals], n) => { const out = $(s), z = out.closest('.cv-n'), avant = out.textContent; z.style.minHeight = '';
      const h = vals.map(v => { out.textContent = mot(v); return z.offsetHeight; }), max = Math.max(...h); out.textContent = avant; z.style.minHeight = max + 'px';
      if (!n) el.style.setProperty('--cv-sup', max - Math.min(...h) + 'px'); }); // le bouton « Remettre au milieu » descend d'autant
  }
  function construire() {
    reserver();
    const W = Math.max(300, zone.clientWidth), H = Math.max(300, zone.clientHeight), petit = W < 560, m = { l: ind.k === 'dE' ? 54 : 40, r: petit ? 134 : 172, t: 14, b: 26 };
    zone.querySelectorAll('svg,button').forEach(x => x.remove());
    // échelle fixe : celle de toutes les combinaisons, pour que les courbes bougent et pas le cadre
    const R = F.serie('ref', ind.k), ref = idx.map(i => ind.ecart ? 0 : R[i]);
    let lo = Math.min(...ref), hi = Math.max(...ref); IDS.forEach(id => idx.forEach(i => { const x = etendue(id, ind.k)[i]; lo = Math.min(lo, x.lo); hi = Math.max(hi, x.hi); }));
    const p = (hi - lo) * 0.04; lo -= p; hi += p;
    const X = i => m.l + i / FIN * (W - m.l - m.r), Y = v => m.t + (hi - v) / (hi - lo) * (H - m.t - m.b);
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `${ind.titre} de 2026 à 2032 : une courbe par candidat, aux réglages choisis` }); zone.prepend(s);
    pas(lo, hi, petit ? 5 : 7).forEach(v => { sv('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'cv-g' }, s); sv('text', { x: m.l - 7, y: Y(v) + 4, 'text-anchor': 'end', class: 'fr-ax' }, s).textContent = ind.k === 'dE' ? F.sgn(v / 1000, 1) + F.NB + 'M' : (ind.ecart ? F.sgn : F.fmt)(v, 0); });
    idx.forEach(i => { if (petit && i % 2) return; sv('text', { x: X(i), y: H - 6, 'text-anchor': 'middle', class: 'fr-ax' }, s).textContent = A[i]; });
    sv('path', { d: ref.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(v)).join(''), class: 'cv-ref' }, s);
    const bd = sv('path', { class: 'cv-bande' }, s), ext = ['hi', 'lo'].map(k => ({ k, c: sv('circle', { r: 3.5 }, s), t: sv('text', { class: 'cv-ext', 'text-anchor': 'end' }, s) }));
    const L = {}; IDS.forEach(id => { const g = sv('g', { class: 'cv-s' }, s);
      const fil = sv('path', { class: 'cv-fil', stroke: 'transparent' }, s), b = document.createElement('button'); b.type = 'button'; b.className = 'cv-l'; b.innerHTML = `<i style="background:${COULEURS[id]}"></i><span></span><b></b>`; b.children[1].textContent = nom(id); zone.appendChild(b);
      b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') viser(id); }); b.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') viser(null); });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) viser(id); }); b.addEventListener('blur', () => viser(null));
      b.addEventListener('click', () => { survol = null; o.choisir(o.choisi() === id ? null : id); });
      L[id] = { g, b, fil, l: sv('path', { class: 'cv-t', stroke: COULEURS[id] }, g), pt: sv('circle', { r: 4.5, fill: COULEURS[id], class: 'cv-pt' }, g) }; });
    const cur = sv('line', { y1: m.t, y2: H - m.b, class: 'cv-cur', opacity: 0 }, s);
    const cible = sv('rect', { x: m.l - 6, y: 0, width: W - m.l - m.r + 14, height: H - m.b, fill: 'transparent' }, s);
    G = { W, H, m, X, Y, L, bd, ext, cur, ref, S: {} };
    // la courbe la plus proche du pointeur
    const proche = ev => { const r = s.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, f = Math.max(0, Math.min(FIN, (x - m.l) / (W - m.l - m.r) * FIN)), i = Math.min(FIN - 1, Math.floor(f));
      let b = null, d = 26; IDS.forEach(id => { const q = G.S[id], v = q[i] + (q[i + 1] - q[i]) * (f - i), e = Math.abs(Y(v) - y); if (e < d) { d = e; b = id; } }); return { id: b, i: Math.round(f) }; };
    const bouge = ev => { const z = proche(ev); viser(z.id); const id = z.id; cur.setAttribute('opacity', id ? 1 : 0); if (!id) { F.bulle(null); return; }
      cur.setAttribute('x1', X(z.i)); cur.setAttribute('x2', X(z.i)); const t = etendue(id, ind.k)[z.i], li = (a, v) => `<div><span>${a}</span><span>${texte(v)}</span></div>`;
      F.bulle(`<b>${nom(id)}, ${A[z.i]}</b>` + li('Au plus haut', t.hi) + li('Avec vos réglages', G.S[id][z.i]) + li('Au plus bas', t.lo) + `<div class="fr-tip-n"><span>Si rien ne change</span><span>${texte(ref[z.i])}</span></div>`, ev.clientX, ev.clientY);
      const tip = document.querySelector('.fr-tip'); if (tip && ev.clientX > tip.offsetWidth + 40) tip.style.left = (ev.clientX + window.scrollX - tip.offsetWidth - 18) + 'px'; }; // à gauche du pointeur, pour ne pas cacher les noms
    cible.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') bouge(e); });
    cible.addEventListener('pointerleave', () => { viser(null); cur.setAttribute('opacity', 0); F.bulle(null); });
    cible.addEventListener('click', e => { const z = proche(e); if (z.id) { survol = null; o.choisir(z.id); } else if (o.choisi()) o.choisir(null); });
    dessiner();
  }
  function viser(id) { if (id === survol) return; survol = id; teinter(); }

  function dessiner() {
    if (!G) return;
    const { X, Y, L, S, m, H, W } = G, gap = 21;
    IDS.forEach(id => { const q = S[id] = serie(id, ind.k), d = idx.map(i => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(q[i]).toFixed(1)).join(''); L[id].l.setAttribute('d', d); L[id].pt.setAttribute('cx', X(FIN)); L[id].pt.setAttribute('cy', Y(q[FIN])); L[id].b.lastChild.textContent = L[id].mot = chiffre(q[FIN], L[id].mot); L[id].y = Y(q[FIN]); });
    // étiquettes : au bout de chaque courbe, écartées quand elles se touchent
    const o2 = IDS.slice().sort((a, b) => L[a].y - L[b].y), ys = o2.map(id => L[id].y);
    for (let j = 1; j < ys.length; j++) ys[j] = Math.max(ys[j], ys[j - 1] + gap);
    ys[ys.length - 1] = Math.min(ys[ys.length - 1], H - m.b - 2); for (let j = ys.length - 2; j >= 0; j--) ys[j] = Math.min(ys[j], ys[j + 1] - gap);
    o2.forEach((id, j) => { L[id].b.style.transform = `translate(${W - m.r + 20}px,${(ys[j] - 10).toFixed(1)}px)`; L[id].fil.setAttribute('d', `M${X(FIN) + 6} ${L[id].y.toFixed(1)}L${W - m.r + 20} ${ys[j].toFixed(1)}`); });
    $('#cv-lo').textContent = motL(etat.l); $('#cv-eo').textContent = motE(etat.e);
    il.value = Math.round(etat.l * 100); ie.value = Math.round(etat.e * 100); il.setAttribute('aria-valuetext', motL(etat.l)); ie.setAttribute('aria-valuetext', motE(etat.e));
    $('#cv-0').disabled = etat.l === 0.5 && etat.e === 0;
    teinter();
  }
  function teinter() {
    if (!G) return; const { X, Y, L, S, bd, ext } = G, id = vif();
    zone.classList.toggle('vif', !!id);
    IDS.forEach(i => { L[i].g.classList.toggle('on', i === id); L[i].b.classList.toggle('on', i === id); L[i].b.setAttribute('aria-pressed', i === o.choisi()); L[i].fil.setAttribute('stroke', COULEURS[i]); L[i].fil.setAttribute('opacity', !id || i === id ? 0.6 : 0.1); });
    const vis = !!id; bd.style.display = vis ? '' : 'none'; ext.forEach(x => { x.c.style.display = x.t.style.display = vis ? '' : 'none'; });
    if (!vis) { lu.innerHTML = 'Passez la souris sur une courbe, ou touchez un nom, pour voir jusqu\'où elle peut monter et descendre.'; return; }
    L[id].g.parentNode.insertBefore(L[id].g, G.cur);
    const t = etendue(id, ind.k), col = COULEURS[id];
    bd.setAttribute('d', idx.map(i => (i ? 'L' : 'M') + X(i) + ' ' + Y(t[i].hi)).join('') + idx.slice().reverse().map(i => 'L' + X(i) + ' ' + Y(t[i].lo)).join('') + 'Z'); bd.setAttribute('fill', col); bd.setAttribute('stroke', col);
    const x = t[FIN]; ext.forEach(q => { const v = x[q.k]; q.c.setAttribute('cx', X(FIN)); q.c.setAttribute('cy', Y(v)); q.c.setAttribute('fill', col); q.t.setAttribute('x', X(FIN) - 9); q.t.setAttribute('y', Y(v) + (q.k === 'hi' ? -5 : 14)); q.t.textContent = texte(v); });
    lu.innerHTML = `<b>${F.nomComplet(id)}</b>, en 2032 : <b>${L[id].mot}</b> avec vos réglages. Au plus bas, <b>${texte(x.lo)}</b> (${combi(C.x[id][ind.k][0])}). Au plus haut, <b>${texte(x.hi)}</b> (${combi(C.x[id][ind.k][1])}).`;
  }
  function titre() { $('.cv-titre').innerHTML = `<span><b>${ind.titre}</b> ${ind.sous}</span><span class="cv-leg"><i></i>si rien ne change</span>`; }

  let attente = null;
  const change = () => { dessiner(); clearTimeout(attente); attente = setTimeout(() => { if (ig.checked) REGLAGES.garder(etat.l, etat.e); o.change(); }, 160); };
  // la case : les autres pages suivent les réglages, et les changements faits ensuite ici
  const ig = $('#cv-g'), noteG = () => { $('#cv-gn').textContent = ig.checked ? 'Les autres pages suivent vos curseurs.' : "Sinon, les autres pages restent au milieu."; };
  ig.addEventListener('change', () => { if (ig.checked) REGLAGES.garder(etat.l, etat.e); else REGLAGES.oublier(); noteG(); }); noteG();
  // chaque cran compte, même tout près du milieu : pas d'attraction, sinon les valeurs restent figées puis sautent de plusieurs crans
  il.addEventListener('input', () => { etat.l = +il.value / 100; change(); });
  ie.addEventListener('input', () => { etat.e = +ie.value / 100; change(); });
  $('#cv-0').addEventListener('click', () => { const a = Object.assign({}, etat), t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420;
    const va = t => { const p = dur ? Math.min(1, Math.max(0, t - t0) / dur) : 1, f = 1 - Math.pow(1 - p, 3); etat.l = p === 1 ? 0.5 : a.l + (0.5 - a.l) * f; etat.e = p === 1 ? 0 : a.e * (1 - f); change(); if (p < 1) requestAnimationFrame(va); }; requestAnimationFrame(va); il.focus(); });
  $('.cv-ind').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ind = o.indicateurs[+b.dataset.i]; el.querySelectorAll('.cv-ind button').forEach(x => x.setAttribute('aria-pressed', x === b)); titre(); construire(); });
  redessiner = dessiner; if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserver); // la largeur du texte dépend de la police
  titre(); construire();
  if (window.ResizeObserver) { let w = zone.clientWidth, h = zone.clientHeight; new ResizeObserver(() => { if (Math.abs(zone.clientWidth - w) > 2 || Math.abs(zone.clientHeight - h) > 2) { w = zone.clientWidth; h = zone.clientHeight; construire(); } }).observe(zone); }
}
window.VIVANT = { serie, bande, cadre, reglages, juste, figer: () => { figer(); redessiner(); }, etat: () => ({ l: etat.l, e: etat.e }), monter, marquer: () => redessiner(), COULEURS };
})();
