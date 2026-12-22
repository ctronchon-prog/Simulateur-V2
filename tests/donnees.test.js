/* Les données du site : résultats fidèles au modèle, listes de candidats concordantes. Sans navigateur. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process');
const RACINE = path.join(__dirname, '..'), C = path.join(RACINE, 'commun');
const lire = f => fs.readFileSync(path.join(C, f), 'utf8');
const E = require(path.join(C, 'moteur.js')), K = require(path.join(C, 'calcul.js'));
const charger = (f, nom) => { const w = {}; new Function('window', lire(f))(w); return w[nom]; };
const RES = charger('resultats.js', 'RESULTATS'), CUR = charger('curseurs.js', 'CURSEURS');
const PROGS = K.programmes(), IDS = PROGS.map(p => p.id).sort();

test('les trois fichiers générés correspondent au modèle et aux programmes (sinon : node outils/mettre-a-jour.js)', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'crash-test-'));
  try {
    ['commun', 'outils'].forEach(x => fs.cpSync(path.join(RACINE, x), path.join(d, x), { recursive: true }));
    const G = { 'precalculer.js': 'resultats.js', 'precalculer-curseurs.js': 'curseurs.js', 'calibrer-multiplicateur.js': 'multiplicateur.js' };
    Object.values(G).forEach(f => fs.rmSync(path.join(d, 'commun', f)));
    await Promise.all(Object.keys(G).map(o => new Promise((ok, non) => execFile(process.execPath, [path.join(d, 'outils', o)], e => e ? non(e) : ok()))));
    const sansDate = s => s.replace(/"genere":"[^"]*"/, '').replace(/ le \d{4}-\d\d-\d\d /, ' ');
    Object.values(G).forEach(f => assert.ok(sansDate(fs.readFileSync(path.join(d, 'commun', f), 'utf8')) === sansDate(lire(f)), f + ' est périmé'));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('les mêmes candidats partout', () => {
  assert.equal(IDS.length, 8);
  assert.deepEqual(RES.programmes.map(p => p.id).sort(), IDS, 'resultats.js');
  assert.deepEqual(Object.keys(CUR.p).sort(), IDS, 'curseurs.js');
  const france = lire('france.js').match(/const CANDIDATS = \[([\s\S]*?)\n\];/)[1];
  assert.deepEqual([...france.matchAll(/id: '([^']+)'/g)].map(m => m[1]).sort(), IDS, 'CANDIDATS (france.js)');
  const cles = (f, nom) => { const o = lire(f).match(new RegExp('const ' + nom + ' = \\{([^}]*)\\}'))[1]; return [...o.matchAll(/(\w+): '/g)].map(m => m[1]).sort(); };
  assert.deepEqual(cles('frise.js', 'SLUG'), IDS, 'SLUG (frise.js)');
  assert.deepEqual(cles('courbes-vivantes.js', 'COULEURS'), IDS, 'COULEURS (courbes-vivantes.js)');
});

test('chaque mesure a un levier connu et des nombres valables', () => {
  PROGS.forEach(p => p.measures.forEach((m, i) => {
    const ou = p.id + ', mesure ' + (i + 1);
    if (m.lever) { assert.ok(E.LEV[m.lever], ou + ' : levier inconnu ' + m.lever); assert.ok(Number.isFinite(m.value), ou + ' : montant'); }
    assert.ok(m.start >= 2026 && m.start <= 2037, ou + ' : année de départ');
  }));
});

test('aucune valeur absente ou infinie dans les résultats', () => {
  const vide = []; const voir = (o, ch) => { if (o === null) vide.push(ch); else if (typeof o === 'object') Object.keys(o).forEach(k => voir(o[k], ch + '.' + k)); };
  voir(RES, 'RESULTATS'); voir(CUR, 'CURSEURS'); assert.deepEqual(vide, []); // JSON écrit null à la place de NaN et de l'infini
});

test('le numéro de version des fichiers communs est à jour dans les quatre pages (sinon : node outils/version.js)', () => {
  assert.deepEqual(require('../outils/version.js').perimees(), []);
});
