/* En-tête, onglets, pied de page et glossaire, communs à toutes les pages du site. */
(function () {
'use strict';
// Nom du site : provisoire, à remplacer ici seulement
const NOM_SITE = "Le Crash-test des programmes";
const PAGES = [
  ['index.html', 'La France de…', 'accueil', 'Candidats'],
  ['pour-vous.html', 'Ce que ça change pour vous', 'pour-vous', 'Pour vous'],
  ['comparer.html', 'Comparer les programmes', 'comparer', 'Comparer'],
  ['expliquer.html', 'Comment expliquer ces résultats', 'expliquer', 'Expliquer']
];
const ici = document.body.dataset.page || 'accueil';
const h = document.createElement('header'); h.className = 'site';
h.innerHTML = '<div class="wrap"><a class="marque" href="index.html"><i aria-hidden="true"><b></b><b></b><b></b></i>' + NOM_SITE + '</a>' +
  '<nav class="onglets-site" aria-label="Rubriques">' + PAGES.map(p => '<a href="' + p[0] + '"' + (p[2] === ici ? ' aria-current="page"' : '') + '><span class="long">' + p[1] + '</span><span class="court">' + p[3] + '</span></a>').join('') + '</nav></div>';
document.body.insertBefore(h, document.body.firstChild);
if (!document.querySelector('link[rel=icon]')) { const ic = document.createElement('link'); ic.rel = 'icon'; ic.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="10" height="20" fill="#1B2A8F"/><rect x="10" width="10" height="20" fill="#F4F5F9"/><rect x="20" width="10" height="20" fill="#D12F23"/></svg>'); document.head.appendChild(ic); }
// hauteur réelle de l'en-tête, pour ce qui reste collé en haut de page (bandeau des miniatures, colonnes)
const hauteur = () => document.documentElement.style.setProperty('--entete', h.offsetHeight + 'px');
hauteur(); window.addEventListener('resize', hauteur); if (document.fonts) document.fonts.ready.then(hauteur);
const f = document.createElement('footer'); f.className = 'pied-site';
f.innerHTML = '<div class="wrap"><div><p>Les programmes sont saisis par extrapolation à partir de ce que les candidats ont publié : ce ne sont pas des chiffrages officiels. Tous les résultats sont des projections, comparées à une France où rien ne change (budget 2027 prolongé).</p>' +
  '<p>Construit par un journaliste économique avec Claude, l\'intelligence artificielle d\'Anthropic. <a href="expliquer.html#coulisses">Comment on l\'a construit</a></p></div>' +
  '<div><p><a href="https://ctronchon-prog.github.io/Simulateur-economie-France-/">Le simulateur complet</a></p><p><a href="https://ctronchon-prog.github.io/Simulateur-economie-France-/methode.html">Méthode et sources</a></p><p>Candidats dans l\'ordre alphabétique.</p></div></div>';
document.body.appendChild(f);
document.title = document.title.replace('{site}', NOM_SITE);

// Glossaire : tout élément .mot[data-g] ouvre sa définition au survol ou au focus
const montre = m => { const g = window.FR && FR.GLOSSAIRE[m.dataset.g]; if (!g) return; const r = m.getBoundingClientRect(); FR.bulle('<b>' + g[0] + '</b>' + g[1], r.left + r.width / 2, r.top); };
document.addEventListener('pointerover', e => { const m = e.target.closest && e.target.closest('.mot'); if (m) montre(m); });
document.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('.mot')) FR.bulle(null); });
document.addEventListener('focusin', e => { const m = e.target.closest && e.target.closest('.mot'); if (m) montre(m); });
document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('.mot')) FR.bulle(null); });
// Typographie française : espaces insécables avant ? ! ; : et à l'intérieur des guillemets, y compris dans le texte ajouté plus tard
const TYPO = [[/ ([?!;])/g, '\u202f$1'], [/ :/g, '\u00a0:'], [/« /g, '«\u00a0'], [/ »/g, '\u00a0»']];
const typo = n => { if (n.nodeType === 3) { const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName)) return; let v = n.nodeValue; if (!/ [?!;:»]|« /.test(v)) return; TYPO.forEach(r => v = v.replace(r[0], r[1])); if (v !== n.nodeValue) n.nodeValue = v; }
  else if (n.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(n.nodeName)) n.childNodes.forEach(typo); };
typo(document.body);
new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') typo(m.target); else m.addedNodes.forEach(typo); })).observe(document.body, { childList: true, subtree: true, characterData: true });
// Lien d'évitement pour le clavier
{ const m = document.querySelector('main') || document.querySelector('.hero') || document.querySelector('section'); if (m) { if (!m.id) m.id = 'contenu'; const ev = document.createElement('a'); ev.className = 'evitement'; ev.href = '#' + m.id; ev.textContent = 'Aller au contenu'; document.body.prepend(ev); } }
// Propositions de design, à comparer avec l'actuel : bouton en bas d'écran, ou ?design=ondes / ruban / lunes / ciel
document.documentElement.dataset.page = ici;
const DESIGNS = [['actuel', 'Actuel'], ['ondes', 'Ondes'], ['ruban', 'Ruban'], ['lunes', 'Lunes'], ['ciel', 'Ciel']];
const DESIGN = (() => { let q = new URLSearchParams(location.search).get('design'); try { if (q) localStorage.setItem('design', q); q = q || localStorage.getItem('design'); } catch (e) {} return DESIGNS.some(d => d[0] === q) ? q : 'actuel'; })();
const BASE = document.querySelector('script[src*="commun/site.js"]').getAttribute('src').replace('site.js', '');
const appliquerDesign = d => {
  const h = document.documentElement, aff = d !== 'actuel';
  h.classList.toggle('t-affiche', aff);
  DESIGNS.forEach(x => h.classList.toggle('v-' + x[0], x[0] === d));
  if (aff && !document.getElementById('theme-affiche')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'theme-affiche'; l.href = BASE + 'theme-affiche.css'; document.head.appendChild(l); }
};
appliquerDesign(DESIGN);
const bascule = document.createElement('div'); bascule.className = 'bascule-design'; bascule.setAttribute('role', 'group'); bascule.setAttribute('aria-label', 'Comparer les designs');
bascule.innerHTML = '<span>Design</span>' + DESIGNS.map(d => '<button data-d="' + d[0] + '">' + d[1] + '</button>').join('');
const majB = d => bascule.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === d));
bascule.onclick = e => { const b = e.target.closest('button'); if (!b) return; try { localStorage.setItem('design', b.dataset.d); } catch (x) {} appliquerDesign(b.dataset.d); majB(b.dataset.d); };
majB(DESIGN); document.body.appendChild(bascule);
window.SITE = { NOM_SITE };
})();
