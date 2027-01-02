/* Résultats des huit programmes en 2032 selon chacune des six écoles d'économistes (les marxistes en deux courants) (commun/ecoles.js), pour la page « Expliquer ».
   Une école, ici, c'est le modèle du site réglé comme elle le demande (outils/moteur-ecoles.js). Les réglages viennent du conseil
   des économistes du 29 décembre 2026, joué par une IA, et des fiches par auteur du 2 janvier 2027 : ce ne sont pas les avis de vrais économistes.
   À relancer quand le modèle ou un programme change : node outils/precalculer-ecoles.js
   Le calcul s'arrête si la copie du moteur, tous réglages d'école éteints, ne redonne pas exactement les résultats du site. */
'use strict';
const path = require('path'), fs = require('fs'), assert = require('assert/strict');
const C = path.join(__dirname, '..', 'commun');
const E = require(path.join(C, 'moteur.js')), K = require(path.join(C, 'calcul.js'));
const X = require('./moteur-ecoles.js').construire();
const T = K.YEARS.indexOf(2032);

// Réglages, de l'école qui fait le plus confiance au marché à celle qui critique le plus le capitalisme.
const ECOLES = {
  neoclassique: { demLed: 0, elTrav: .25, ricard: .4, kappaS: 1, retour: .1, margePrix: 0 }, // l'offre décide ; l'impôt fait moins travailler ; les ménages épargnent en prévision des impôts ; l'économie revient seule à son niveau normal ; les hausses de salaires passent dans les prix
  ordoliberal: { demLed: .2, refPrime: 1, engage: 1, subvInv: .05, margePrix: .12 }, // toute dette qui monte renchérit l'emprunt ; une promesse sans mécanisme rapporte moins ; les aides font peu investir
  neokeynesien: { demLed: .5, demAbs: .1, demNairu: .1, coinE: .035, coinS: .015, retI: .7, phil: .6, philConv: 0, margePrix: .3 }, // une dépense crée peu de capacités ; les cotisations pèsent sur le chômage ; les impôts agissent peu à peu sur l'investissement ; les salaires suivent mieux le chômage
  regulationniste: { demLed: .7, margePrix: .3, mc: .26, mi: .445, mib: .235, mg: .13 }, // la demande compte longtemps ; davantage d'achats à l'étranger
  postkeynesien: { demLed: 1, ieffFisc: 1, demProf: 0, aProf: .6, margePrix: .3, divProf: .15 }, // la demande décide ; un impôt n'agit sur l'investissement que par les profits
// Les marxistes se divisent : deux courants. Dans les deux, une hausse de salaire se prend surtout sur le profit, pas sur les prix (Marx, Salaire, prix et profit).
  marxiste: { demLed: .5, demAbs: 0, demNairu: 0, verdoorn: 0, margePrix: .8, mxAcc: .35, mxUp: 1, mxPan: 1, mxTrav: 0, divProf: .3 }, // rentabilité (Shaikh, Roberts) : le profit entraîne l'investissement, dans les deux sens ; une relance ne laisse pas de croissance durable ; les capitaux partent (force non sourcée)
  'marxiste-debouches': { demLed: .75, margePrix: .8, mxAcc: .19, mxUp: 0, mxPan: 0, mxTrav: 0, divProf: .5 } // débouchés (Husson, Harribey) : la demande compte longtemps ; les profits en plus vont aux dividendes
};
// Mesures qui ne changent pas ce qui reste d'un euro de plus gagné (choix de l'école néoclassique, sans effet sur les autres)
const SANS_MARGE = { lfi: /^Niches fiscales (et sociales|des ménages supprimées)/, villepin: /^Niches fiscales/, glucksmann: /^CSG des salariés baissée/ };
const programmes = K.programmes().map(p => ({ id: p.id, measures: K.doserMesures(p.measures, 0).map(m => SANS_MARGE[p.id] && SANS_MARGE[p.id].test(m.nom || '') ? Object.assign({}, m, { marge: 0 }) : m) }));

const lancer = (moteur, reglages, mesures) => { const P = Object.assign(moteur.defaultParams(), reglages), B = moteur.baseline(P); return moteur.simulate(P, B, moteur.buildImpulses(P, B, mesures && { measures: mesures }, [], null, 'central'), {}); };

// La copie du moteur, réglages d'école éteints, doit être le moteur du site
const series = R => ['y', 'u', 'dE', 'def', 'debt', 'infl', 'wsh', 'oat', 'margin'].map(k => Array.from(R[k])).concat(R.dec.map(d => Array.from(d)));
[0, .5, 1].forEach(demLed => [null].concat(programmes.map(p => p.measures)).forEach(m => assert.deepEqual(series(lancer(X, { demLed }, m)), series(lancer(E, { demLed }, m)), 'la copie du moteur ne redonne pas les résultats du site')));

const lire = R => { const v = K.vals(R, T); return { y: K.ranger(v.y, 2, [1]), u: K.ranger(v.u, 2, [1]), debt: K.ranger(v.debt, 1, [0]), bas10: K.ranger(v.bas10, 2, [1]) }; };
const out = {};
Object.keys(ECOLES).forEach(e => { out[e] = { ref: lire(lancer(X, ECOLES[e], null)) }; programmes.forEach(p => { out[e][p.id] = lire(lancer(X, ECOLES[e], p.measures)); }); });
const js = '/* Fichier généré par outils/precalculer-ecoles.js : ne pas modifier à la main. */\nwindow.ECOLES = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(C, 'ecoles.js'), js);
console.log('ecoles.js :', (js.length / 1024).toFixed(1), 'Ko,', Object.keys(out).length, 'écoles');
