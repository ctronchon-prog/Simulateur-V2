/* En-tête, onglets, pied de page et glossaire, communs à toutes les pages du site. */
(function () {
'use strict';
// Nom du site : provisoire, à remplacer ici seulement
const NOM_SITE = "Le Crash-test des programmes";
const PAGES = [
  ['index.html', 'La France de…', 'accueil', 'Candidats'],
  ['comparer.html', 'Comparer les programmes', 'comparer', 'Comparer'],
  ['pour-vous.html', 'Ce que ça change pour vous', 'pour-vous', 'Pour vous'],
  ['expliquer.html', 'Expliquer ces résultats', 'expliquer', 'Expliquer'],
  ['labo.html', 'Le labo', 'labo', 'Labo']
];
const ici = document.body.dataset.page || 'accueil';
const h = document.createElement('header'); h.className = 'site';
h.innerHTML = '<div class="wrap"><a class="marque" href="index.html"><i aria-hidden="true"><b></b><b></b><b></b></i>' + NOM_SITE + '</a>' +
  '<nav class="onglets-site" aria-label="Rubriques">' + PAGES.map(p => '<a href="' + p[0] + '"' + (p[2] === ici ? ' aria-current="page"' : '') + '><span class="long">' + p[1] + '</span><span class="court">' + p[3] + '</span></a>').join('') + '</nav></div>';
document.body.insertBefore(h, document.body.firstChild);
if (!document.querySelector('link[rel=icon]')) { const ic = document.createElement('link'); ic.rel = 'icon'; ic.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="10" height="20" fill="#1B2A8F"/><rect x="10" width="10" height="20" fill="#F4F5F9"/><rect x="20" width="10" height="20" fill="#D12F23"/></svg>'); document.head.appendChild(ic); }
// hauteur réelle de l'en-tête (onglets et frise des candidats), pour ce qui reste collé en haut de page (colonnes, résultat)
// --h-entete : sa hauteur ; --h-vu : ce qu'il occupe à l'écran (0 quand il est caché parce qu'on descend dans la page)
const hauteur = () => document.documentElement.style.setProperty('--h-entete', h.offsetHeight + 'px');
hauteur(); window.addEventListener('resize', hauteur); if (document.fonts) document.fonts.ready.then(hauteur);
if (window.ResizeObserver) new ResizeObserver(hauteur).observe(h);
const f = document.createElement('footer'); f.className = 'pied-site';
f.innerHTML = '<div class="wrap"><div><p>Les programmes viennent de ce que les candidats ont publié. Quand ils ne donnent pas de chiffre, le site en estime un : ce ne sont pas des chiffrages officiels. Tous les résultats sont des projections, comparées à une France où rien ne change (budget 2027 prolongé).</p>' +
  '<p>Par défaut, pour ne pas prendre parti, le modèle donne autant de poids à l\'offre qu\'à la demande et considère que chaque mesure coûte et rapporte autant qu\'annoncé : ces deux réglages se changent sur la page <a href="comparer.html" style="display:inline">Comparer</a>.</p>' +
  '<p>Construit par un journaliste économique avec Claude, l\'intelligence artificielle d\'Anthropic. <a href="expliquer.html#coulisses">Comment on l\'a construit</a></p></div>' +
  '<div><p><a href="ecole-hopital.html">L\'école et l\'hôpital</a></p><p><a href="expliquer.html#coulisses">Méthode et sources</a></p><p><a href="https://ctronchon-prog.github.io/Simulateur-economie-France-/">Le simulateur complet</a></p><p><a href="mentions.html">Mentions légales</a></p><p>Candidats dans l\'ordre alphabétique.</p></div></div>';
document.body.appendChild(f);
document.title = document.title.replace('{site}', NOM_SITE);

// Glossaire : tout élément .mot[data-g] ouvre sa définition au survol ou au focus
const montre = m => { const g = window.FR && FR.GLOSSAIRE[m.dataset.g]; if (!g) return; const r = m.getBoundingClientRect(); FR.bulle('<b>' + g[0] + '</b>' + g[1], r.left + r.width / 2, r.top); };
document.addEventListener('pointerover', e => { const m = e.target.closest && e.target.closest('.mot'); if (m) montre(m); });
document.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('.mot')) FR.bulle(null); });
document.addEventListener('focusin', e => { const m = e.target.closest && e.target.closest('.mot'); if (m) montre(m); });
document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('.mot')) FR.bulle(null); });
// Icônes bon / mauvais signe (.vd) : explication au survol, au focus ou au toucher ; un autre toucher la referme
let vdOuvert = null, vdY = 0;
const montreVd = b => { const t = window.FR && FR.texteSigne(b.dataset.vd, b.dataset.vv); if (!t) return; const r = b.getBoundingClientRect(); FR.bulle(t, r.left + r.width / 2, r.top); vdOuvert = b; vdY = window.scrollY; };
const cacheVd = () => { if (vdOuvert) { FR.bulle(null); vdOuvert = null; } };
const vdDe = e => e.target.closest && !e.target.closest('.vd-legende') && e.target.closest('.vd');
document.addEventListener('pointerover', e => { const b = vdDe(e); if (b && e.pointerType !== 'touch') montreVd(b); });
document.addEventListener('pointerout', e => { if (vdDe(e) && e.pointerType !== 'touch') cacheVd(); });
document.addEventListener('focusin', e => { const b = vdDe(e); if (b && b.tagName === 'BUTTON') montreVd(b); });
document.addEventListener('focusout', e => { if (vdDe(e)) cacheVd(); });
document.addEventListener('click', e => { const b = vdDe(e); if (b && b.tagName === 'BUTTON') { e.preventDefault(); e.stopPropagation(); montreVd(b); } else cacheVd(); }, true);
window.addEventListener('scroll', () => { if (vdOuvert && Math.abs(window.scrollY - vdY) > 60) cacheVd(); }, { passive: true });
// Typographie française : espaces insécables avant ? ! ; : et à l'intérieur des guillemets, y compris dans le texte ajouté plus tard
// et à l'intérieur des nombres (643 600, 12 %, 1 478 €), pour qu'aucun chiffre ne soit coupé en fin de ligne
const TYPO = [[/ ([?!;])/g, '\u202f$1'], [/ :/g, '\u00a0:'], [/« /g, '«\u00a0'], [/ »/g, '\u00a0»'], [/(\d) (?=\d{3}(?!\d))/g, '$1\u202f'], [/(\d) (?=[€%])/g, '$1\u202f'], [/(\d) (?=Md€)/g, '$1\u00a0']];
const typo = n => { if (n.nodeType === 3) { const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName)) return; let v = n.nodeValue; if (!/ [?!;:»]|« |\d [\d€%M]/.test(v)) return; TYPO.forEach(r => v = v.replace(r[0], r[1])); if (v !== n.nodeValue) n.nodeValue = v; }
  else if (n.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(n.nodeName)) n.childNodes.forEach(typo); };
typo(document.body);
new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') typo(m.target); else m.addedNodes.forEach(typo); })).observe(document.body, { childList: true, subtree: true, characterData: true });
// Au clavier : beaucoup d'actions reconstruisent un morceau de page, et le bouton actif disparaît avec. On rend le focus à son remplaçant,
// retrouvé dans le même bloc par ses attributs data-…, ou à défaut par sa place.
{
  const reperer = el => { if (el.id) return () => document.getElementById(el.id);
    const bloc = el.parentElement && el.parentElement.closest('[id]'); if (!bloc) return null;
    const tag = el.tagName.toLowerCase(), d = [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => '[' + a.name + '="' + CSS.escape(a.value) + '"]').join(''), rang = [...bloc.querySelectorAll(tag + d)].indexOf(el), id = bloc.id;
    return () => { const b = document.getElementById(id); return b && b.querySelectorAll(tag + d)[rang]; }; };
  const suivre = () => { const el = document.activeElement; if (!el || !el.matches('button,select,[role=button],[role=tab],input[type=checkbox]')) return;
    const retrouver = reperer(el); if (!retrouver) return;
    setTimeout(() => { if (el.isConnected || (document.activeElement && document.activeElement !== document.body)) return; const n = retrouver(); if (n) n.focus({ preventScroll: true }); }, 0); };
  ['click', 'change', 'keydown'].forEach(t => document.addEventListener(t, suivre, true));
}
// Lien d'évitement pour le clavier
{ const m = document.querySelector('main') || document.querySelector('.hero') || document.querySelector('section'); if (m) { if (!m.id) m.id = 'contenu'; const ev = document.createElement('a'); ev.className = 'evitement'; ev.href = '#' + m.id; ev.textContent = 'Aller au contenu'; document.body.prepend(ev); } }
document.documentElement.dataset.page = ici;
window.SITE = { NOM_SITE, hauteur };
})();
