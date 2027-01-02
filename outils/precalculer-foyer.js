/* Moyennes du modèle utiles au calcul personnel de « Pour vous » (commun/foyer-moyennes.js) :
   l'effet moyen sur les prix des mesures qui n'ont pas de règle par personne, et l'état de l'économie en 2032 pour chaque programme.
   Rien n'est recalculé autrement que dans le modèle du site. À relancer quand le modèle ou un programme change : node outils/precalculer-foyer.js */
'use strict';
const path = require('path'), fs = require('fs'), C = path.join(__dirname, '..', 'commun');
const E = require(path.join(C, 'moteur.js')), K = require(path.join(C, 'calcul.js')), { economie } = require(path.join(C, 'foyer-mesures.js'));
const c = K.contexte(0.5, 0), T = K.YEARS.indexOf(2032), programmes = K.programmes(), r2 = x => Math.round(x * 100) / 100;
// Hausse (ou baisse) du niveau des prix en 2032 due à une seule mesure, en %
const prix = (id, motif) => { const m = programmes.find(p => p.id === id).measures.find(x => motif.test(x.nom || '')); if (!m) throw new Error('mesure introuvable : ' + id + ' ' + motif); const I = E.buildImpulses(c.Q, c.B, { measures: [m] }, [], null, 'central'); return (I.pInd[T] || 0) + (I.pE[T] || 0); };
const out = {
  prixLfi: r2(prix('lfi', /^Carburant bloqué/) / 2), // moitié de la mesure : le carburant est calculé à part, avec la consommation du foyer
  prixGlucksmann: r2(prix('glucksmann', /^Niches fiscales polluantes/)),
  prixVillepin: r2(prix('villepin', /^Niches de TVA/)),
  economie: {}
};
programmes.forEach(p => { const e = economie(K.simuler(p.measures, 0.5, 0), c.ref, T);
  out.economie[p.id] = { prix: r2(e.prix), salaires: r2(e.salaires), u: r2(e.u), emplois: Math.round(e.emplois), y: r2(e.y) }; });
out.economie.ref = { u: r2(c.ref.u[T]) };
fs.writeFileSync(path.join(C, 'foyer-moyennes.js'), '/* Fichier généré par outils/precalculer-foyer.js : ne pas modifier à la main. */\nwindow.FOYER_MOY = ' + JSON.stringify(out) + ';\n');
console.log('foyer-moyennes.js :', JSON.stringify(out));
