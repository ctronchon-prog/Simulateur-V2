/* Cherche les défauts d'accessibilité de niveau AA avec l'outil axe, sur ordinateur et sur téléphone.
   axe n'est pas gardé dans le dépôt. Le télécharger ailleurs (npm pack axe-core), puis :
   node outils/controler-accessibilite.js chemin/vers/axe.min.js */
'use strict';
const { ORDINATEUR, TELEPHONE, ouvrirSite } = require('../tests/navigateur.js');
const AXE = process.argv[2]; if (!AXE) { console.error('Indiquer le chemin de axe.min.js'); process.exit(2); }
const VUES = ['index.html', 'index.html#melenchon', 'pour-vous.html', 'pour-vous.html?c=philippe', 'comparer.html', 'comparer.html?c=philippe', 'expliquer.html', 'expliquer.html#conseil', 'expliquer.html?c=melenchon#conseil', 'expliquer.html#coulisses', 'expliquer.html#euro', 'ecole-hopital.html', 'ecole-hopital.html?c=melenchon', 'labo.html?c=melenchon#crise', 'labo.html#changer', 'labo.html?c=melenchon#changer', 'labo.html?p=vide#creer', 'mentions.html'];

(async () => {
  const site = await ouvrirSite(); let defauts = 0;
  for (const [nom, taille] of [['ordinateur', ORDINATEUR], ['téléphone', TELEPHONE]]) for (const u of VUES) {
    const p = await site.page(u, { taille, sansRegle: true }); await p.addScriptTag({ path: AXE });
    const trouves = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map(v => v.id + ' × ' + v.nodes.length + ' : ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' ; ')));
    trouves.forEach(t => console.log(`${nom}, ${u} : ${t}`)); defauts += trouves.length; await p.fermer();
  }
  console.log(defauts ? defauts + ' défaut(s)' : 'Aucun défaut'); await site.fermer(); process.exitCode = defauts ? 1 : 0;
})();
