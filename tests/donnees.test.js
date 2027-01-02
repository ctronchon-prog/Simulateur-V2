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

test('les six fichiers générés correspondent au modèle et aux programmes (sinon : node outils/mettre-a-jour.js)', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'crash-test-'));
  try {
    ['commun', 'outils'].forEach(x => fs.cpSync(path.join(RACINE, x), path.join(d, x), { recursive: true }));
    const G = { 'precalculer.js': 'resultats.js', 'precalculer-curseurs.js': 'curseurs.js', 'calibrer-multiplicateur.js': 'multiplicateur.js', 'precalculer-ecoles.js': 'ecoles.js', 'precalculer-foyer.js': 'foyer-moyennes.js', 'precalculer-euro.js': 'euro.js' };
    Object.values(G).forEach(f => fs.rmSync(path.join(d, 'commun', f)));
    await Promise.all(Object.keys(G).map(o => new Promise((ok, non) => execFile(process.execPath, [path.join(d, 'outils', o)], e => e ? non(e) : ok()))));
    const sansDate = s => s.replace(/"genere":"[^"]*"/, '').replace(/ le \d{4}-\d\d-\d\d /, ' ');
    Object.values(G).forEach(f => assert.ok(sansDate(fs.readFileSync(path.join(d, 'commun', f), 'utf8')) === sansDate(lire(f)), f + ' est périmé'));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('les mêmes candidats partout', () => {
  assert.equal(IDS.length, 10);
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

test('mesures durables et exceptionnelles : même règle pour tous les candidats', () => {
  const doute = /exceptionnel|sur le (mandat|quinquennat)|un million|seule année|places en dix ans, construction|par an jusqu'en 20/i;
  PROGS.forEach(p => p.measures.forEach((m, i) => {
    const ou = p.id + ', mesure ' + (i + 1) + ' (' + m.nom + ')';
    if (m.end) assert.equal(m.exception, true, ou + ' : une date de fin est réservée aux mesures exceptionnelles');
    if (doute.test(m.nom || '')) assert.equal(typeof m.exception, 'boolean', ou + ' : écrire exception: true ou false');
  }));
  // le moteur : après 2032, une mesure exceptionnelle ne pèse plus dans les dépenses, une mesure durable si ; une date annoncée l'emporte
  const P = E.defaultParams(), B = E.baseline(P), ipub = o => E.buildImpulses(P, B, { measures: [Object.assign({ lever: 'ipub', value: 10, start: 2028, ramp: 1 }, o)] }, [], null, 'central').Ig;
  const an = a => K.YEARS.indexOf(a), durable = ipub({}), plan = ipub({ exception: true }), date = ipub({ exception: true, end: 2035 });
  assert.equal(plan[an(2032)], durable[an(2032)]); assert.equal(plan[an(2033)], 0); assert.ok(durable[an(2037)] > 0);
  assert.ok(date[an(2035)] > 0); assert.equal(date[an(2036)], 0);
});

test('le curseur « mesures » ne touche que les comptes publics', () => {
  // mêmes impulsions sur l'économie (revenus, prix, travail, investissement, marchés) dans les trois scénarios ; seules les recettes et les dépenses publiques changent
  const P = E.defaultParams(), B = E.baseline(P), COMPTES = ['rev', 'recI', 'depN', 'sub', 'br', 'spend'];
  PROGS.forEach(p => { const imp = s => E.buildImpulses(P, B, { measures: p.measures }, [], null, s), C0 = imp('central');
    const compter = Object.keys(C0).filter(k => k !== 'bar' && Array.isArray(C0[k]) || ArrayBuffer.isView(C0[k]));
    ['pess', 'opt'].forEach(s => { const X = imp(s);
      const ecart = compter.filter(k => { const a = C0[k].flatMap ? C0[k].flatMap(v => typeof v === 'number' ? [v] : Array.from(v)) : Array.from(C0[k]), b = X[k].flatMap ? X[k].flatMap(v => typeof v === 'number' ? [v] : Array.from(v)) : Array.from(X[k]); return a.some((v, i) => Math.abs(v - b[i]) > 1e-9); });
      assert.deepEqual(ecart.filter(k => !COMPTES.includes(k)), [], p.id + ' ' + s); }); });
});

test('aucune valeur absente ou infinie dans les résultats', () => {
  const vide = []; const voir = (o, ch) => { if (o === null) vide.push(ch); else if (typeof o === 'object') Object.keys(o).forEach(k => voir(o[k], ch + '.' + k)); };
  voir(RES, 'RESULTATS'); voir(CUR, 'CURSEURS'); assert.deepEqual(vide, []); // JSON écrit null à la place de NaN et de l'infini
});

test('le numéro de version des fichiers communs est à jour dans les sept pages (sinon : node outils/version.js)', () => {
  assert.deepEqual(require('../outils/version.js').perimees(), []);
});

test('même chiffre partout : les résultats rangés s\'affichent comme les résultats exacts du modèle', () => {
  const ecarts = [], aff = { dE: x => Math.round(Math.abs(x) / 10), debt: x => Math.abs(x).toFixed(0) }, un = x => Math.abs(x).toFixed(1);
  const voir = (ou, k, rangé, exact) => { const f = aff[k] || un; if (f(rangé) !== f(exact)) ecarts.push(ou + ' ' + k + ' : ' + rangé + ' pour ' + exact); };
  const L = CUR.lectures.length, A = CUR.annees.length, GRP = { bas10: 1, bas50: 1, haut10: 1 };
  PROGS.forEach(p => {
    const c = RES.programmes.find(x => x.id === p.id), R = K.simuler(p.measures, 0.5, 0), bornes = {};
    RES.annees.forEach((a, t) => { const v = K.vals(R, t); ['y', 'u', 'def', 'debt', 'infl', 'dE', 'wsh'].forEach(k => voir(p.id + ' ' + a, k, c.central[k][t], v[k])); Object.keys(GRP).forEach(k => voir(p.id + ' ' + a, k, c.central.grp[k][t], v[k])); });
    CUR.marges.forEach(m => CUR.efficacites.forEach((e, j) => CUR.lectures.forEach((l, i) => { const S = K.simuler(p.measures, l, e, m);
      CUR.annees.forEach((a, n) => { const v = K.vals(S, RES.annees.indexOf(a)); Object.keys(CUR.p[p.id]).forEach(k => { if (m === 0.3) voir('curseurs ' + p.id + ' ' + a, k, CUR.p[p.id][k][(j * L + i) * A + n], v[k]);
        const b = bornes[k + n] = bornes[k + n] || [Infinity, -Infinity]; b[0] = Math.min(b[0], v[k]); b[1] = Math.max(b[1], v[k]); }); }); })));
    CUR.annees.forEach((a, n) => Object.keys(CUR.b[p.id]).forEach(k => [0, 1].forEach(m => { voir('fourchette curseurs ' + p.id + ' ' + a, k, CUR.b[p.id][k][n][m], bornes[k + n][m]);
      if (c.bande[k]) voir('fourchette ' + p.id + ' ' + a, k, c.bande[k][RES.annees.indexOf(a)][m], bornes[k + n][m]); })));
  });
  assert.deepEqual(ecarts, []);
});

test('les multiplicateurs annoncés dans « Comment on l\'a construit » sont ceux que le modèle mesure', () => {
  const M = charger('multiplicateur.js', 'MULTIPLICATEUR'), m = l => M.mesurer(E, Object.assign(E.defaultParams(), { demLed: l })).depense.toFixed(2).replace('.', ',');
  assert.ok(fs.readFileSync(path.join(C, 'page-expliquer.js'), 'utf8').includes(`(${m(0)} en lecture offre, ${m(1)} en lecture demande)`), m(0) + ' et ' + m(1));
});

test('chaque page annonce d\'avance exactement les scripts qu\'elle charge (sinon elle s\'ouvre bien plus lentement)', () => {
  require('../outils/version.js').PAGES.forEach(p => { const s = fs.readFileSync(path.join(RACINE, p), 'utf8'), l = re => [...s.matchAll(re)].map(m => m[1]);
    assert.deepEqual(l(/<link rel="preload" as="script" href="([^"]+)">/g), l(/<script src="([^"]+)"><\/script>/g), p); });
});

test('les chiffres du film « La machine » sont ceux du modèle (sinon : les refaire dans commun/film-machine.js)', () => {
  const film = lire('film-machine.js').replace(/\u00a0/g, ' '), c = K.contexte(0.5, 0), T = a => K.YEARS.indexOf(a), lance = value => { const m = { lever: 'gpoint', value, start: 2028, ramp: 1 }; return { r: K.simuler([m], 0.5, 0), I: E.buildImpulses(c.Q, c.B, { measures: [m] }, [], null, 'central') }; };
  const somme = (o, t) => Object.values(o || {}).reduce((a, v) => a + (v && v.length ? v[t] || 0 : typeof v === 'object' ? somme(v, t) : 0), 0);
  // recettes : 28 € d'impôts en plus, moins 2 € de dépenses publiques qui suivent les prix
  const un = lance(1), t = T(2030), d = k => un.r[k][t] - c.ref[k][t], n = 100 / Math.abs(somme(un.I.spend, t)), direct = somme(un.I.rev, t) * n;
  const lu = { direct: Math.round(direct), net: Math.round(100 - direct), recettes: Math.round((d('recMd') - d('depMd') + d('int')) * n + 100 - direct), emprunt: Math.round((d('depMd') - d('int') - d('recMd')) * n), pib: Math.round(d('y') / 100 * c.B.Yr[t] * n) };
  assert.deepEqual(lu, { direct: 38, net: 62, recettes: 26, emprunt: 36, pib: 35 });
  assert.match(film, /38 € repartent[^]*Il reste 62 €[^]*26 € de plus[^]*encore 36 €[^]*mais 36\./);
  const dix = lance(10).r, u = T(2032), e = k => dix[k][u] - c.ref[k][u]; assert.equal(Math.round(e('dE')), 74); assert.equal(Math.round(e('debt')), 1); assert.match(film, /74\*u/);
});
