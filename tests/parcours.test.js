/* Les parcours du visiteur, dans un vrai navigateur, sur ordinateur et sur téléphone. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { CANDIDATS, ORDINATEUR, TELEPHONE, ouvrirSite, calme, texte, enParallele } = require('./navigateur.js');
let site; before(async () => { site = await ouvrirSite(); }); after(async () => { if (site) await site.fermer(); });
const SLUGS = Object.keys(CANDIDATS);

for (const [nom, taille] of [['ordinateur', ORDINATEUR], ['téléphone', TELEPHONE]])
  test('toutes les pages, sans candidat et avec chacun des huit, sur ' + nom, async () => {
    const vues = ['index.html', 'comparer.html', 'pour-vous.html', 'expliquer.html', 'expliquer.html#programme', 'expliquer.html#fiction', 'expliquer.html#coulisses', 'mentions.html'].map(u => [u, null]);
    SLUGS.forEach(c => vues.push(['index.html#' + c, c], ['comparer.html?c=' + c, c], ['pour-vous.html?c=' + c, c], ['expliquer.html?c=' + c, c], ['expliquer.html?c=' + c + '#programme', c]));
    await enParallele(vues, async ([u, c]) => {
      const p = await site.page(u, { taille }), t = await texte(p, 'body');
      assert.deepEqual(p.erreurs, [], u);
      assert.doesNotMatch(t, /NaN|undefined|Infinity|\{site\}/, u);
      if (c) assert.match(t, new RegExp(CANDIDATS[c], 'i'), u);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), u + ' déborde en largeur');
      await p.fermer();
    });
  });

test('accueil : du portrait à la fiche, les cinq capsules, puis retour aux portraits', async () => {
  const p = await site.page('index.html');
  assert.equal(await p.locator('#galerie .portrait').count(), 8);
  await p.click('#galerie .portrait[data-id=lfi]'); await calme(p);
  assert.match(await texte(p, '#f-nom'), /Jean-Luc Mélenchon/); assert.match(p.url(), /#melenchon$/);
  for (const c of ['comptes', 'entreprises', 'emploi', 'apres', 'niveau']) { await p.click(`#ong [data-c=${c}]`); assert.ok((await texte(p, '#capsule')).length > 100, c); }
  await p.goBack(); await calme(p); assert.ok(await p.locator('#hero').isVisible()); assert.deepEqual(p.erreurs, []);
});

test('accueil : les huit portraits visibles d\'un coup, sans faire défiler, avec leur nom entier', async () => {
  for (const taille of [ORDINATEUR, { width: 1920, height: 1080 }, { width: 1024, height: 768 }, { width: 1280, height: 600 }, { width: 1366, height: 650 }, { width: 900, height: 700 }, { width: 960, height: 600 }, { width: 844, height: 390 }, { width: 932, height: 430 }, { width: 1024, height: 500 }, { width: 1280, height: 550 }, { width: 1280, height: 570 }, { width: 768, height: 1024 }, TELEPHONE, { width: 360, height: 640 }]) {
    const p = await site.page('index.html', { taille }), r = await p.evaluate(() => [...document.querySelectorAll('.portrait')].map(x => { const b = x.getBoundingClientRect(), n = x.querySelector('.nom'); return b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth && n.scrollWidth <= n.clientWidth + 1; }));
    assert.deepEqual(r, Array(8).fill(true), taille.width + ' px'); await p.fermer();
  }
});

test('comparer : les curseurs changent les résultats, et le milieu les rétablit', async () => {
  const p = await site.page('comparer.html'), av = await texte(p, '#tableau');
  await p.locator('#cv-l').fill('100'); await p.waitForTimeout(400); await calme(p);
  assert.match(await texte(p, '#rappel'), /réagit à la demande/); assert.notEqual(await texte(p, '#tableau'), av);
  await p.click('#cv-0'); await p.waitForTimeout(400); await calme(p); assert.equal(await texte(p, '#tableau'), av); assert.deepEqual(p.erreurs, []);
});

test('comparer : quand un curseur bouge, les courbes bougent, mais ni la page ni l\'échelle, et aucun nom ne sort du graphique', async () => {
  await enParallele([[ORDINATEUR, null], [ORDINATEUR, 'arthaud'], [TELEPHONE, null], [TELEPHONE, 'arthaud']], async ([taille, c]) => {
    const p = await site.page('comparer.html' + (c ? '?c=' + c : ''), { taille });
    const pose = (l, e) => p.evaluate(([l, e]) => { const f = (q, v) => { const x = document.querySelector(q); x.value = v; x.dispatchEvent(new Event('input')); }; f('#cv-l', l); f('#cv-e', e); }, [l, e]);
    const place = () => p.evaluate(() => { const haut = q => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.height)]; }; return ['#cv-l', '#cv-e', '.cv-zone'].map(haut); });
    const bas = () => p.evaluate(() => { const g = document.querySelector('#g-tr svg'), h = +g.getAttribute('height');
      return { axe: [...g.querySelectorAll('.fr-ax')].map(t => t.textContent + '@' + Math.round(t.getAttribute('y'))), noms: [...g.querySelectorAll('.fr-lab')].map(t => +t.getAttribute('y')), h }; });
    for (const q of ['dette', 'deficit', 'croissance', 'prix']) {
      await p.evaluate(q => document.querySelector(`#questions [data-q=${q}]`).click(), q); let page0, axe0;
      for (const [l, e] of [[50, 0], [0, -100], [100, -100], [0, 100], [100, 100]]) {
        await pose(l, e); await p.waitForTimeout(400); await calme(p); const g = await bas(), ici = `${taille.width} ${c} ${q} ${l}/${e}`;
        page0 = page0 || await place(); axe0 = axe0 || g.axe;
        assert.deepEqual(await place(), page0, 'la page saute : ' + ici); assert.deepEqual(g.axe, axe0, 'l\'échelle change : ' + ici);
        assert.ok(g.noms.length > 0 && Math.max(...g.noms) <= g.h - 20, 'un nom sort du graphique : ' + ici);
      }
    }
    assert.deepEqual(p.erreurs, []); await p.fermer();
  });
});

test('réglages conservés : la fiche donne le même chiffre que « Comparer », puis revient au milieu', async () => {
  const p = await site.page('comparer.html');
  await p.locator('#cv-l').fill('0'); await p.check('#cv-g'); await p.waitForTimeout(400); await calme(p);
  const pib = await texte(p, '#tableau button[data-q=croissance][data-i=lfi]');
  await p.goto(site.base + 'index.html#melenchon'); await calme(p);
  assert.ok((await texte(p, '#f-faits .chiffre')).startsWith(pib), 'PIB : ' + pib);
  assert.ok(await p.locator('.frise-regl').isVisible());
  await p.click('.frise-regl button'); await calme(p); assert.ok(!await p.locator('.frise-regl').isVisible());
  assert.ok(!(await texte(p, '#f-faits .chiffre')).startsWith(pib)); assert.deepEqual(p.erreurs, []);
});

test('pour vous : un foyer type, puis un revenu et une composition choisis', async () => {
  const p = await site.page('pour-vous.html');
  await p.click('#personas [data-i="4"]'); assert.match(await texte(p, '#place-txt'), /950 €/);
  await p.fill('#rev', '9000'); assert.match(await texte(p, '#place-txt'), /9 000 €.*10e dixième/);
  await p.click('.compteur[data-k=enfants] button[aria-label=Plus]'); assert.match(await texte(p, '#place-txt'), /foyer de 2 personnes/);
  assert.equal(await p.locator('#tickets .ticket').count(), 8); assert.deepEqual(p.erreurs, []);
});

test('expliquer : retirer une mesure, revenir au programme, composer le sien, déclencher une crise', async () => {
  const p = await site.page('expliquer.html?c=melenchon#programme'), av = await texte(p, '#res');
  await p.click('#tout-off'); await p.waitForTimeout(200); assert.notEqual(await texte(p, '#res'), av);
  await p.click('#retour'); await p.waitForTimeout(200); assert.equal(await texte(p, '#res'), av);
  await p.click('#bases button'); await p.waitForTimeout(200); await p.fill('#a-val', '2'); await p.click('#a-ok'); await p.waitForTimeout(200);
  assert.equal(await p.locator('#travail .mes').count(), 1);
  await p.goto(site.base + 'expliquer.html#fiction'); await calme(p); const sans = await texte(p, '#res');
  await p.locator('#travail .choc input[type=checkbox]').first().check(); await p.waitForTimeout(300); assert.notEqual(await texte(p, '#res'), sans);
  assert.deepEqual(p.erreurs, []);
});

test('expliquer : un clic juste après la saisie d\'un montant compte bien', async () => {
  const p = await site.page('expliquer.html?c=melenchon#programme'), montant = p.locator('#travail .mes input[type=number]').first(), cases = p.locator('#travail .mes input[type=checkbox]');
  const cliquer = async l => { await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(150); };
  const avant = await montant.inputValue();
  await montant.fill('7'); await cliquer(cases.nth(3));
  assert.equal(await cases.nth(3).isChecked(), false); assert.equal(await p.locator('#travail .modif').count(), 1);
  await montant.fill(avant); await cliquer(p.locator('#tout-off'));
  assert.equal(await p.locator('#travail .mes input[type=checkbox]:checked').count(), 0); assert.equal(await p.locator('#travail .modif').count(), 0);
  assert.deepEqual(p.erreurs, []);
});

test('expliquer : le montant affiché est celui que le modèle calcule', async () => {
  const p = await site.page('expliquer.html?p=vide#programme');
  const max = await p.locator('#a-val').getAttribute('max'), nom = p.locator('#travail .mes .nom').first(), montant = p.locator('#travail .mes input[type=number]').first();
  await p.fill('#a-val', '500'); await p.click('#a-ok');
  assert.equal(await montant.inputValue(), max); assert.match(await nom.innerText(), new RegExp(':\\s\\+' + max + '\\s'));
  await montant.fill('-3'); await montant.blur(); assert.match(await nom.innerText(), /:\s−3\s/); assert.match(await nom.innerText(), /supprimer/);
  // montants d'origine au-delà de la plage du levier : on peut les réduire sans qu'ils sautent à la limite
  for (const [c, origine, essai] of [['arthaud', '80', '70'], ['le-pen', '-19.5', '-19']]) {
    const q = await site.page('expliquer.html?c=' + c + '#programme'), i = q.locator(`#travail .mes input[type=number][value="${origine}"]`);
    await i.fill(essai); await i.blur(); assert.equal(await i.inputValue(), essai, c); assert.deepEqual(q.erreurs, []);
  }
  assert.deepEqual(p.erreurs, []);
});

test('réglages conservés mais modèle non chargé : la page le dit', async () => {
  for (const u of ['index.html#philippe', 'pour-vous.html']) {
    const p = await site.page(u, { reglages: { l: 0, e: -1 }, avant: q => q.route('**/moteur.js*', r => r.abort()) }), t = await texte(p, '.frise-regl');
    assert.match(t, /Calcul impossible/, u); assert.doesNotMatch(t, /Vos réglages :/, u);
    await p.unroute('**/moteur.js*'); await p.click('.frise-regl button'); await p.waitForLoadState(); await calme(p);
    assert.match(await texte(p, '.frise-regl'), /Vos réglages\s: l'économie/, u);
  }
});

test('tous les fichiers de commun/ demandés portent le même numéro de version, même en cours de route', async () => {
  const vus = new Set(), noter = q => q.on('request', r => { const m = r.url().match(/commun\/([^?]+\.(?:js|css))(.*)$/); if (m) vus.add(m[1] + ' ' + m[2]); });
  for (const u of ['index.html#melenchon', 'pour-vous.html', 'comparer.html', 'expliquer.html']) await (await site.page(u, { reglages: { l: 0, e: 1 }, avant: noter })).fermer();
  const versions = new Set([...vus].map(x => x.split(' ')[1]));
  assert.equal(versions.size, 1, [...vus].join('\n')); assert.match([...versions][0], /^\?v=[0-9a-f]{8}$/);
  ['moteur.js', 'programmes.js', 'calcul.js'].forEach(f => assert.ok([...vus].some(x => x.startsWith(f)), f));
});

test('même chiffre partout : « Comparer », la fiche et « Expliquer » affichent les mêmes résultats en 2032', async () => {
  const nombre = s => s.match(/[+−]?\d[\d\s]*(?:,\d+)?/)[0].replace(/\s/g, '');
  await enParallele(SLUGS, async c => {
    const cmp = await site.page('comparer.html?c=' + c), exp = await site.page('expliquer.html?c=' + c + '#programme'), fiche = await site.page('index.html#' + c);
    const T = {}; for (const [k, q] of Object.entries({ 'Richesse': 'croissance', 'Déficit': 'deficit', 'Dette': 'dette', 'Inflation': 'prix', '10 % les plus modestes': 'modestes', '10 % les plus aisés': 'aises' })) T[k] = nombre(await cmp.locator(`#tableau td.choisi button[data-q=${q}]`).innerText());
    const lignes = (await exp.locator('#res table.kpi tbody tr').allInnerTexts()).map(l => l.replace(/[\s]+/g, ' '));
    for (const k of Object.keys(T)) { const l = lignes.find(x => x.startsWith(k)); assert.ok(l, k + ' absent d\'« Expliquer »'); assert.equal(nombre(l.slice(k.length).replace(/^[^+−\d]*/, '')), T[k], c + ', ' + k); }
    const f = (await fiche.locator('#f-faits .chiffre').allInnerTexts()).map(nombre);
    assert.equal(f[1], nombre(lignes.find(x => x.startsWith('Chômage')).slice(7)), c + ', chômage');
    assert.equal(f[0], T['Richesse'], c); assert.equal(f[2], T['Dette'], c); assert.equal(f[3], T['10 % les plus modestes'], c);
    for (const p of [cmp, exp, fiche]) await p.fermer();
  }, 3);
});

test('« Pour vous » : le total de chaque ticket est celui du modèle, du plus modeste au plus aisé', async () => {
  // les résultats sont relus dans le fichier généré, sans passer par le code de la page
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), { RACINE } = require('./navigateur.js'), bac = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(RACINE, 'commun/resultats.js'), 'utf8'), bac);
  const R = bac.window.RESULTATS, p = await site.page('pour-vous.html'), vus = new Set();
  for (const rev of [900, 1500, 2300, 4000, 9000]) {
    await p.fill('#rev', String(rev)); await calme(p);
    for (const t of await p.locator('#tickets .ticket').all()) {
      const id = await t.getAttribute('data-id'), txt = (await t.innerText()).replace(/[\s]+/g, ' '), d = +txt.match(/(\d+)er? dixième/i)[1] - 1; vus.add(d);
      const total = +txt.match(/TOTAL PAR AN ([+−]?[\d ]+)/)[1].replace(/ /g, '').replace('−', '-').replace('+', ''), attendu = rev * 12 * R.programmes.find(x => x.id === id).central.dec[d][R.annees.indexOf(2032)] / 100;
      assert.ok(Math.abs(total - attendu) <= 5.01, `${id}, ${rev} € : ${total} au lieu de ${attendu.toFixed(1)}`);
    }
  }
  assert.ok(vus.size >= 4, 'dixièmes essayés : ' + [...vus]); assert.deepEqual(p.erreurs, []);
});

test('modèle non chargé : « Comparer » et « Expliquer » le disent, et « Réessayer » répare', async () => {
  const coupe = q => q.route('**/moteur.js*', r => r.abort());
  const c = await site.page('comparer.html?c=melenchon', { avant: coupe }); await c.locator('#cv-l').fill('0'); await c.waitForTimeout(500);
  assert.match(await texte(c, '#detail'), /le modèle ne s'est pas chargé/); await c.unroute('**/moteur.js*'); await c.click('#detail button'); await c.waitForTimeout(500); await calme(c);
  assert.match(await texte(c, '#detail'), /Pourquoi .*Mélenchon/);
  const s = await site.page('comparer.html', { avant: coupe }); await s.locator('#cv-l').fill('0'); await s.waitForTimeout(500); assert.match(await texte(s, '#detail'), /pas chargé/, 'sans candidat');
  await s.focus('#detail button'); await s.keyboard.press('Enter'); await s.waitForTimeout(500); assert.equal(await s.evaluate(() => document.activeElement.textContent), 'Réessayer', 'le focus reste sur le bouton si la panne dure');
  for (const f of ['programmes', 'calcul']) for (const u of ['index.html#philippe', 'pour-vous.html']) { const p = await site.page(u, { reglages: { l: 0, e: -1 }, avant: q => q.route(`**/${f}.js*`, r => r.abort()) }); assert.match(await texte(p, '.frise-regl'), /Calcul impossible/, f + ' ' + u); assert.ok(await p.locator(u[0] === 'i' ? '#f-faits .chiffre' : '#tickets .ticket').count() > 3, f + ' ' + u); await p.fermer(); }
  for (const f of ['programmes', 'calcul', 'multiplicateur', 'machine-mobile']) { const p = await site.page('expliquer.html', { avant: q => q.route(`**/${f}.js*`, r => r.abort()) }); assert.match(await texte(p, '.frise-regl'), /Calcul impossible/, f); await p.fermer(); }
  const e = await site.page('expliquer.html', { avant: coupe }); assert.match(await texte(e, '.frise-regl'), /Calcul impossible/);
  await e.unroute('**/moteur.js*'); await e.click('.frise-regl button'); await e.waitForLoadState(); await calme(e); assert.equal(await e.locator('.frise-regl').isVisible(), false);
});

test('mentions légales : accessibles depuis le pied de chaque page, avec l\'hébergeur', async () => {
  for (const u of ['index.html', 'comparer.html', 'pour-vous.html', 'expliquer.html']) { const p = await site.page(u); assert.equal(await p.locator('.pied-site a[href="mentions.html"]').count(), 1, u); await p.fermer(); }
  const p = await site.page('mentions.html'), t = await texte(p, 'main'); assert.match(t, /GitHub, Inc\./); assert.match(t, /édité/); assert.deepEqual(p.erreurs, []);
});

test('comparer : chaque question, pour chaque année, a sa réponse et son explication', async () => {
  const p = await site.page('comparer.html?c=roussel');
  for (const an of [2030, 2032, 2037]) {
    if (an === 2037) await p.check('#apres'); else await p.click(`#annees [data-a="${an}"]`);
    for (const q of await p.locator('#questions button').evaluateAll(l => l.map(b => b.dataset.q))) {
      await p.click(`#questions [data-q=${q}]`); const t = await texte(p, '#reponse');
      assert.doesNotMatch(t, /NaN|undefined|–\s%/, q + ' ' + an); assert.match(t, new RegExp('Pourquoi Fabien Roussel arrive là en ' + an), q); assert.ok(await p.locator('#detail li').count() > 0, q + ' ' + an);
    }
  }
  assert.deepEqual(p.erreurs, []);
});

test('vie privée : aucune page ne contacte un autre site', async () => {
  const ailleurs = [], suivre = q => q.on('request', r => { if (!r.url().startsWith(site.base) && !/^(data|blob):/.test(r.url())) ailleurs.push(r.url()); });
  for (const u of ['index.html#lisnard', 'comparer.html', 'pour-vous.html', 'expliquer.html', 'mentions.html']) { const p = await site.page(u, { avant: suivre }); assert.ok(await p.evaluate(() => document.fonts.check('700 16px Inter') && document.fonts.check('800 40px Unbounded')), u); await p.fermer(); }
  assert.deepEqual(ailleurs, []);
});

test('clavier : les curseurs de « Comparer » avancent cran par cran, même autour du milieu', async () => {
  const p = await site.page('comparer.html');
  for (const [id, n, fin] of [['#cv-l', 5, '55'], ['#cv-e', 6, '6']]) { await p.focus(id); for (let i = 0; i < n; i++) await p.keyboard.press('ArrowRight'); assert.equal(await p.inputValue(id), fin); }
});

test('comparer : cran par cran, sous le doigt, aucune valeur ne reste figée puis saute, ni ne recule pour avancer', async () => {
  const p = await site.page('comparer.html');
  const r = await p.evaluate(async () => {
    const att = t => new Promise(ok => setTimeout(ok, t)), ids = FR.CANDIDATS.map(c => c.id), n = FR.A.indexOf(2032), pb = [];
    const lire = () => ids.map(i => VIVANT.serie(i, 'dE')[n]);
    for (const [q, de, a] of [['#cv-l', 40, 56], ['#cv-e', -8, 8]]) {
      const x = document.querySelector(q), arrets = [], glisses = []; x.dispatchEvent(new Event('pointerdown'));
      for (let v = de; v <= a; v++) { x.value = v; x.dispatchEvent(new Event('input')); if (+x.value !== v) pb.push(`${q} ${v} : le curseur est déplacé à ${x.value}`); glisses.push(lire()); for (let k = 0; k < 40 && !VIVANT.juste(); k++) await att(50); if (!VIVANT.juste()) pb.push(`${q} ${v} : pas de calcul exact`); arrets.push(lire()); }
      ids.forEach((id, c) => { const s = arrets.map(l => l[c]), pas = s.slice(1).map((v, i) => Math.abs(v - s[i])), max = Math.max(...pas), moy = pas.reduce((y, z) => y + z, 0) / pas.length;
        if (max > 4 * moy + 1) pb.push(`${q} ${id} : saut de ${max} pour ${moy} en moyenne`);
        glisses.forEach((l, i) => { if (i && Math.abs(l[c] - s[i]) > 1.5) pb.push(`${q} ${id} cran ${de + i} : ${l[c]} en glissant, ${s[i]} à l'arrêt`); }); });
      document.querySelector('#cv-0').click(); await att(600);
    }
    return pb;
  });
  assert.deepEqual(r, []); assert.deepEqual(p.erreurs, []);
});

test('clavier : le focus reste sur le bouton utilisé, Échap ferme la feuille du téléphone', async () => {
  const actif = p => p.evaluate(() => { const e = document.activeElement; return e.id || JSON.stringify({ ...e.dataset }); });
  for (const [u, sel, taille] of [['index.html#melenchon', '#ong [data-c=emploi]'], ['index.html#melenchon', '#f-k [data-k=debt]'], ['comparer.html', '#alpha'], ['comparer.html', '#tableau [data-q=dette][data-i=rn]'],
    ['expliquer.html?c=lfi', '#svg [data-k=impM]'], ['expliquer.html?c=lfi', '#svg [data-k=men]'], ['expliquer.html?c=lfi#programme', '#r-an [data-a="2028"]'], ['expliquer.html?c=lfi#programme', '#tout-off'], ['expliquer.html?c=lfi', '#mob-svg [data-k=men]', TELEPHONE]]) {
    const p = await site.page(u, { taille }); await p.focus(sel); const av = await actif(p); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    if (!taille) assert.equal(await actif(p), av, u + ' ' + sel); assert.notEqual(await p.evaluate(() => document.activeElement.tagName), 'BODY', u + ' ' + sel); assert.deepEqual(p.erreurs, []); await p.fermer();
  }
  const a = await site.page('index.html'); await a.focus('#galerie [data-id=lfi]'); await a.keyboard.press('Enter'); await a.waitForTimeout(200); assert.equal(await actif(a), 'f-nom', 'ouvrir une fiche');
  await a.goBack(); await a.waitForTimeout(200); assert.equal(await actif(a), '{"id":"lfi"}', 'retour au portrait');
  const v = await site.page('expliquer.html?p=vide#programme'); for (const x of ['5', '6']) { await v.fill('#a-val', x); await v.click('#a-ok'); await calme(v); }
  await v.locator('[data-sup]').last().focus(); await v.keyboard.press('Enter'); await v.waitForTimeout(200); assert.equal(await actif(v), '{"sup":"0"}', 'supprimer la dernière mesure');
  await v.focus('[data-sup]'); await v.keyboard.press('Enter'); await v.waitForTimeout(200); assert.equal(await actif(v), 'a-lev', 'supprimer la seule mesure');
  const m = await site.page('index.html#melenchon', { reglages: { l: 0, e: 0 } }); await m.focus('.frise-regl button'); await m.keyboard.press('Enter'); await m.waitForTimeout(200); assert.equal(await actif(m), '{"id":"lfi"}', 'revenir au milieu');
  const p = await site.page('expliquer.html?c=lfi', { taille: TELEPHONE }); await p.locator('#mob-svg .fl').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert.ok(await p.locator('#feuille.ouverte').isVisible()); await p.keyboard.press('Escape'); assert.equal(await p.locator('#feuille.ouverte').count(), 0);
  assert.equal(await p.evaluate(() => !!document.activeElement.closest('#mob-svg')), true, 'le focus revient au tuyau');
});

test('sécurité : une adresse ou une saisie piégée ne casse rien et n\'exécute rien', async () => {
  const X = encodeURIComponent('"><img src=x onerror=window.pirate=1>'), vues = [];
  for (const nom of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', X]) { vues.push('index.html#' + nom); for (const pg of ['comparer', 'pour-vous', 'expliquer']) vues.push(`${pg}.html?c=${nom}`, `${pg}.html?p=${nom}`); }
  const saine = async (p, ou) => { assert.deepEqual(p.erreurs, [], ou); assert.equal(await p.evaluate(() => !!window.pirate), false, ou); assert.doesNotMatch(await texte(p, 'body'), /NaN|undefined|Infinity/, ou); await p.fermer(); };
  await enParallele(vues, async u => saine(await site.page(u), u));
  for (const v of ['pas du json', '{"l":"<img src=x onerror=window.pirate=1>","e":0}', '{"l":0.3}', '{"l":5,"e":0}']) await saine(await site.page('pour-vous.html', { avant: p => p.addInitScript(s => sessionStorage.setItem('crash-test-reglages', s), v) }), v);
  for (const v of ['-500', '0', '1e9', '']) { const p = await site.page('pour-vous.html'); await p.fill('#rev', v); await saine(p, 'revenu ' + v); }
  for (const v of ['1e12', '-1e12', '']) { const p = await site.page('expliquer.html?p=vide#programme'); await p.fill('#a-val', v); await p.click('#a-ok'); await calme(p); await saine(p, 'montant ' + v); }
});

test('sécurité : le navigateur bloque le code étranger dans toutes les pages', async () => {
  for (const u of ['index.html', 'comparer.html', 'pour-vous.html', 'expliquer.html', 'mentions.html']) {
    const p = await site.page(u);
    await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<img src="x" onerror="window.pirate=1">'); const s = document.createElement('script'); s.textContent = 'window.pirate=2'; document.body.append(s); const t = document.createElement('script'); t.src = 'https://example.com/pirate.js'; document.body.append(t); });
    await p.waitForTimeout(300); assert.equal(await p.evaluate(() => window.pirate), undefined, u); assert.ok(p.erreurs.filter(e => /Content Security Policy/i.test(e)).length >= 3, u); await p.fermer();
  }
});

test('retour arrière : les champs et les résultats restent d\'accord', async () => {
  // no-store : la page est reconstruite au retour, comme quand le navigateur ne l'a pas gardée en mémoire
  const sansMemoire = p => p.route('**/*.html*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, headers: { ...x.headers(), 'cache-control': 'no-store' } }); });
  const p = await site.page('pour-vous.html', { avant: sansMemoire }); await p.fill('#rev', '1500');
  await p.goto(site.base + 'mentions.html'); await p.goBack(); await calme(p);
  const rev = await p.inputValue('#rev'); assert.ok((await texte(p, '#place-txt')).replace(/\s/g, '').includes('avec' + rev + '€'), rev);
  const q = await site.page('comparer.html', { avant: sansMemoire }); await q.locator('#cv-l').fill('100'); await q.waitForTimeout(400); await calme(q);
  await q.goto(site.base + 'mentions.html'); await q.goBack(); await calme(q);
  assert.equal(await q.inputValue('#cv-l') === '50', /autant à l'offre qu'à la demande/.test(await texte(q, '#rappel')));
});
