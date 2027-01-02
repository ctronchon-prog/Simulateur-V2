/* Portraits illustrés des candidats, fournis par Clément le 30 décembre 2026 : une image par candidat dans commun/portraits/.
   <id>.webp (400 × 480) pour la grille de l'accueil, <id>-petit.webp (120 × 144) pour les miniatures rondes.
   FR.portrait(id, grand) renvoie une chaîne SVG (200 × 240) qui contient l'image. */
(function () {
'use strict';
const IDS = ['arthaud', 'attal', 'glucksmann', 'rn', 'lisnard', 'lfi', 'philippe', 'roussel', 'villepin', 'zemmour'];
function portrait(id, grand) {
  if (!IDS.includes(id)) return '';
  return `<svg viewBox="0 0 200 240" aria-hidden="true" focusable="false"><rect width="200" height="240" fill="#E5EBF5"/><image href="commun/portraits/${id}${grand ? '' : '-petit'}.webp" width="200" height="240"/></svg>`;
}
window.FR = window.FR || {}; window.FR.portrait = portrait;
})();
