/* En-tête, onglets, pied de page et glossaire, communs à toutes les pages du site. */
(function () {
'use strict';
// Nom du site : provisoire, à remplacer ici seulement
const NOM_SITE = "Le Crash-test des programmes";
const PAGES = [
  ['index.html', 'La France de…', 'accueil'],
  ['pour-vous.html', 'Ce que ça change pour vous', 'pour-vous'],
  ['comparer.html', 'Comparer les programmes', 'comparer'],
  ['expliquer.html', 'Comment expliquer ces résultats', 'expliquer']
];
const ici = document.body.dataset.page || 'accueil';
const h = document.createElement('header'); h.className = 'site';
h.innerHTML = '<div class="wrap"><a class="marque" href="index.html"><i aria-hidden="true"><b></b><b></b><b></b></i>' + NOM_SITE + '</a>' +
  '<nav class="onglets-site" aria-label="Rubriques">' + PAGES.map(p => '<a href="' + p[0] + '"' + (p[2] === ici ? ' aria-current="page"' : '') + '>' + p[1] + '</a>').join('') + '</nav></div>';
document.body.insertBefore(h, document.body.firstChild);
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
window.SITE = { NOM_SITE };
})();
