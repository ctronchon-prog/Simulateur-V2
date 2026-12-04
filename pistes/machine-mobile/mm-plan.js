/* Le plan de la machine redessiné pour un écran en hauteur (360 de large) */
(function () {
const { F, ACTEURS, COUL, ep, fmtD } = MM, NS = 'http://www.w3.org/2000/svg';
const el = (t, at, p) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); if (p) p.appendChild(e); return e; };
const BOX = { mar: { x: 110, y: 10, w: 150, h: 52 }, apu: { x: 110, y: 150, w: 150, h: 54 },
  men: { x: 6, y: 360, w: 130, h: 100 }, ent: { x: 224, y: 360, w: 130, h: 100 }, rdm: { x: 224, y: 570, w: 130, h: 54 } };
// d : tracé ; l : position du nom et du montant (x, y, ancre) ; v : position du montant si elle diffère
const TR = {
  emprunt: { d: 'M160 62 L160 150', l: [152, 100, 'end'] },
  interets: { d: 'M215 150 L215 62', l: [222, 100, 'start'] },
  epargne: { d: 'M20 360 L20 36 L110 36', l: [28, 62, 'start'] },
  impM: { d: 'M60 360 L125 204', l: [90, 268, 'end'] },
  presta: { d: 'M150 204 L85 360', l: [134, 256, 'start'] },
  impE: { d: 'M300 360 L235 204', l: [270, 268, 'start'] },
  commandes: { d: 'M210 204 L275 360', l: [247, 310, 'end'] },
  conso: { d: 'M136 388 L224 388', l: [180, 378, 'middle'], v: [180, 408] },
  revenus: { d: 'M224 434 L136 434', l: [180, 454, 'middle'], v: [180, 469] },
  importations: { d: 'M260 460 L260 570', l: [250, 494, 'end'], g: '↓ ' },
  exportations: { d: 'M325 570 L325 460', l: [250, 536, 'end'], g: '↑ ' } };
const CSS = `.pl text{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
.pl .cadre{fill:#0B1747;stroke:#E8EEFF;stroke-width:1.5}
.pl .act.sel .cadre,.pl .act:focus .cadre{stroke:#FFD35C;stroke-width:2.5;outline:none}
.pl .act .t{font-weight:700;font-size:18px;fill:#fff}.pl .act .s{font:600 13px 'Barlow Condensed',sans-serif;fill:rgba(232,238,255,.78)}
.pl .fl{cursor:pointer}.pl .fl:focus{outline:none}.pl .fl.sel .l,.pl .fl:focus .l{filter:drop-shadow(0 0 4px rgba(255,211,92,.9))}
.pl .l{fill:none;stroke-linecap:round}
.pl .anim{fill:none;stroke:#0B1747;stroke-dasharray:2 12;stroke-linecap:round;animation:mmcoule 1.6s linear infinite}
@keyframes mmcoule{to{stroke-dashoffset:-28}}
.pl .n{font-weight:600;font-size:14px;fill:#fff;paint-order:stroke;stroke:#10205C;stroke-width:4px;stroke-linejoin:round}
.pl .v{font-weight:700;font-size:13.5px;paint-order:stroke;stroke:#10205C;stroke-width:4px;stroke-linejoin:round}
.pl .eteint{opacity:.12}.pl .act.eteint{opacity:.18}
.pl .hit{stroke:transparent;stroke-width:26;fill:none}
@media (prefers-reduced-motion:reduce){.pl .anim{display:none}}`;
if (!document.getElementById('pl-css')) { const s = document.createElement('style'); s.id = 'pl-css'; s.textContent = CSS; document.head.appendChild(s); }
// o : { acteurs: liste montrée (défaut : tous), surligne: clé, etiquettes: bool, clic: fonction(k) }
MM.plan = (svg, o = {}) => {
  const D = MM.donnees(MM.etat.id, MM.etat.an), mont = o.acteurs || Object.keys(BOX), etiq = o.etiquettes !== false;
  svg.innerHTML = ''; svg.setAttribute('viewBox', '0 0 360 ' + (o.hauteur || 632)); svg.classList.add('pl');
  const defs = el('defs', {}, svg);
  [['w', COUL[0]], ['b', COUL[1]], ['r', COUL[-1]]].forEach(c => { const m = el('marker', { id: 'pm-' + c[0], viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 3.4, markerHeight: 3.4, orient: 'auto-start-reverse', markerUnits: 'strokeWidth' }, defs); el('path', { d: 'M0 0 L10 5 L0 10 z', fill: c[1] }, m); });
  D.fl.forEach(f => {
    if (mont.indexOf(f.de) < 0 || mont.indexOf(f.a) < 0) return;
    const t = TR[f.k], col = COUL[f.sens], off = o.surligne && o.surligne !== f.k;
    const g = el('g', { class: 'fl' + (o.surligne === f.k ? ' sel' : '') + (off ? ' eteint' : ''), tabindex: o.clic ? 0 : -1, role: o.clic ? 'button' : 'img', 'aria-label': f.nom + ', ' + F.fmt(f.v, 0) + ' milliards, ' + fmtD(f) }, svg);
    el('path', { d: t.d, class: 'hit' }, g);
    el('path', { d: t.d, class: 'l', stroke: col, 'stroke-width': ep(f.v), 'marker-end': `url(#pm-${f.sens > 0 ? 'b' : f.sens < 0 ? 'r' : 'w'})` }, g);
    el('path', { d: t.d, class: 'anim', 'stroke-width': Math.max(1, ep(f.v) * 0.35) }, g);
    if (etiq) { const [x, y, a] = t.l; el('text', { x, y, 'text-anchor': a, class: 'n' }, g).textContent = (t.g || '') + f.court;
      const v = el('text', { x: t.v ? t.v[0] : x, y: t.v ? t.v[1] : y + 15, 'text-anchor': a, class: 'v' }, g); el('tspan', { fill: '#fff' }, v).textContent = F.fmt(f.v, 0) + ' Md€ ';
      el('tspan', { fill: f.sens ? col : 'rgba(232,238,255,.6)' }, v).textContent = fmtD(f); }
    if (o.clic) { g.onclick = () => o.clic(f.k); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.clic(f.k); } }; }
  });
  Object.keys(BOX).forEach(k => {
    if (mont.indexOf(k) < 0) return;
    const b = BOX[k], x = D.ind[k], off = o.surligne && !(D.fl.find(f => f.k === o.surligne && (f.de === k || f.a === k)));
    const g = el('g', { class: 'act' + (o.sel === k ? ' sel' : '') + (off ? ' eteint' : ''), tabindex: o.clic ? 0 : -1, role: o.clic ? 'button' : 'img', 'aria-label': ACTEURS[k].t }, svg);
    el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, class: 'cadre' }, g);
    if (!etiq) { el('text', { x: b.x + b.w / 2, y: b.y + b.h / 2 + 10, class: 't', 'text-anchor': 'middle', style: 'font-size:24px' }, g).textContent = ACTEURS[k].c; if (o.clic) { g.onclick = () => o.clic(k); } return; }
    el('text', { x: b.x + 10, y: b.y + 23, class: 't' }, g).textContent = ACTEURS[k].t;
    if (k === 'men') { const m = Math.max(2, Math.max.apply(null, x.dec.map(Math.abs))); el('text', { x: b.x + 10, y: b.y + 42, class: 's' }, g).textContent = "pouvoir d'achat";
      x.dec.forEach((v, d) => { const h = Math.abs(v) / m * 22, y0 = b.y + 76; el('rect', { x: b.x + 10 + d * 10.6, y: v >= 0 ? y0 - h : y0, width: 7.5, height: Math.max(1, h), fill: v >= 0 ? COUL[1] : COUL[-1] }, g); });
      el('line', { x1: b.x + 8, x2: b.x + b.w - 8, y1: b.y + 76, y2: b.y + 76, stroke: 'rgba(232,238,255,.4)' }, g);
      el('text', { x: b.x + 10, y: b.y + 96, class: 's' }, g).textContent = 'modestes → aisés'; }
    else { el('text', { x: b.x + 10, y: b.y + 42, class: 's' }, g).textContent = { mar: 'taux à 10 ans ', apu: 'solde ', ent: 'marge ', rdm: 'balance ' }[k] + F.pct(x.v); }
    if (o.clic) { g.onclick = () => o.clic(k); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.clic(k); } }; }
  });
};
})();
