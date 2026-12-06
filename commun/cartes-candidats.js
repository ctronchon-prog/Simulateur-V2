/* Cartes photo des candidats : drapeau tricolore derrière, photo devant.
   Au repos : carte grise et un peu plus petite. Au survol (ou au clavier) : le drapeau se déploie
   bande par bande puis ondule, la photo reprend ses couleurs et monte légèrement.

   Pas encore branché sur le site. Pour l'activer (voir README de pistes/cartes-candidats) :
     1. charger commun/cartes-candidats.css et commun/cartes-candidats.js ;
     2. remplacer F.portrait(c.id) par FR.cartePhoto(c.id) dans index.html (galerie et miniatures).

   FR.cartePhoto(id) renvoie le contenu d'un cadre 5:6 (même gabarit que les anciens portraits dessinés).
   Si la photo manque, la carte affiche le monogramme du candidat.
   Les photos sont dans commun/photos/ (480 × 576, recadrées tête et épaules).
   Une photo détourée (PNG transparent) se déclare avec detoure: true : elle est alors posée
   directement sur le drapeau, sans fenêtre. */
(function () {
'use strict';

/* Chemin des photos, relatif à la page qui affiche les cartes. Modifiable : FR.cartes.dossier = '../commun/photos/'. */
const REGLAGES = { dossier: 'commun/photos/' };

/* Ordre alphabétique des noms. credit : à remplir avec l'auteur et la licence indiqués sur la page de la photo. */
const CANDIDATS = [
  { id: 'arthaud',    prenom: 'Nathalie',  nom: 'Arthaud',     tri: 'Arthaud',    parti: 'Lutte ouvrière',             ini: 'NA',  photo: null,             credit: '' },
  { id: 'attal',      prenom: 'Gabriel',   nom: 'Attal',       tri: 'Attal',      parti: 'Renaissance',                ini: 'GA',  photo: 'attal.jpg',      credit: '' },
  { id: 'glucksmann', prenom: 'Raphaël',   nom: 'Glucksmann',  tri: 'Glucksmann', parti: 'Place publique',             ini: 'RG',  photo: 'glucksmann.jpg', credit: '' },
  { id: 'rn',         prenom: 'Marine',    nom: 'Le Pen',      tri: 'Le Pen',     parti: 'Rassemblement national',     ini: 'MLP', photo: 'le-pen.jpg',     credit: '' },
  { id: 'lisnard',    prenom: 'David',     nom: 'Lisnard',     tri: 'Lisnard',    parti: 'Nouvelle Énergie',           ini: 'DL',  photo: null,             credit: '' },
  { id: 'lfi',        prenom: 'Jean-Luc',  nom: 'Mélenchon',   tri: 'Melenchon',  parti: 'La France insoumise',        ini: 'JLM', photo: 'melenchon.jpg',  credit: '' },
  { id: 'philippe',   prenom: 'Édouard',   nom: 'Philippe',    tri: 'Philippe',   parti: 'Horizons',                   ini: 'ÉP',  photo: 'philippe.jpg',   credit: '' },
  { id: 'retailleau', prenom: 'Bruno',     nom: 'Retailleau',  tri: 'Retailleau', parti: 'Les Républicains',           ini: 'BR',  photo: 'retailleau.jpg', credit: '' },
  { id: 'roussel',    prenom: 'Fabien',    nom: 'Roussel',     tri: 'Roussel',    parti: 'Parti communiste français',  ini: 'FR',  photo: 'roussel.jpg',    credit: '' },
  { id: 'villepin',   prenom: 'Dominique', nom: 'de Villepin', tri: 'Villepin',   parti: 'La France humaniste',        ini: 'DV',  photo: 'villepin.jpg',   credit: '' },
  { id: 'zemmour',    prenom: 'Éric',      nom: 'Zemmour',     tri: 'Zemmour',    parti: 'Reconquête',                 ini: 'ÉZ',  photo: 'zemmour.jpg',    credit: '' }
];
const PAR_ID = Object.fromEntries(CANDIDATS.map(c => [c.id, c]));

let compteur = 0;
const echap = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* Drapeau : trois bandes qui se déploient depuis la hampe (à gauche), puis des plis d'ombre et de lumière
   qui défilent pour donner l'ondulation. Tout est en transform/opacity : fluide, même à onze cartes. */
function drapeau(u) {
  return `<svg class="cp-drapeau" viewBox="0 0 200 240" preserveAspectRatio="none" aria-hidden="true" focusable="false">` +
    `<defs><linearGradient id="cpo${u}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0" spreadMethod="repeat">` +
      `<stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".3" stop-color="#fff" stop-opacity=".2"/>` +
      `<stop offset=".55" stop-color="#000" stop-opacity=".05"/><stop offset=".8" stop-color="#000" stop-opacity=".22"/>` +
      `<stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs>` +
    `<rect class="cp-fond" width="200" height="240"/>` +
    `<g class="cp-tissu">` +
      `<rect class="cp-b cp-b1" x="-2" y="-6" width="70" height="252"/>` +
      `<rect class="cp-b cp-b2" x="66" y="-6" width="70" height="252"/>` +
      `<rect class="cp-b cp-b3" x="134" y="-6" width="70" height="252"/>` +
      `<g class="cp-plis"><rect x="0" y="-6" width="400" height="252" fill="url(#cpo${u})"/></g>` +
    `</g></svg>`;
}

function cartePhoto(id, opts) {
  const c = PAR_ID[id]; if (!c) return '';
  const u = ++compteur, o = opts || {};
  const dossier = o.dossier || REGLAGES.dossier;
  const nom = `${c.prenom} ${c.nom}`;
  const titre = c.credit ? ` title="Photo : ${echap(c.credit)}"` : '';
  const image = c.photo
    ? `<img src="${echap(dossier + c.photo)}" alt="" loading="lazy" decoding="async" draggable="false"${titre}>`
    : `<span class="cp-mono" aria-hidden="true">${echap(c.ini)}</span>`;
  const forme = c.photo && c.detoure ? 'cp cp--detoure' : 'cp';
  return `<span class="${forme}" data-candidat="${c.id}" role="img" aria-label="${echap(nom)}">${drapeau(u)}` +
    `<span class="cp-fenetre">${image}</span></span>`;
}

/* Crédits à afficher sur la page Méthode (obligatoires pour les photos sous licence CC BY / CC BY-SA). */
function creditsPhotos() {
  return CANDIDATS.filter(c => c.photo).map(c => ({ nom: `${c.prenom} ${c.nom}`, credit: c.credit || 'crédit à compléter' }));
}

window.FR = window.FR || {};
window.FR.cartePhoto = cartePhoto;
window.FR.creditsPhotos = creditsPhotos;
window.FR.cartes = Object.assign(REGLAGES, { CANDIDATS, PAR_ID });
})();
