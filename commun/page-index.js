/* Script de la page index.html (l'accueil), à part pour que la page refuse tout code écrit dans le HTML (Content-Security-Policy). */
{
const F = FR, $ = s => document.querySelector(s);
// adresses lisibles : #melenchon, #le-pen… ; la frise des candidats (commun/frise.js) prend le relais une fois un candidat choisi
const lien = (f, id) => FRISE.lien(f, id);
let choisi = null, kPourquoi = 'y', capsule = 'niveau', vueEnt = 'taille';

$('#galerie').innerHTML = F.CANDIDATS.map(c => `<button class="portrait" role="listitem" data-id="${c.id}" aria-label="La France de ${c.prenom} ${c.nom}"><span class="cadre">${F.portrait(c.id, true)}</span><span class="nom"><span class="prenom">${c.prenom} </span>${c.nom}</span><span class="parti">${c.parti}</span></button>`).join('');
$('#galerie').addEventListener('click', e => { const b = e.target.closest('.portrait'); if (b) location.hash = FRISE.slug(b.dataset.id); });

// La page de garde (les portraits) n'a pas de frise ; la fiche d'un candidat l'affiche
function route() {
  const id = FRISE.idDe(location.hash.slice(1));
  // au clavier, le bouton utilisé disparaît avec sa partie de page : le focus passe au titre de la fiche, ou revient au portrait quitté
  const avant = choisi, depuis = document.activeElement, perdu = depuis !== document.body;
  if (!id) { $('#hero').hidden = false; $('#fiche').hidden = true; choisi = null; FRISE.montrer(false); if (avant && perdu) $(`#galerie [data-id="${avant}"]`).focus({ preventScroll: true }); return; }
  const duHero = $('#hero').contains(depuis);
  $('#hero').hidden = true; $('#fiche').hidden = false; FRISE.montrer(true);
  if (id !== choisi) { choisi = id; rendre(); window.scrollTo(0, 0); }
  if (duHero) $('#f-nom').focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);
REGLAGES.quandChange(() => { F.regler(REGLAGES.l, REGLAGES.e); if (choisi) rendre(); });
FRISE.quandChange(id => { if (!id) { route(); window.scrollTo(0, 0); } }); // « Sans changement » : retour aux portraits

function rendre() {
  const c = F.QUI[choisi];
  $('#f-nom').innerHTML = '<small>La France de</small>' + c.prenom + ' ' + c.nom;
  $('#f-titre').textContent = F.titre(choisi);
  const av = F.avertissement(choisi, 2032), ea = $('#f-avert'); ea.hidden = !av;
  if (av) ea.innerHTML = '<b>Hypothèse forte</b>' + av.texte + (av.sans ? ' Sans cette hypothèse, en 2032 : richesse produite ' + F.spct(av.sans.y) + ', chômage ' + F.pct(av.sans.u) + ', dette ' + F.pct(av.sans.debt, 0) + '. Pour retirer cette hypothèse du calcul, allez dans <a href="' + lien('labo.html', choisi) + '#changer">Changer un programme</a>.' : '');
  faits(); boutonsK(); pourquoi(); onglets(); montrer();
  if (!F.pret(choisi)) { const id = choisi; F.preparer(id).then(ok => { if (ok && id === choisi) rendre(); }); } // réglages gardés : l'apport des mesures arrive juste après
  $('#p-expl').href = lien('expliquer.html', choisi) + '#machine';
  ['pour-vous', 'comparer', 'labo', 'ecole-hopital'].forEach(p => document.querySelectorAll('.porte[href^="' + p + '"],.vous[href^="' + p + '"]').forEach(a => a.href = lien(p + '.html', choisi)));
  $('#vous-t').textContent = 'Et pour vous, que changerait le programme de ' + c.prenom + ' ' + c.nom + ' ?';
}
// Les mesures que le candidat n'a pas chiffrées et qui pèsent le plus sur la richesse produite
function estime(id, a) {
  if (!F.pret(id)) return '';
  const l = F.estimees(id, 'y', a, 2); if (!l.length) return '';
  return '<div class="suppose"><b>Ce que le site a estimé lui-même, et qui pèse le plus</b><ul>' + l.map(m => '<li>' + F.court(m.nom, 110).replace(/[^…]$/, '$&.') + ' Sans cette mesure : ' + F.spct(m.sans) + ' de richesse, au lieu de ' + F.spct(F.val(id, 'y', a)) + '.</li>').join('') + '</ul></div>';
}
function faits() {
  const id = choisi, a = 2032, y = F.val(id, 'y', a), by = F.bande(id, 'y', a), ph = F.resume(id, a), b10 = F.groupe(id, 'bas10', a);
  const L = [
    [F.spct(y), 'richesse produite', ph[0].t, 'Fourchette : ' + F.spct(by[0]) + ' à ' + F.spct(by[1]) + ', cas extrêmes compris.', 'pib', F.iconeVal('y', y)],
    [F.pct(F.val(id, 'u', a)), 'chômage', ph[1].t, '', 'chomage', F.iconeVal('u', F.val(id, 'u', a), F.val('ref', 'u', a))],
    [F.pct(F.val(id, 'debt', a), 0), 'dette publique', ph[2].t, ph[2].f, 'dette', F.iconeDette(F.serie(id, 'debt'), F.val('ref', 'debt', a), F.A.indexOf(a))],
    [F.spct(b10), '10 % les plus modestes', ph[3].t, '', 'pa', F.icone('bas10', 'neutre')]
  ];
  $('#f-faits').innerHTML = L.map(l => `<li class="fait"><div class="chiffre">${l[0]}${l[5]}<small><span class="mot" data-g="${l[4]}" tabindex="0">${l[1]}</span></small></div><p>${l[2]}${l[3] ? '<span class="f">' + l[3] + '</span>' : ''}</p></li>`).join('') + '<li class="fait-leg"><p class="suppose">' + F.suppose(id) + '</p>' + estime(id, a) + F.legendeSignes() + '</li>';
}
const KS = [['y', 'Activité'], ['dE', 'Emploi'], ['debt', 'Dette'], ['bas10', 'Plus modestes'], ['haut10', 'Plus aisés']];
function boutonsK() {
  $('#f-k').innerHTML = KS.map(k => `<button aria-pressed="${k[0] === kPourquoi}" data-k="${k[0]}">${k[1]}</button>`).join('');
  $('#f-k').onclick = e => { const b = e.target.closest('button'); if (!b) return; kPourquoi = b.dataset.k; boutonsK(); pourquoi(); };
}
function pourquoi() {
  if (!F.pret(choisi)) { $('#f-raisons').innerHTML = '<p class="ensemble">Calcul en cours avec vos réglages…</p>'; return; }
  const r = F.raisons(choisi, kPourquoi, 2032, 3), P = F.POURQUOI[kPourquoi];
  const max = Math.max.apply(null, r.hausse.concat(r.baisse).map(m => Math.abs(m.v)).concat([1e-6]));
  const lig = (m, col) => `<div class="raison"><span>${F.court(m.nom, 80)}</span><span class="v">${F.fmtApport(kPourquoi, m.v)}</span><span class="barre"><i style="width:${Math.abs(m.v) / max * 100}%;background:${col}"></i></span></div>`;
  let h = '';
  const neutre = F.estNeutre(kPourquoi), ic = d => neutre ? '' : F.icone(kPourquoi, F.signeSens(kPourquoi, d));
  if (neutre) h += '<p class="r-neutre">' + F.icone(kPourquoi, 'neutre') + 'Pas de verdict pour l\'économie : ce qui enrichit ou appauvrit ces ménages dit qui gagne et qui perd.</p>';
  if (r.hausse.length) h += '<h4>' + P.haut + ic(1) + '</h4>' + r.hausse.map(m => lig(m, 'var(--bleu2)')).join('');
  if (r.baisse.length) h += '<h4>' + P.bas + ic(-1) + '</h4>' + r.baisse.map(m => lig(m, 'var(--rouge)')).join('');
  if (Math.abs(r.ensemble) > 0.05) h += '<p class="ensemble">Effet d\'ensemble des mesures, qui se renforcent ou se contrarient : ' + F.fmtApport(kPourquoi, r.ensemble) + '.</p>';
  $('#f-raisons').innerHTML = h;
}
const CAPS = [['niveau', 'Niveau de vie'], ['comptes', 'Comptes publics'], ['entreprises', 'Entreprises'], ['emploi', 'Emploi'], ['apres', 'Et après 2032 ?']];
function onglets() {
  $('#ong').innerHTML = CAPS.map(c => `<button role="tab" aria-selected="${c[0] === capsule}" data-c="${c[0]}">${c[1]}</button>`).join('');
  $('#ong').onclick = e => { const b = e.target.closest('button'); if (!b) return; capsule = b.dataset.c; onglets(); montrer(); };
}
function montrer() {
  const id = choisi, a = 2032, el = $('#capsule'), t = F.A.indexOf(a), R = F.R, nomC = F.QUI[id].nom;
  const top = (k, n) => { if (!F.pret(id)) return 'calcul en cours…'; const r = F.raisons(id, k, a, n || 2); return r.hausse.concat(r.baisse).sort((x, y) => Math.abs(y.v) - Math.abs(x.v)).slice(0, n || 2).map(m => F.court(m.nom, 60) + ' (' + F.fmtApport(k, m.v) + ')').join(' ; '); };
  const ref = k => F.serie('ref', k), s = k => F.serie(id, k);
  if (capsule === 'niveau') {
    const dec = s('dec').map(x => x[t]), b10 = F.groupe(id, 'bas10', a), h10 = F.groupe(id, 'haut10', a), b50 = F.groupe(id, 'bas50', a);
    el.innerHTML = `<div><div class="graphe" id="g1"></div></div><div class="txt"><h4>Qui gagne, qui perd ?${F.icone('dec', 'neutre')}</h4>
      <p>Les ménages sont rangés du plus modeste au plus aisé, puis coupés en dix groupes de même taille, les <span class="mot" data-g="dixieme" tabindex="0">dixièmes</span>. Chaque barre montre l'écart de <span class="mot" data-g="pa" tabindex="0">pouvoir d'achat</span> en 2032 avec une France sans changement.</p>
      <p>Les 10 % les plus modestes : <b>${F.spct(b10)}</b>, soit ${F.seuros(R.menages[0] * dec[0] / 100)} par ménage et par an. La moitié la moins aisée : <b>${F.spct(b50)}</b>. Les 10 % les plus aisés : <b>${F.spct(h10)}</b>, soit ${F.seuros(R.menages[9] * dec[9] / 100)}.</p>
      <p class="note">Ce qui compte le plus pour les plus modestes : ${top('bas10')}. Pour les plus aisés : ${top('haut10')}.</p>
      <p><a class="suite" href="pour-vous.html">Calculer pour votre foyer</a></p></div>`;
    F.dixiemes($('#g1'), dec, { hauteur: 260, euros: R.menages });
  } else if (capsule === 'comptes') {
    const noms = { etat: 'État', ct: 'Collectivités', secu: 'Sécurité sociale' };
    el.innerHTML = `<div><div class="graphe"><h5>Déficit public, en % du PIB</h5><div id="g1"></div></div><div class="graphe"><h5>Dette publique, en % du PIB</h5><div id="g2"></div></div></div>
      <div class="txt"><h4>Les comptes du pays</h4>
      <p>Le <span class="mot" data-g="deficit" tabindex="0">déficit</span> ${Math.abs(s('def')[1] - s('def')[t]) < 0.05 ? `serait de <b>${F.pct(s('def')[t])}</b> en 2032, comme en 2027` : `passerait de ${F.pct(s('def')[1])} en 2027 à <b>${F.pct(s('def')[t])}</b> en 2032`}${F.iconeVal('def', s('def')[t], ref('def')[t])} (${F.pct(ref('def')[t])} sans changement). La <span class="mot" data-g="dette" tabindex="0">dette</span> atteindrait <b>${F.pct(s('debt')[t], 0)}</b>${F.iconeDette(s('debt'), ref('debt')[t], t)} du PIB (${F.pct(ref('debt')[t], 0)}).</p>
      <table class="mini-t"><thead><tr><th>Solde 2032, Md€</th><th>${nomC}</th><th>Sans changement</th></tr></thead><tbody>
      ${['etat', 'ct', 'secu'].map(k => `<tr><td>${noms[k]}</td><td>${F.sgn(F.serie(id, 'sub.' + k + '.solde')[t], 0)}${F.iconeVal('solde', F.serie(id, 'sub.' + k + '.solde')[t], F.serie('ref', 'sub.' + k + '.solde')[t])}</td><td>${F.sgn(F.serie('ref', 'sub.' + k + '.solde')[t], 0)}</td></tr>`).join('')}</tbody></table>
      <p class="note" style="margin-top:12px">Ce qui compte le plus pour la dette : ${top('debt')}.</p></div>`;
    F.courbes($('#g1'), { series: [{ nom: nomC, data: s('def'), role: 'focus' }, { nom: 'Sans changement', data: ref('def'), role: 'ref' }], bande: F.prog(id).bande.def, unite: '%', hauteur: 190, a: 2032 });
    F.courbes($('#g2'), { series: [{ nom: nomC, data: s('debt'), role: 'focus' }, { nom: 'Sans changement', data: ref('debt'), role: 'ref' }], bande: F.prog(id).bande.debt, unite: '%', dec: 0, hauteur: 190, a: 2032 });
  } else if (capsule === 'entreprises') {
    const T = R.tailles, sz = k => F.serie(id, 'size.' + k + '.va')[t], mg = k => F.serie(id, 'size.' + k + '.margin')[t], mgR = k => F.serie('ref', 'size.' + k + '.margin')[t];
    const secs = R.secteurs.filter(x => x.id !== 'nonmar').map(x => ({ id: x.id, nom: F.secNom(x), v: F.serie(id, 'sec.' + x.id + '.va')[t] })).sort((p, q) => q.v - p.v);
    el.innerHTML = `<div><div class="graphe"><div class="vue-ent" role="group" aria-label="Découpage"><button type="button" data-v="taille" aria-pressed="${vueEnt === 'taille'}">Par taille</button><button type="button" data-v="secteur" aria-pressed="${vueEnt === 'secteur'}">Par secteur</button></div>
      <h5>Activité en 2032, écart en %, ${vueEnt === 'taille' ? "par taille d'entreprise" : 'par secteur'}</h5><div id="g1"></div><p class="note-ent">${F.icone('va', 'bon')}À droite de zéro, plus d'activité qu'une France sans changement : bon signe pour l'économie.</p>${vueEnt === 'secteur' ? `<p class="note-ent">Les secteurs qui exportent beaucoup réagissent différemment aux prix : le luxe et l'aéronautique, vendus sur leur marque ou leur technologie, y sont peu sensibles ; l'agriculture et l'énergie, vendues aux prix mondiaux, beaucoup plus.</p>` : ''}</div></div>
      <div class="txt"><h4>Les entreprises</h4>
      <p>Le <span class="mot" data-g="marge" tabindex="0">taux de marge</span> des entreprises serait de <b>${F.pct(F.val(id, 'margin', a))}</b> en 2032 (${F.pct(F.val('ref', 'margin', a))} sans changement) ; la <span class="mot" data-g="salaires" tabindex="0">part des salaires</span>, de ${F.pct(F.val(id, 'wsh', a))} (${F.pct(F.val('ref', 'wsh', a))}).${F.icone('wsh', 'neutre')}</p>
      <table class="mini-t"><thead><tr><th>Taux de marge 2032</th><th>${nomC}</th><th>Sans changement</th></tr></thead><tbody>
      ${T.map(x => `<tr><td>${x.nom}</td><td>${F.pct(mg(x.id))}</td><td>${F.pct(mgR(x.id))}</td></tr>`).join('')}</tbody></table>
      <p class="note" style="margin-top:12px">TPE : moins de 10 salariés. PME : de 10 à 249. ETI : de 250 à 4 999. La marge des TPE baisse dans les dix programmes, parfois très peu : les uns augmentent les salaires ou réduisent le temps de travail, les autres suppriment des aides aux entreprises ou freinent les achats des ménages. Les TPE emploient plus de personnes au SMIC que les grandes entreprises, et gagnent moins aux baisses d'impôts de production.</p></div>`;
    if (vueEnt === 'taille') F.fourchettes($('#g1'), T.map(x => ({ id: x.id, nom: x.nom, v: sz(x.id) })), { ref: 0, unite: '%', signe: true });
    else F.fourchettes($('#g1'), secs, { ref: 0, unite: '%', signe: true, ligne: 26 });
    el.querySelector('.vue-ent').onclick = e => { const b = e.target.closest('button'); if (!b) return; vueEnt = b.dataset.v; montrer(); };
  } else if (capsule === 'emploi') {
    const secs = R.secteurs.map(x => ({ nom: F.secNom(x), v: F.serie(id, 'sec.' + x.id + '.emp')[t] })).filter(x => Math.abs(x.v) >= 5).sort((p, q) => Math.abs(q.v) - Math.abs(p.v)).slice(0, 6).sort((p, q) => q.v - p.v);
    const fE = v => (v > 0 ? '+' : '−') + F.milliers(v);
    el.innerHTML = `<div><div class="graphe"><h5>Taux de chômage, en %${F.iconeVal('u', s('u')[t], ref('u')[t])}</h5><div id="g1"></div></div></div>
      <div class="txt"><h4>Le travail</h4><p>${F.resume(id, a)[1].t}</p>
      <table class="mini-t"><thead><tr><th>Secteurs qui bougent le plus</th><th>Emplois en 2032</th></tr></thead><tbody>
      ${secs.map(x => `<tr><td>${x.nom}</td><td>${fE(x.v)}${F.iconeVal('emp', x.v)}</td></tr>`).join('')}</tbody></table>
      <p class="note" style="margin-top:12px">Ce qui compte le plus pour l'emploi : ${top('dE')}.</p></div>`;
    F.courbes($('#g1'), { series: [{ nom: nomC, data: s('u'), role: 'focus' }, { nom: 'Sans changement', data: ref('u'), role: 'ref' }], bande: F.prog(id).bande.u, unite: '%', hauteur: 260 });
  } else {
    const b = F.prog(id).bande.y;
    el.innerHTML = `<div><div class="graphe"><h5>Richesse produite, écart en % avec une France sans changement${F.iconeVal('y', s('y')[t])}</h5><div id="g1"></div></div></div>
      <div class="txt"><h4>Et après 2032 ?</h4>
      <p>Au-delà du mandat, personne ne sait vraiment. Le modèle propose deux lectures : une économie tirée par l'offre (ce que les entreprises peuvent produire) et une économie tirée par la demande (ce que les ménages, l'État et l'étranger achètent).</p>
      <p>La zone colorée croise ces lectures avec des mesures qui marchent plus ou moins bien : à ses deux bords, tout va dans le même sens. Après 2032, le graphique passe en pointillés : c'est une tendance, pas une prévision. Les mesures durables restent en place ; les mesures exceptionnelles, comme un plan d'investissement, ne sont pas reconduites. En 2037, la <span class="mot" data-g="fourchette" tabindex="0">fourchette</span> irait de <b>${F.spct(b[F.A.indexOf(2037)][0])}</b> à <b>${F.spct(b[F.A.indexOf(2037)][1])}</b>.</p>
      <p><a class="suite" href="${lien('expliquer.html', id)}#machine">Comprendre comment le modèle calcule</a></p></div>`;
    F.courbes($('#g1'), { series: [{ nom: nomC, data: s('y'), role: 'focus' }, { nom: 'Sans changement', data: ref('y'), role: 'ref' }], bande: b, unite: '%', hauteur: 280, zero: true, signe: true });
  }
}
route();
}
