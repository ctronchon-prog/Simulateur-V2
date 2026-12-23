/* Les deux réglages du visiteur (page « Comparer »), gardés pour tout le site s'il coche la case.
   Gardés dans la session de l'onglet, comme le candidat choisi : ils s'oublient quand on le ferme.

   REGLAGES.garde            la case est cochée
   REGLAGES.actif            des réglages gardés, et différents du milieu : les pages recalculent leurs résultats
   REGLAGES.l, REGLAGES.e    lecture (0 l'offre, 1 la demande) ; efficacité des mesures (−1 à +1)
   REGLAGES.garder(l, e), REGLAGES.oublier(), REGLAGES.quandChange(f)
   REGLAGES.version          numéro de version à ajouter à l'adresse d'un script chargé en cours de route */
(function () {
'use strict';
const VERSION = new URL(document.currentScript.src).search; // ?v=… : le numéro de version de la page (outils/version.js)
const CLE = 'crash-test-reglages', page = document.body.dataset.page || 'accueil';
const lire = () => { try { const o = JSON.parse(sessionStorage.getItem(CLE)); return o && o.l >= 0 && o.l <= 1 && o.e >= -1 && o.e <= 1 ? { l: +o.l, e: +o.e } : null; } catch (x) { return null; } };
let cur = lire();
const ecouteurs = [];
const motL = l => l < 0.08 ? "à l'offre" : l < 0.42 ? "plutôt à l'offre" : l <= 0.58 ? "autant à l'offre qu'à la demande" : l <= 0.92 ? 'plutôt à la demande' : 'à la demande';
const motE = e => e < -0.9 ? 'beaucoup moins bien que prévu' : e < -0.04 ? 'moins bien que prévu' : e <= 0.04 ? 'comme annoncé' : e <= 0.9 ? 'un peu mieux que prévu' : 'mieux que prévu';
const change = () => ecouteurs.forEach(f => f());
window.REGLAGES = {
  get garde() { return !!cur; },
  get actif() { return !!cur && (cur.l !== 0.5 || cur.e !== 0); },
  get l() { return cur ? cur.l : 0.5; },
  get e() { return cur ? cur.e : 0; },
  garder(l, e) { cur = { l: Math.round(l * 100) / 100, e: Math.round(e * 100) / 100 }; try { sessionStorage.setItem(CLE, JSON.stringify(cur)); } catch (x) { /* navigation privée : tant pis */ } change(); },
  oublier() { cur = null; try { sessionStorage.removeItem(CLE); } catch (x) { /* idem */ } change(); },
  quandChange: f => ecouteurs.push(f),
  motL, motE,
  version: VERSION
};
// L'accueil et « Pour vous » n'ont pas besoin du moteur, sauf pour recalculer avec des réglages gardés
if (REGLAGES.actif && (page === 'accueil' || page === 'pour-vous')) ['moteur', 'programmes', 'calcul'].forEach(f => document.write('<script src="commun/' + f + '.js' + VERSION + '"><\/script>'));
// Retour en arrière sur une page gardée en mémoire par le navigateur : la recharger si les réglages ont changé entre-temps
window.addEventListener('pageshow', ev => { if (ev.persisted && JSON.stringify(lire()) !== JSON.stringify(cur)) location.reload(); });
})();
