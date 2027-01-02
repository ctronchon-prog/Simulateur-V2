/* Le calcul personnel de « Pour vous » : la loi de janvier 2027, puis les règles des huit candidats. Sans navigateur. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), vm = require('node:vm');
const C = path.join(__dirname, '..', 'commun'), bac = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(C, 'foyer-moyennes.js'), 'utf8'), bac); globalThis.FOYER_MOY = bac.window.FOYER_MOY;
const F = require(path.join(C, 'foyer.js')), M = require(path.join(C, 'foyer-mesures.js')), IDS = ['arthaud', 'glucksmann', 'rn', 'lisnard', 'lfi', 'philippe', 'roussel', 'villepin'];
const impot = x => Math.round(-F.foyer(Object.assign({ loge: 'proprio' }, x)).base.ir), mois = (x, k) => Math.round(F.foyer(x).base[k] / 12), ligne = (id, x, l) => { const t = M.ticket(id, F.foyer(x)).lignes.find(y => y.id === l); return t ? t.an / 12 : 0; };
const proche = (a, b, e, nom) => assert.ok(Math.abs(a - b) <= e, `${nom} : ${a} au lieu de ${b}`);

test('impôt sur le revenu : sept foyers calculés à la main avec le barème de 2027', () => {
  assert.equal(impot({ net: 2000 }), 766); assert.equal(impot({ net: 2500 }), 1660); assert.equal(impot({ net: 3000 }), 3022);
  assert.equal(impot({ net: 2500, couple: true, net2: 2000, enfants: [8, 5] }), 849); assert.equal(impot({ net: 3000, couple: true, net2: 3000, enfants: [8, 5] }), 3472); assert.equal(impot({ net: 5000, couple: true, net2: 4000, enfants: [8, 5] }), 12417);
  assert.equal(impot({ sit: 'retraite', age: 70, net: 2000 * (1 - 0.074) }), 474);
});

test('aides : logement des étudiants, RSA, prime d\'activité, minimum vieillesse', () => {
  const etu = { sit: 'etudiant', age: 20, net: 0 };
  proche(mois({ ...etu, loyer: 750, zone: 1 }, 'apl'), 243, 2, 'étudiant à Paris'); proche(mois({ ...etu, loyer: 450, zone: 2, bourse: '4' }, 'apl'), 256, 2, 'étudiant boursier'); proche(mois({ ...etu, loyer: 400, zone: 3 }, 'apl'), 186, 2, 'étudiant, petite ville');
  proche(mois({ sit: 'sans', age: 30, loyer: 450 }, 'min'), 651.69 - 78.2, 1, 'RSA, forfait logement déduit');
  proche(mois({ sit: 'sans', couple: true, sit2: 'sans', age: 35, enfants: [8, 4], loyer: 600 }, 'total'), 1709, 5, 'couple sans emploi, deux enfants');
  assert.ok(mois({ net: F.SMIC, age: 30, loyer: 550 }, 'pa') > 200); assert.equal(mois({ net: 3000, age: 30 }, 'pa'), 0);
  proche(mois({ sit: 'retraite', age: 70, net: 800, loge: 'proprio' }, 'total'), 1062, 3, 'minimum vieillesse');
  assert.equal(mois({ sit: 'sans', net: 0, age: 22, loyer: 400 }, 'min'), 0, 'pas de RSA avant 25 ans sans enfant');
});

test('âge de départ : la loi, puis chaque programme, pour un premier emploi à 21 ans', () => {
  const v = F.foyer({ age: 40, debut: 21 }), a = id => M.depart(v, M.AGES[id]);
  assert.equal(a('loi'), 64); assert.deepEqual(['arthaud', 'glucksmann', 'rn', 'lisnard', 'lfi', 'philippe', 'roussel'].map(a), [60, 64, 62, 65, 61, 66, 61]);
  assert.equal(M.ticket('villepin', v).retraite.apres, null); assert.equal(M.ticket('lfi', F.foyer({ sit: 'retraite', age: 70, net: 1500 })).retraite, null);
});

test('règles simples des candidats : le montant annoncé arrive bien dans le budget', () => {
  const smic = { net: F.SMIC, age: 30, loge: 'proprio', moteur: 'aucun' }, sal = (id, x, l) => { const t = M.ticket(id, F.foyer(x)).lignes.find(y => y.id === l), d = t && t.detail.find(y => y.k === 'sal'); return d ? Math.round(d.an / 12) : 0; };
  assert.equal(sal('lfi', smic, 'smic'), Math.round(1700 - F.SMIC)); assert.equal(sal('glucksmann', smic, 'smic'), 100); assert.equal(sal('arthaud', smic, 'salaire'), Math.round(2200 - F.SMIC)); assert.equal(sal('roussel', { ...smic, net: 2500 }, 'hausse'), 300);
  assert.equal(sal('lfi', { ...smic, net: 1000, quotite: 0.5 }, 'smic'), 0, 'un mi-temps à 1 000 € dépasse déjà le nouveau SMIC horaire');
  proche(M.ticket('lfi', F.foyer({ sit: 'aah', age: 40, loge: 'proprio' })).lignes.find(l => l.id === 'aah').detail.find(d => d.k === 'alloc').an / 12, 1700 - 1041.59, 1, 'allocation handicap');
  proche(ligne('rn', { net: 2600, age: 26 }, 'jeunes'), impot({ net: 2600, age: 26 }) / 12, 1, 'plus d\'impôt avant 30 ans'); assert.equal(ligne('rn', { net: 2600, age: 31 }, 'jeunes'), 0);
  assert.ok(M.ticket('lfi', F.foyer({ sit: 'sans', age: 22, rattache: false, loyer: 420 })).lignes.some(l => l.id === 'garantie')); assert.ok(!M.ticket('lfi', F.foyer({ sit: 'sans', age: 22, rattache: true, loyer: 420 })).lignes.some(l => l.id === 'garantie'));
});

// Des foyers de toutes sortes, tirés au hasard mais toujours les mêmes
const FOYERS = (() => { let g = 20270102; const h = () => (g = (g * 1103515245 + 12345) % 2147483648) / 2147483648, un = l => l[Math.floor(h() * l.length)], S = ['prive', 'public', 'indep', 'chomage', 'etudiant', 'retraite', 'sans', 'aah'];
  return Array.from({ length: 300 }, () => { const sit = un(S), couple = h() < 0.5, age = sit === 'retraite' ? 60 + Math.floor(h() * 35) : sit === 'etudiant' ? 18 + Math.floor(h() * 9) : 18 + Math.floor(h() * 47);
    return { sit, age, couple, net: Math.round(Math.pow(h(), 2) * 9000), sit2: un(S), net2: Math.round(Math.pow(h(), 2) * 6000), enfants: Array.from({ length: Math.floor(h() * 4) }, () => Math.floor(h() * 21)), loge: un(['locataire', 'proprio', 'gratuit']), loyer: 300 + Math.round(h() * 1200), zone: un([1, 2, 3]), quotite: un([1, 0.8, 0.5]), debut: 16 + Math.floor(h() * 10),
      bourse: sit === 'etudiant' ? un(['', '0', '3', '7']) : '', rattache: h() < 0.5, prof: h() < 0.2, veuf: !couple && h() < 0.3, trois: un(['', 'mere', 'pere']), hsup: un([0, 0, 8]), transport: un([0, 40, 90]), moteur: un(['essence', 'gazole', 'elec', 'aucun']), revcap: un([0, 0, 2000, 40000]), loyers: un([0, 0, 9000]), domicile: un([0, 0, 4000]), garde: un([0, 3000]), dons: un([0, 200]),
      logement: un([0, 250000, 1600000]), immo: un([0, 0, 900000]), epargne: un([0, 20000, 2000000]), nation: un(['', '', 'cinq', 'nouveau']) }; }); })();

test('300 foyers : la somme des lignes est le total, tous les montants existent, chaque montant est expliqué', () => {
  FOYERS.forEach((x, i) => { const v = F.foyer(x); assert.ok(Object.values(v.base).every(Number.isFinite), 'foyer ' + i);
    IDS.forEach(id => { const t = M.ticket(id, v), s = t.lignes.reduce((a, l) => a + l.an, 0); assert.ok(Number.isFinite(t.total), id + ' ' + i); assert.ok(Math.abs(s - t.total) < 6 * (M.P[id].lignes.length + 1), `${id}, foyer ${i} : ${s} et ${t.total}`);
      t.lignes.forEach(l => { assert.ok(l.n && l.x && Number.isFinite(l.an), id + ' ' + l.id); assert.doesNotMatch(l.x, /NaN|undefined|null|function/, id + ' ' + l.id); assert.ok(Math.abs(l.detail.reduce((a, d) => a + d.an, 0) - l.an) < 60, id + ' ' + l.id + ' : le détail donne le montant'); });
      t.non.forEach(l => assert.ok(l.x && !/NaN|undefined/.test(l.x), id + ' ' + l.id + ' : une raison est donnée')); if (t.retraite && t.retraite.apres !== null) assert.ok(t.retraite.apres >= 55 && t.retraite.apres <= 100, id + ' ' + i); }); });
});

test('chaque mesure a un nom, une nature, une source et une explication ; une hypothèse est toujours dite', () => {
  IDS.forEach(id => { const P = M.P[id]; assert.ok(P.lignes.length >= 5, id); assert.equal(new Set(P.lignes.map(l => l.id)).size, P.lignes.length, id);
    P.lignes.forEach(l => { const nom = id + ' ' + l.id; assert.ok(l.n && ['c', 'h', 'n'].includes(l.s), nom); assert.ok((l.u || []).length && l.u.every(k => M.S[id][k]), nom + ' : source'); if (l.s === 'h' && !l.flou && !l.moy && typeof l.x === 'string') assert.match(l.x, /ypothèse|site|modèle|2022|compt|moyenn/i, nom + ' : l\'hypothèse est expliquée'); });
    Object.values(M.S[id]).forEach(u => assert.match(u[1], /^(https:\/\/[^\s"<>]+)?$/, id)); P.droits.forEach(d => assert.ok(d.n && d.x && ['temps', 'une', 'pret', 'epargne', 'emploi', 'droit'].includes(d.k), id + ' ' + d.n)); });
});
