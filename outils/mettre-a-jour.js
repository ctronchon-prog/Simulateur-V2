/* À lancer après chaque changement du modèle (commun/moteur.js) ou d'un programme (commun/programmes.js) :
     node outils/mettre-a-jour.js
   Refait les six fichiers générés et le numéro de version, puis contrôle les données. S'il finit par « Tout est à jour », reste à lancer tous les tests :
     node --test tests/*.test.js */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const lancer = (...args) => { const r = spawnSync(process.execPath, args, { cwd: RACINE, stdio: 'inherit' }); if (r.status !== 0) { console.error('\nArrêt : ' + args.join(' ') + ' a échoué. Ne pas mettre en ligne.'); process.exit(1); } };
['calibrer-multiplicateur.js', 'precalculer.js', 'precalculer-curseurs.js', 'precalculer-ecoles.js', 'precalculer-foyer.js', 'precalculer-euro.js'].forEach(f => lancer('outils/' + f));
lancer('outils/version.js');
lancer('--test', 'tests/donnees.test.js');
console.log('\nTout est à jour. Avant la mise en ligne : node --test tests/*.test.js');
