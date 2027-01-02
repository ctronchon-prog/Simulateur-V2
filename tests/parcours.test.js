/* Les parcours du visiteur, dans un vrai navigateur, sur ordinateur et sur téléphone. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { CANDIDATS, ORDINATEUR, TELEPHONE, ouvrirSite, calme, texte, enParallele } = require('./navigateur.js');
let site; before(async () => { site = await ouvrirSite(); }); after(async () => { if (site) await site.fermer(); });
const SLUGS = Object.keys(CANDIDATS);

for (const [nom, taille] of [['ordinateur', ORDINATEUR], ['téléphone', TELEPHONE]])
  test('toutes les pages, sans candidat et avec chacun des dix, sur ' + nom, async () => {
    const vues = ['index.html', 'comparer.html', 'pour-vous.html', 'expliquer.html', 'expliquer.html#euro', 'expliquer.html#conseil', 'expliquer.html#coulisses', 'labo.html', 'labo.html#changer', 'labo.html?p=vide#creer', 'ecole-hopital.html', 'mentions.html'].map(u => [u, null]);
    SLUGS.forEach(c => vues.push(['index.html#' + c, c], ['comparer.html?c=' + c, c], ['pour-vous.html?c=' + c, c], ['expliquer.html?c=' + c, c], ['expliquer.html?c=' + c + '#conseil', c], ['labo.html?c=' + c + '#crise', c], ['labo.html?c=' + c + '#changer', c], ['ecole-hopital.html?c=' + c, c]));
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
  assert.equal(await p.locator('#galerie .portrait').count(), 10);
  await p.click('#galerie .portrait[data-id=lfi]'); await calme(p);
  assert.match(await texte(p, '#f-nom'), /Jean-Luc Mélenchon/); assert.match(p.url(), /#melenchon$/);
  for (const c of ['comptes', 'entreprises', 'emploi', 'apres', 'niveau']) { await p.click(`#ong [data-c=${c}]`); assert.ok((await texte(p, '#capsule')).length > 100, c); }
  await p.goBack(); await calme(p); assert.ok(await p.locator('#hero').isVisible()); assert.deepEqual(p.erreurs, []);
});

test('accueil : les dix portraits visibles d\'un coup, sans faire défiler, avec leur nom entier', async () => {
  for (const taille of [ORDINATEUR, { width: 1920, height: 1080 }, { width: 1024, height: 768 }, { width: 1280, height: 600 }, { width: 1366, height: 650 }, { width: 900, height: 700 }, { width: 960, height: 600 }, { width: 844, height: 390 }, { width: 932, height: 430 }, { width: 1024, height: 500 }, { width: 1280, height: 550 }, { width: 1280, height: 570 }, { width: 768, height: 1024 }, TELEPHONE, { width: 360, height: 640 }]) {
    const p = await site.page('index.html', { taille }), r = await p.evaluate(() => [...document.querySelectorAll('.portrait')].map(x => { const b = x.getBoundingClientRect(), n = x.querySelector('.nom'); return b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth && n.scrollWidth <= n.clientWidth + 1; }));
    assert.deepEqual(r, Array(10).fill(true), taille.width + ' px'); await p.fermer();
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

test('pour vous : un exemple, puis ses propres réponses, gardées d\'une page à l\'autre', async () => {
  const p = await site.page('pour-vous.html');
  await p.click('#personas [data-i="0"]'); assert.equal(await p.inputValue('#rev'), '450'); assert.match(await texte(p, '#net-nom'), /en travaillant/); assert.match(await texte(p, '#auj-lignes'), /Bourse/); assert.match(await texte(p, '#drap'), /^Exemple/);
  await p.click('#q-sit [data-v=prive]'); await p.fill('#rev', '9000'); assert.match(await texte(p, '#place-txt'), /10e dixième/); assert.match(await texte(p, '#drap'), /Votre situation/);
  await p.click('.pas[data-k=enfants] button[aria-label=Plus]'); assert.match(await texte(p, '#place-txt'), /foyer de 2 personnes/); await p.selectOption('#q-enfants select', '15');
  await p.click('#q-sit [data-v=retraite]'); assert.match(await texte(p, '#net-nom'), /pension/); await p.fill('#rev', '1400'); await p.fill('#age', '70');
  await p.goto(site.base + 'comparer.html'); await p.goto(site.base + 'pour-vous.html'); await calme(p); // rien n'est perdu en changeant de page
  assert.equal(await p.inputValue('#rev'), '1400'); assert.equal(await p.inputValue('#age'), '70'); assert.equal(await p.inputValue('#q-enfants select'), '15'); assert.equal(await p.locator('#q-sit [data-v=retraite]').getAttribute('aria-pressed'), 'true'); assert.deepEqual(p.erreurs, []);
});

test('le film des cinq ans : il part de 2026, finit en 2032 sur les chiffres du tableau, et se met en pause', async () => {
  const p = await site.page('comparer.html?c=melenchon');
  assert.match(await texte(p, '#film-dit'), /plus aisés .*plus modestes/, 'le film s\'ouvre sur qui gagne et qui perd'); await p.click('#film-vues [data-v="1"]');
  await p.locator('#film-t').evaluate(x => { x.value = 2032; x.dispatchEvent(new Event('input')); }); assert.equal(await p.locator('#film-an').textContent(), '2032');
  const case_ = q => texte(p, `#tableau [data-q=${q}][data-i=lfi]`).then(t => t.replace(/[^\d]/g, '')), dit = (await texte(p, '#film-dit')).replace(/\s/g, '');
  assert.ok(dit.includes(await case_('emploi')) && dit.includes('detteà' + await case_('dette') + '%'), dit);
  await p.click('#film-vues [data-v="2"]'); assert.match(await texte(p, '#film-dit'), /richesse .*plus modestes/);
  await p.click('#film-jouer'); assert.equal(await texte(p, '#film-jouer'), 'Pause'); await p.click('#film-jouer'); assert.notEqual(await texte(p, '#film-jouer'), 'Pause');
  assert.deepEqual(p.erreurs, []);
});

test('où passe un euro : pour chaque décision, les étapes font cent centimes, et les pièces dessinées aussi', async () => {
  const p = await site.page('expliquer.html#euro', { taille: TELEPHONE }), nb = t => +t.replace('−', '-').replace('+', '');
  for (const d of await p.locator('#eu-d button').evaluateAll(l => l.map(b => b.dataset.d))) for (const [l, a] of [[0, 0], [1, 0], [2, 0], [1, 1]]) {
    await p.evaluate(([d, l, a]) => { document.querySelector(`#eu-d [data-d=${d}]`).click(); document.querySelector(`#eu-l [data-l="${l}"]`).click(); document.querySelector(`#eu-a [data-a="${a}"]`).click(); }, [d, l, a]);
    const r = await p.evaluate(() => ({ pas: [...document.querySelectorAll('#eu-pas b')].map(b => b.textContent), or: document.querySelectorAll('#eu-svg .reste').length, petites: document.querySelectorAll('#eu-svg .gain').length, manque: document.querySelectorAll('#eu-svg .manque').length, ligne: document.querySelector('#eu-huit [aria-pressed=true] b').textContent, dette: document.querySelector('#eu-dette').textContent }));
    const n = r.pas.map(nb), fin = n.pop(); assert.equal(n.reduce((s, x) => s + x, 0), fin, d + ' ' + r.pas); assert.equal(r.or + r.petites - r.manque, fin, d); assert.equal(nb(r.ligne), fin, d); assert.doesNotMatch(r.dette, /NaN|undefined/);
  }
  assert.deepEqual(p.erreurs, []);
});

test('école et hôpital : la classe suit le curseur et le candidat, les soignants promis se voient', async () => {
  const p = await site.page('ecole-hopital.html'), places = () => p.locator('#salle .el:not(.parti)').count(), depart = await places();
  await p.click('#annonces [data-n="160000"]'); const plus = await places(); assert.ok(plus < depart, 'plus de professeurs, moins d\'élèves par classe'); assert.match(await texte(p, '#classe-dit'), new RegExp('à ' + plus + ' élèves'));
  await p.locator('#postes').evaluate(x => { x.value = -100000; x.dispatchEvent(new Event('input', { bubbles: true })); }); assert.ok(await places() > depart);
  await p.click('#hop-choix button[data-h=lfi]'); assert.ok(await p.locator('#gens .plus').count() > 0); assert.equal(await p.locator('#promesses article').count(), 10); assert.equal(await p.locator('#sal li').count(), 10);
  assert.deepEqual(p.erreurs, []);
});

test('conseil des économistes : chaque école dit ce qu\'elle défend et donne ses résultats, puis un candidat vu par les six', async () => {
  const p = await site.page('expliquer.html#conseil'), D = await p.evaluate(() => ECOLES), nombre = s => +s.match(/[+−]?\d+(?:,\d+)?/)[0].replace('−', '-').replace(',', '.');
  const ecoles = await p.locator('#ec-choix button').evaluateAll(l => l.map(b => b.dataset.e));
  assert.deepEqual(ecoles, ['neoclassique', 'ordoliberal', 'neokeynesien', 'regulationniste', 'postkeynesien', 'marxiste'], 'ordre choisi par Clément'); // même ordre dans la liste et dans les résultats
  for (const e of ecoles) {
    await p.toucher(`#ec-choix [data-e=${e}]`); assert.ok((await texte(p, '#ec-carte')).length > 300, e); assert.equal(await p.locator('#ec-raisons li').count() > 1, true, e);
    for (const k of await p.locator('#ec-k button').evaluateAll(l => l.map(b => b.dataset.k))) { await p.toucher(`#ec-k [data-k=${k}]`);
      for (const [c, v] of await p.locator('#ec-huit .ec-rang').evaluateAll(l => l.map(b => [b.dataset.c, b.querySelector('.v').textContent]))) assert.ok(Math.abs(nombre(v) - D[e][c][k]) <= (k === 'debt' ? .501 : .0501), `${e}, ${c}, ${k} : ${v}`); }
  }
  await p.toucher('#ec-huit [data-c=roussel]'); assert.match(await texte(p, '#ec-cand'), /Fabien Roussel selon les six écoles/); assert.match(p.url(), /c=roussel/);
  await p.toucher('#ec-six [data-e=ordoliberal]'); assert.equal(await p.getAttribute('#ec-choix [data-e=ordoliberal]', 'aria-pressed'), 'true');
  await p.toucher('#v-conseil a[href="#machine"]'); await p.waitForSelector('#v-machine', { state: 'visible', timeout: 5000 }); assert.deepEqual(p.erreurs, []);
});

test('labo, crises : une crise se règle, s\'ajoute à une autre et se retire ; les vingt-quatre marchent', async () => {
  const p = await site.page('labo.html?c=melenchon#crise'), res = () => texte(p, '#r-corps'), ph = () => texte(p, '#r-ph'), taiwan = await res();
  assert.match(await ph(), /% de moins que sans la crise/);
  await p.toucher('[data-cr-f=appro][data-v="0"]'); assert.notEqual(await res(), taiwan, 'force'); await p.toucher('[data-cr-f=appro][data-v="2"]'); assert.equal(await res(), taiwan);
  await p.toucher('[data-cr=pandemie]'); assert.match(await ph(), /sans les crises/); assert.notEqual(await res(), taiwan, 'deux crises');
  await p.toucher('#la-calme'); assert.match(await ph(), /Choisissez une crise/); await p.toucher('#la-autres');
  const ids = await p.locator('[data-cr]').evaluateAll(l => l.map(b => b.dataset.cr)); assert.equal(ids.length, 24);
  for (const id of ids) { await p.toucher(`[data-cr=${id}]`); assert.match(await ph(), /que sans |Presque aucun effet/, id); assert.doesNotMatch(await texte(p, 'main'), /NaN|undefined/, id); await p.toucher(`[data-ret=${id}]`); }
  await p.toucher('[data-cr=dette]'); await p.toucher('[data-cr-a=dette][data-v="2034"]'); assert.equal(await p.inputValue('#r-an'), '2037', 'crise après le mandat');
  await p.waitForSelector('#la-suite h3'); assert.deepEqual(p.erreurs, []);
});

test('labo, changer un programme : retirer, doubler, ajouter, puis revenir au programme d\'origine', async () => {
  const p = await site.page('labo.html?c=melenchon#changer'), res = () => texte(p, '#r-corps'), av = await res();
  await p.toucher('.ml'); await p.toucher('.md button:has-text("Retirer")'); assert.notEqual(await res(), av); assert.equal(await p.locator('.frise-c.modifie[data-id=lfi]').count(), 1);
  await p.toucher('.md button:has-text("Comme prévu")'); assert.equal(await res(), av); await p.toucher('.md button:has-text("Double")'); assert.notEqual(await res(), av);
  await p.fill('#la-form [data-f=value]', '2'); await p.toucher('#la-ajouter'); assert.equal(await p.locator('.ajoutee').count(), 1);
  await p.toucher('#la-raz'); assert.equal(await res(), av); assert.equal(await p.locator('.ajoutee, .frise-c.modifie').count(), 0); assert.deepEqual(p.erreurs, []);
});

test('labo, créer son programme : boutons, mesure piochée, montant exact ; il revient à la visite suivante', async () => {
  const p = await site.page('labo.html?p=vide#creer'); assert.match(await texte(p, '#r-ph'), /Page blanche/);
  await p.toucher('[data-b=tva][data-v="-1"]'); await p.toucher('[data-t=pioche]'); await p.toucher('[data-chez=villepin]'); await p.toucher('.prise button');
  await p.toucher('[data-t=exact]'); await p.fill('#la-form [data-f=value]', '1'); await p.toucher('#la-ajouter'); assert.equal(await p.locator('.choix button').count(), 3);
  const mien = await texte(p, '.choix'), res = await texte(p, '#r-corps'), q = await p.context().newPage(); await q.goto(site.base + 'labo.html?p=vide#creer'); await calme(q);
  assert.equal(await texte(q, '.choix'), mien); assert.equal(await texte(q, '#r-corps'), res);
  await q.click('#la-vider'); assert.equal(await q.locator('.choix').count(), 0); await q.click('#la-annuler'); assert.equal(await texte(q, '.choix'), mien); assert.deepEqual(p.erreurs, []);
});

test('labo : les trois défis peuvent être gagnés', async () => {
  const GAGNANTS = { y: { prodtax: -30, hours: 2.5, ipub: 10 }, u: { tva: 2, ir: 5, isf: 10, prodtax: -30, subv: 20, smic: -5, hours: -8.6, age: -4, chom: -15, sante: 25, educ: 25, gjobs: 200, gpoint: 15, def: 30, pens: 5, benlow: 10, benfam: 5, ipub: 15, accise: -5, eu: -15 }, debt: { isf: 20, is: 10, hours: 2.5, sante: -10, eu: -15, prodtax: -30, gpoint: -5, smic: -5, gjobs: 200, succ: 15 } };
  for (const [k, b] of Object.entries(GAGNANTS)) { const p = await site.page('labo.html?p=vide#creer', { avant: q => q.addInitScript(b => localStorage.setItem('crash-test-programme', JSON.stringify({ b })), b) });
    await p.toucher(`[data-defi=${k}]`); assert.match(await texte(p, '#la-defi'), /3 sur 3.*Réussi/, `défi « ${k} » perdu avec ce programme : le modèle a changé, trouver un autre programme gagnant ou revoir le défi`); assert.deepEqual(p.erreurs, []); await p.fermer(); }
});

test('la machine montre l\'essai du labo, avec les mêmes chiffres, puis les programmes d\'origine', async () => {
  const p = await site.page('labo.html?c=melenchon#changer'), chiffres = async () => (await p.locator('#lecture b').allInnerTexts()).slice(2).map(x => x.trim()), labo = async () => Promise.all([1, 2, 5].map(n => p.locator(`#r-corps tr:nth-child(${n}) td:last-child`).innerText().then(x => x.trim())));
  const machine = async () => { await p.toucher('#r-machine'); await p.waitForLoadState(); await calme(p); await p.toucher('#rouages'); };
  await p.toucher('.ml'); await p.toucher('.md button:has-text("Retirer")'); let v = await labo(); await machine();
  assert.match(await texte(p, '#m-essai'), /Votre essai du labo.*Mélenchon, avec 1 mesure changée/); assert.deepEqual(await chiffres(), v);
  await p.toucher('#m-essai-q'); assert.equal(await p.locator('#m-essai').isVisible(), false); assert.notDeepEqual(await chiffres(), v); assert.doesNotMatch(p.url(), /essai/);
  await p.goto(site.base + 'labo.html?c=le-pen#crise'); await calme(p); v = await labo(); await machine(); assert.deepEqual(await chiffres(), v); assert.match(await texte(p, '#v-machine .legende'), /plus gros que sans la crise/);
  await p.toucher('.frise-c[data-id=lisnard]'); assert.match(await texte(p, '#m-essai'), /David Lisnard, avec la crise/);
  await p.goto(site.base + 'labo.html?p=vide#creer'); await calme(p); await p.toucher('[data-b=tva][data-v="-1"]'); v = await labo(); await machine(); assert.match(await texte(p, '#m-essai'), /votre programme/); assert.deepEqual(await chiffres(), v);
  await p.toucher('.frise-c[data-id=lisnard]'); assert.equal(await p.locator('#m-essai').isVisible(), false, 'un candidat dont rien n\'est changé'); assert.deepEqual(p.erreurs, []);
});

test('la machine : tous les réglages changent les résultats, et un bouton rétablit l\'origine', async () => {
  const p = await site.page('expliquer.html?c=melenchon'); await p.toucher('#rouages'); await p.toucher('.tous summary'); const av = await texte(p, '#lecture'); assert.ok(await p.locator('#etabli input[type=range]').count() > 30);
  for (const [id, v] of [['g2027', '2'], ['pen', '100'], ['mult', '2']]) { await p.locator('#c-' + id).fill(v); await p.waitForTimeout(250); assert.notEqual(await texte(p, '#lecture'), av, id); assert.match(await texte(p, '#etat-note'), /1 réglage modifié/); await p.toucher('#raz-m'); assert.equal(await texte(p, '#lecture'), av, id); }
  assert.deepEqual(p.erreurs, []);
});

test('anciens liens : « Changer le programme » et « Economic fiction » mènent au labo', async () => {
  for (const [u, v] of [['?c=melenchon#programme', '?c=melenchon#changer'], ['?p=vide#programme', '?p=vide#creer'], ['?c=lisnard#fiction', '?c=lisnard#crise'], ['#fiction', '#crise']]) {
    const p = await site.page('expliquer.html' + u); await p.waitForURL(x => x.href === site.base + 'labo.html' + v, { timeout: 5000 }); await calme(p); assert.ok(await p.locator('#la-travail h2').isVisible(), u); assert.deepEqual(p.erreurs, []); await p.fermer();
  }
});

test('labo : un clic juste après la saisie d\'un montant compte bien', async () => {
  const p = await site.page('labo.html?c=melenchon#changer'), i = await p.evaluate(() => ESSAI.PROG.lfi.measures.findIndex(m => m.lever)), montant = p.locator(`[data-m-v="${i}"]`), etat = () => p.locator(`li[data-m="${i}"]`).getAttribute('class');
  const cliquer = async l => { await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(150); };
  await p.click('#la-toutes'); await p.click(`[data-o="${i}"]`); const avant = await montant.inputValue();
  await montant.fill('7'); await cliquer(p.locator('#r-k [data-k=debt]')); assert.equal(await p.getAttribute('#r-k [data-k=debt]', 'aria-pressed'), 'true'); assert.equal(await etat(), 'chg');
  await montant.fill(avant); await cliquer(p.locator(`[data-o="${i + 1}"]`)); assert.equal(await p.getAttribute(`[data-o="${i + 1}"]`, 'aria-expanded'), 'true'); assert.equal(await etat(), '');
  assert.deepEqual(p.erreurs, []);
});

test('labo : le montant affiché est celui que le modèle calcule', async () => {
  const p = await site.page('labo.html?p=vide#creer'); await p.click('[data-t=exact]'); const champ = p.locator('#la-form [data-f=value]'), max = await champ.getAttribute('max'), nom = p.locator('.ajoutee .mn'), montant = p.locator('.ajoutee input');
  await champ.fill('500'); await p.click('#la-ajouter'); assert.equal(await montant.inputValue(), max); assert.match(await nom.innerText(), new RegExp(':\\s\\+' + max + '\\s'));
  await montant.fill('-3'); await montant.blur(); assert.match(await nom.innerText(), /:\s−3\s/); assert.deepEqual(p.erreurs, []);
  // montants d'origine au-delà de la plage du levier : on peut les réduire sans qu'ils sautent à la limite
  for (const [c, id, origine, essai] of [['arthaud', 'arthaud', '80', '70'], ['le-pen', 'rn', '-19.5', '-19']]) {
    const q = await site.page('labo.html?c=' + c + '#changer'), i = await q.evaluate(([id, v]) => ESSAI.PROG[id].measures.findIndex(m => m.value === +v), [id, origine]);
    await q.click('#la-toutes'); await q.click(`[data-o="${i}"]`); const x = q.locator(`[data-m-v="${i}"]`); assert.equal(await x.inputValue(), origine, c); await x.fill(essai); await x.blur(); assert.equal(await x.inputValue(), essai, c); assert.deepEqual(q.erreurs, []);
  }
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
  for (const u of ['index.html#melenchon', 'pour-vous.html', 'comparer.html', 'expliquer.html', 'labo.html', 'ecole-hopital.html']) await (await site.page(u, { reglages: { l: 0, e: 1 }, avant: noter })).fermer();
  const versions = new Set([...vus].map(x => x.split(' ')[1]));
  assert.equal(versions.size, 1, [...vus].join('\n')); assert.match([...versions][0], /^\?v=[0-9a-f]{8}$/);
  ['moteur.js', 'programmes.js', 'calcul.js'].forEach(f => assert.ok([...vus].some(x => x.startsWith(f)), f));
});

test('même chiffre partout : « Comparer », la fiche, le labo, la machine et le conseil affichent les mêmes résultats en 2032', async () => {
  const nombre = s => s.match(/[+−]?\d[\d\s]*(?:,\d+)?/)[0].replace(/\s/g, ''), ID = { 'le-pen': 'rn', melenchon: 'lfi' };
  await enParallele(SLUGS, async c => {
    const [cmp, labo, mac, fiche] = await Promise.all(['comparer.html?c=' + c, 'labo.html?c=' + c + '#changer', 'expliquer.html?c=' + c, 'index.html#' + c].map(u => site.page(u)));
    const T = {}; for (const [k, q] of Object.entries({ 'Richesse': 'croissance', 'Déficit': 'deficit', 'Dette': 'dette', 'Hausse des prix': 'prix', '10 % les plus modestes': 'modestes', '10 % les plus aisés': 'aises' })) T[k] = nombre(await cmp.locator(`#tableau td.choisi button[data-q=${q}]`).innerText());
    const L = {}; for (const [k, v] of await labo.locator('#r-corps tr').evaluateAll(l => l.map(x => [x.children[0].textContent.replace(/\s+/g, ' '), x.children[2].textContent]))) L[k] = nombre(v);
    for (const k of Object.keys(T)) assert.equal(L[k], k === 'Hausse des prix' ? T[k].replace(/^(?=\d)/, '+') : T[k], c + ', ' + k);
    await mac.click('#rouages'); assert.deepEqual((await mac.locator('#lecture b').allInnerTexts()).slice(2).map(nombre), [T['Richesse'], L['Chômage'], T['Dette']], c + ', machine');
    await mac.goto(site.base + 'expliquer.html?c=' + c + '#conseil'); await calme(mac); assert.equal(nombre(await mac.locator(`#ec-huit [data-c=${ID[c] || c}] .s`).innerText()), T['Richesse'], c + ', conseil');
    const f = (await fiche.locator('#f-faits .chiffre').allInnerTexts()).map(nombre);
    assert.equal(f[1], L['Chômage'], c + ', chômage'); assert.equal(f[0], T['Richesse'], c); assert.equal(f[2], T['Dette'], c); assert.equal(f[3], T['10 % les plus modestes'], c);
    for (const p of [cmp, labo, mac, fiche]) await p.fermer();
  }, 3);
});

test('« Pour vous » : lignes, total, tableau des dix et revenu d\'aujourd\'hui donnent la même addition', async () => {
  const p = await site.page('pour-vous.html'), euros = t => +t.replace(/par mois/, '').replace(/−/, '-').replace(/[^\d-]/g, ''); await p.evaluate(() => document.documentElement.style.scrollBehavior = 'auto');
  for (const i of [0, 2, 4, 6, 8]) {
    await p.click(`#personas [data-i="${i}"]`); const jour = euros(await texte(p, '#auj-total')), postes = (await p.locator('#auj-lignes b').allInnerTexts()).map(euros); assert.equal(postes.reduce((a, b) => a + b, 0), jour, 'exemple ' + i);
    for (const rang of await p.locator('#rangs .rang').all()) {
      const id = await rang.getAttribute('data-id'), m = euros(await rang.locator('.m').innerText()); await rang.click(); const ou = `${id}, exemple ${i}`;
      assert.equal(euros(await texte(p, '.ticket .total .m')), m, ou); assert.equal((await p.locator('.ticket summary .m').allInnerTexts()).map(euros).reduce((a, b) => a + b, 0), m, ou + ' : somme des lignes');
      const fin = (await texte(p, '.ticket .fin')).replace(/\s/g, ''); assert.ok(fin.includes('Aujourd\'hui:' + jour + '€') || fin.includes('Aujourd’hui:' + jour + '€'), ou + ' ' + fin); assert.ok(Math.abs(euros(fin.match(/Avecceprogramme:([^.]*)/)[1]) - jour - m) <= 1, ou + ' ' + fin);
    }
  }
  assert.deepEqual(p.erreurs, []);
});

test('modèle non chargé : « Comparer », « Expliquer » et le labo le disent, et « Réessayer » répare', async () => {
  const coupe = q => q.route('**/moteur.js*', r => r.abort());
  const c = await site.page('comparer.html?c=melenchon', { avant: coupe }); await c.locator('#cv-l').fill('0'); await c.waitForTimeout(500);
  assert.match(await texte(c, '#detail'), /le modèle ne s'est pas chargé/); await c.unroute('**/moteur.js*'); await c.click('#detail button'); await c.waitForTimeout(500); await calme(c);
  assert.match(await texte(c, '#detail'), /Pourquoi .*Mélenchon/);
  const s = await site.page('comparer.html', { avant: coupe }); await s.locator('#cv-l').fill('0'); await s.waitForTimeout(500); assert.match(await texte(s, '#detail'), /pas chargé/, 'sans candidat');
  await s.focus('#detail button'); await s.keyboard.press('Enter'); await s.waitForTimeout(500); assert.equal(await s.evaluate(() => document.activeElement.textContent), 'Réessayer', 'le focus reste sur le bouton si la panne dure');
  for (const f of ['programmes', 'calcul']) for (const u of ['index.html#philippe', 'pour-vous.html']) { const p = await site.page(u, { reglages: { l: 0, e: -1 }, avant: q => q.route(`**/${f}.js*`, r => r.abort()) }); assert.match(await texte(p, '.frise-regl'), /Calcul impossible/, f + ' ' + u); assert.ok(await p.locator(u[0] === 'i' ? '#f-faits .chiffre' : '#rangs .rang').count() > 3, f + ' ' + u); await p.fermer(); }
  for (const f of ['programmes', 'calcul', 'multiplicateur', 'machine-mobile']) { const p = await site.page('expliquer.html', { avant: q => q.route(`**/${f}.js*`, r => r.abort()) }); assert.match(await texte(p, '.frise-regl'), /Calcul impossible/, f); await p.fermer(); }
  for (const f of ['moteur', 'programmes', 'calcul']) { const p = await site.page('labo.html', { avant: q => q.route(`**/${f}.js*`, r => r.abort()) }); assert.match(await texte(p, '.frise-regl'), /Calcul impossible/, f); assert.equal(await p.locator('#la-corps').isVisible(), false); await p.unroute(`**/${f}.js*`); await p.click('.frise-regl button'); await p.waitForLoadState(); await calme(p); assert.ok(await p.locator('#r-corps tr').count() > 5, f); await p.fermer(); }
  const e = await site.page('expliquer.html', { avant: coupe }); assert.match(await texte(e, '.frise-regl'), /Calcul impossible/);
  await e.unroute('**/moteur.js*'); await e.click('.frise-regl button'); await e.waitForLoadState(); await calme(e); assert.equal(await e.locator('.frise-regl').isVisible(), false);
});

test('mentions légales : accessibles depuis le pied de chaque page, avec l\'hébergeur', async () => {
  for (const u of ['index.html', 'comparer.html', 'pour-vous.html', 'expliquer.html', 'labo.html', 'ecole-hopital.html']) { const p = await site.page(u); assert.equal(await p.locator('.pied-site a[href="mentions.html"]').count(), 1, u); await p.fermer(); }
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

test('le film de la machine : il se lance à la première visite, se met en pause, se passe, et se revoit', async () => {
  for (const taille of [undefined, TELEPHONE]) {
    const p = await site.page('expliquer.html?c=melenchon', { taille, mouvement: true }), film = p.locator('#film-m'), dit = () => p.locator('.fm-st').textContent();
    await p.waitForSelector('#film-m .fm-ecran'); assert.equal(await p.locator('#plan-m').isVisible(), false, 'le plan attend la fin du film');
    await p.click('#film-m-p'); assert.equal(await texte(p, '#film-m-p'), 'Reprendre'); const d = await p.locator('.h rect').last().getAttribute('width'); await p.waitForTimeout(300); assert.equal(await p.locator('.h rect').last().getAttribute('width'), d, 'en pause');
    await p.click('#film-m-p'); await p.waitForFunction(() => /tuyaux|acteurs/.test(document.querySelector('.fm-st').textContent)); assert.ok(await dit());
    await p.click('#film-m-x'); assert.equal(await film.isVisible(), false); assert.ok(await p.locator(taille ? '#mob-svg' : '#svg').isVisible());
    await p.reload(); await calme(p); assert.equal(await film.isVisible(), false, 'une seule fois par visite');
    assert.match(await texte(p, '#film-m-b'), /^Revoir le film/); await p.toucher('#film-m-b'); await p.waitForSelector('#film-m .fm-ecran'); assert.equal(await p.evaluate(() => document.activeElement.id), 'film-m-p');
    await p.evaluate(() => { location.hash = 'euro'; }); await p.waitForTimeout(200); await p.evaluate(() => { location.hash = 'machine'; }); await calme(p); assert.equal(await film.isVisible(), false, 'changer de vue arrête le film');
    assert.deepEqual(p.erreurs, []); await p.fermer();
  }
  const q = await site.page('expliquer.html'); assert.equal(await q.locator('#film-m').isVisible(), false, 'pas de lancement si l\'appareil demande moins d\'animations'); assert.match(await texte(q, '#film-m-b'), /^Voir le film/); await q.fermer();
  const r = await site.page('expliquer.html', { mouvement: true, avant: p => p.route('**/film-machine.js*', x => x.abort()) }); await r.waitForSelector('#svg .act'); assert.equal(await r.locator('#film-m').isVisible(), false, 'film non chargé : la machine s\'affiche'); await r.fermer();
});

test('vie privée : aucune page ne contacte un autre site', async () => {
  const ailleurs = [], suivre = q => q.on('request', r => { if (!r.url().startsWith(site.base) && !/^(data|blob):/.test(r.url())) ailleurs.push(r.url()); });
  for (const u of ['index.html#lisnard', 'comparer.html', 'pour-vous.html', 'expliquer.html', 'expliquer.html#euro', 'expliquer.html#conseil', 'labo.html', 'ecole-hopital.html', 'mentions.html']) { const p = await site.page(u, { avant: suivre }); assert.ok(await p.evaluate(() => document.fonts.check('700 16px Inter') && document.fonts.check('800 40px Unbounded')), u); await p.fermer(); }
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
    ['expliquer.html?c=lfi', '#svg [data-k=impM]'], ['expliquer.html?c=lfi', '#svg [data-k=men]'], ['expliquer.html#conseil', '#ec-choix [data-e=marxiste]'], ['expliquer.html#conseil', '#ec-huit [data-c=lisnard]'], ['labo.html#crise', '[data-cr=ia]'], ['labo.html#crise', '[data-cr-a=appro][data-v="2031"]'], ['labo.html?c=lfi#changer', '.ml'], ['labo.html?c=lfi#changer', '#la-toutes'], ['labo.html?p=vide#creer', '[data-b=tva][data-v="1"]'], ['labo.html?p=vide#creer', '[data-defi=u]'], ['expliquer.html?c=lfi', '#mob-svg [data-k=men]', TELEPHONE]]) {
    const p = await site.page(u, { taille }); await p.focus(sel); const av = await actif(p); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    if (!taille) assert.equal(await actif(p), av, u + ' ' + sel); assert.notEqual(await p.evaluate(() => document.activeElement.tagName), 'BODY', u + ' ' + sel); assert.deepEqual(p.erreurs, []); await p.fermer();
  }
  const a = await site.page('index.html'); await a.focus('#galerie [data-id=lfi]'); await a.keyboard.press('Enter'); await a.waitForTimeout(200); assert.equal(await actif(a), 'f-nom', 'ouvrir une fiche');
  await a.goBack(); await a.waitForTimeout(200); assert.equal(await actif(a), '{"id":"lfi"}', 'retour au portrait');
  const v = await site.page('labo.html?p=vide#creer'); await v.click('[data-t=exact]'); for (const x of ['2', '3']) { await v.fill('#la-form [data-f=value]', x); await v.click('#la-ajouter'); }
  await v.locator('.mesures [data-sup]').last().focus(); await v.keyboard.press('Enter'); assert.equal(await v.evaluate(() => document.activeElement === document.querySelector('.mesures [data-sup]')), true, 'supprimer la dernière mesure');
  await v.keyboard.press('Enter'); assert.equal(await actif(v), '{"f":"lever"}', 'supprimer la seule mesure');
  const m = await site.page('index.html#melenchon', { reglages: { l: 0, e: 0 } }); await m.focus('.frise-regl button'); await m.keyboard.press('Enter'); await m.waitForTimeout(200); assert.equal(await actif(m), '{"id":"lfi"}', 'revenir au milieu');
  const p = await site.page('expliquer.html?c=lfi', { taille: TELEPHONE }); await p.locator('#mob-svg .fl').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert.ok(await p.locator('#feuille.ouverte').isVisible()); await p.keyboard.press('Escape'); assert.equal(await p.locator('#feuille.ouverte').count(), 0);
  assert.equal(await p.evaluate(() => !!document.activeElement.closest('#mob-svg')), true, 'le focus revient au tuyau');
});

test('sécurité : une adresse ou une saisie piégée ne casse rien et n\'exécute rien', async () => {
  const X = encodeURIComponent('"><img src=x onerror=window.pirate=1>'), vues = [];
  for (const nom of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', X]) { vues.push('index.html#' + nom); for (const pg of ['comparer', 'pour-vous', 'expliquer', 'labo', 'ecole-hopital']) vues.push(`${pg}.html?c=${nom}`, `${pg}.html?p=${nom}`); vues.push(`expliquer.html?c=lfi&essai=${nom}`); }
  const saine = async (p, ou) => { assert.deepEqual(p.erreurs, [], ou); assert.equal(await p.evaluate(() => !!window.pirate), false, ou); assert.doesNotMatch(await texte(p, 'body'), /NaN|undefined|Infinity/, ou); await p.fermer(); };
  await enParallele(vues, async u => saine(await site.page(u), u));
  for (const v of ['pas du json', '{"l":"<img src=x onerror=window.pirate=1>","e":0}', '{"l":0.3}', '{"l":5,"e":0}']) await saine(await site.page('pour-vous.html', { avant: p => p.addInitScript(s => sessionStorage.setItem('crash-test-reglages', s), v) }), v);
  for (const v of ['-500', '0', '1e9', '']) { const p = await site.page('pour-vous.html?c=melenchon'); await p.fill('#rev', v); await saine(p, 'revenu ' + v); }
  for (const v of ['null', '[]', '"x"', 'pas du json', '{"sit":"<img src=x onerror=window.pirate=1>","net":"x","age":1e9,"enfants":["<img src=x onerror=window.pirate=1>",-3,2.5],"bourse":"constructor"}', '{"enfants":{"length":9},"zone":"__proto__","secteur":"<b>","couple":1}', '{"__proto__":{"net":5},"net":1e99,"trois":null,"km":"x"}']) await saine(await site.page('pour-vous.html?c=le-pen', { avant: p => p.addInitScript(s => sessionStorage.setItem('crash-test-foyer', s), v) }), v);
  for (const v of ['1e12', '-1e12', '']) { const p = await site.page('labo.html?p=vide#creer'); await p.click('[data-t=exact]'); await p.fill('#la-form [data-f=value]', v); await p.click('#la-ajouter'); await calme(p); await saine(p, 'montant ' + v); }
  // ce que le navigateur a gardé du labo, abîmé ou piégé : ignoré, sans rien casser
  const P = '<img src=x onerror=window.pirate=1>', v = await site.page('labo.html'), version = await v.evaluate(() => REGLAGES.version); await v.fermer();
  const programmes = ['null', '[]', '"x"', 'pas du json', { b: { tva: 1e99, [P]: 5, __proto__x: 1, constructor: 3, isf: 'x' } }, { p: [['lfi', P], ['constructor', 'x'], [null, 3], 'x', 7] }, { l: [{ lever: P, value: 1, start: 2028, ramp: 1 }, { lever: 'tva', value: 1e99, start: 2028, ramp: 1 }, { lever: 'tva', value: 2, start: 1900, ramp: 99 }, null] }];
  const seances = ['null', 'pas du json', { cr: { appro: { level: 9, year: 2029 }, dette: { level: 1, year: 2029, tpi: P }, [P]: { level: 1, year: 2029 } } }, { cr: { ia: { level: 2, year: 1e9, opt: 5 } }, chg: { lfi: { 0: 1e99, 999: 5, x: 3 }, constructor: { 0: 1 } }, aj: { rn: [{ lever: 'tva', value: P }], lfi: 'x' } }];
  await enParallele([...programmes.map(x => ['localStorage', 'crash-test-programme', x]), ...seances.map(x => ['sessionStorage', 'crash-test-labo', typeof x === 'string' ? x : { v: version, ...x }])].flatMap(x => ['labo.html?p=vide#creer', 'labo.html?c=lfi#changer', 'labo.html?c=lfi#crise', 'expliquer.html?c=lfi&essai=crise'].map(u => [u, x])), async ([u, [ou, cle, x]]) => {
    const j = typeof x === 'string' ? x : JSON.stringify(x), p = await site.page(u, { avant: q => q.addInitScript(([ou, cle, j]) => window[ou].setItem(cle, j), [ou, cle, j]) }); await saine(p, u + ' ' + cle + ' ' + j); });
});

test('sécurité : le navigateur bloque le code étranger dans toutes les pages', async () => {
  for (const u of ['index.html', 'comparer.html', 'pour-vous.html', 'expliquer.html', 'labo.html', 'ecole-hopital.html', 'mentions.html']) {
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
  const rev = +await p.inputValue('#rev'), autre = +await p.inputValue('#net2'); assert.ok((await texte(p, '#auj-lignes')).replace(/\s/g, '').includes('travail' + (rev + autre) + '€'), rev);
  const q = await site.page('comparer.html', { avant: sansMemoire }); await q.locator('#cv-l').fill('100'); await q.waitForTimeout(400); await calme(q);
  await q.goto(site.base + 'mentions.html'); await q.goBack(); await calme(q);
  assert.equal(await q.inputValue('#cv-l') === '50', /autant à l'offre qu'à la demande/.test(await texte(q, '#rappel')));
});
