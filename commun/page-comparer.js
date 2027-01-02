/* Script de la page comparer.html (« Comparer »), à part pour que la page refuse tout code écrit dans le HTML (Content-Security-Policy). */
{
const F = FR, $ = s => document.querySelector(s);
let an = 2032, q = 'emploi', choisi = FRISE.choisi, alpha = false; // choisi : le candidat de la frise, mis en avant partout sur la page
// dir : +1 si plus haut répond mieux à la question, -1 si plus bas, 0 si la question n'a pas de sens favorable
const Q = [
  { id: 'emploi', k: 'dE', titre: "Qui crée le plus d'emplois ?", court: 'Emplois', sous: 'emplois en plus ou en moins', dir: 1, unite: 'milliers', ecart: true, fmt: v => Math.abs(v) < 5 ? '0' : (v >= 0 ? '+' : '−') + F.milliers(v), def: "Nombre d'emplois en plus ou en moins qu'une France sans changement, en milliers. Il dépend de l'activité, mais aussi du nombre de personnes qui travaillent ou cherchent un emploi : retraite, immigration, temps de travail." },
  { id: 'modestes', k: 'bas10', titre: "Qui améliore le plus le pouvoir d'achat des plus modestes ?", court: '10 % les plus modestes', sous: '10 % les plus modestes', dir: 1, unite: '%', signe: true, ecart: true, grp: true, def: "Écart de pouvoir d'achat des 10 % de ménages les plus modestes avec une France sans changement." },
  { id: 'moitie', k: 'bas50', titre: 'Et pour la moitié des ménages la moins aisée ?', court: 'Moitié la moins aisée', sous: 'la moitié la moins aisée', dir: 1, unite: '%', signe: true, ecart: true, grp: true, def: "Écart de pouvoir d'achat de la moitié des ménages la moins aisée, des plus modestes jusqu'au revenu médian." },
  { id: 'aises', k: 'haut10', titre: 'Et pour les 10 % les plus aisés ?', court: '10 % les plus aisés', sous: '10 % les plus aisés', dir: 1, unite: '%', signe: true, ecart: true, grp: true, def: "Écart de pouvoir d'achat des 10 % de ménages les plus aisés." },
  { id: 'croissance', k: 'y', titre: "Qui fait le plus grandir l'économie ?", court: 'Richesse produite', sous: 'écart de PIB', dir: 1, unite: '%', signe: true, ecart: true, def: "Richesse produite en plus ou en moins qu'une France sans changement : le PIB, en volume." },
  { id: 'deficit', k: 'def', titre: 'Qui réduit le plus le déficit ?', court: 'Déficit public', sous: '% du PIB', dir: -1, unite: '%', def: "Ce que l'État, les collectivités et la Sécurité sociale dépensent de plus qu'ils n'encaissent, en % du PIB. La règle européenne vise moins de 3 %." },
  { id: 'dette', k: 'debt', titre: 'Qui fait le plus baisser la dette ?', court: 'Dette publique', sous: '% du PIB', dir: -1, unite: '%', dec: 0, def: "Dette des administrations, en % de la richesse produite en un an." },
  { id: 'prix', k: 'infl', titre: 'Qui fait le moins monter les prix ?', court: 'Inflation', sous: '% sur un an', dir: -1, unite: '%', def: "Hausse des prix sur l'année. Une inflation plus forte rogne le pouvoir d'achat mais allège le poids de la dette." },
  { id: 'partage', k: 'wsh', titre: 'Comment se partage la richesse créée par les entreprises ?', court: 'Part des salaires', sous: '% de la valeur ajoutée', dir: 0, unite: '%', def: "Part de la valeur ajoutée des entreprises versée en salaires. Le reste va aux marges (investissement, dividendes) et aux impôts sur la production. Pas de bonne réponse : c'est un choix de partage." }
];
const QQ = {}; Q.forEach(x => QQ[x.id] = x);
const ids = F.CANDIDATS.map(c => c.id);
const nom = i => F.nomComplet(i);
// toute la page suit les deux curseurs : séries interpolées, fourchette complète (toutes les combinaisons)
const serieQ = (x, i) => i !== 'ref' ? VIVANT.serie(i, x.k) : x.grp || x.ecart ? F.A.map(() => 0) : F.serie('ref', x.k);
const bandeQ = (x, i) => VIVANT.bande(i, x.k)[F.A.indexOf(an)];
const v = (x, i, a) => serieQ(x, i)[F.A.indexOf(a || an)];
const refV = x => v(x, 'ref');
const dec = x => x.k === 'dE' ? 0 : (x.dec === undefined ? 1 : x.dec);
const fv = (x, val) => x.fmt ? x.fmt(val) : (x.signe ? F.sgn : F.fmt)(val, dec(x)) + F.NB + x.unite;
const meilleur = x => { if (!x.dir) return null; let b = null; ids.forEach(i => { if (b === null || x.dir * (v(x, i) - v(x, b)) > 0) b = i; }); return b; };
const rang = (x, i) => ids.slice().sort((a, b) => x.dir * (v(x, b) - v(x, a))).indexOf(i);

$('#annees').innerHTML = [2030, 2032].map(a => `<button data-a="${a}" aria-pressed="${a === an}">${a}</button>`).join('');
const majApres = () => { $('#apres').checked = an === 2037; $('#apres-n').hidden = an !== 2037; document.querySelectorAll('#annees button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.a === an)); };
$('#annees').onclick = e => { const b = e.target.closest('button'); if (!b) return; an = +b.dataset.a; majApres(); tout(); };
$('#apres').onchange = e => { an = e.target.checked ? 2037 : 2032; majApres(); tout(); };
$('#questions').innerHTML = Q.map(x => `<li><button data-q="${x.id}">${x.titre}<small>${x.sous}</small></button></li>`).join('');
$('#questions').onclick = e => { const b = e.target.closest('button'); if (!b) return; q = b.dataset.q; tout(); };

function reponse() {
  const x = QQ[q], items = ids.map(i => { const b = bandeQ(x, i); return { id: i, nom: nom(i), v: v(x, i), lo: b[0], hi: b[1] }; });
  if (!alpha) items.sort((a, b) => (x.dir || 1) * (b.v - a.v));
  const best = meilleur(x);
  let ctr;
  if (best) {
    let pire = null; Q.filter(y => y.dir && y.id !== x.id && y.id !== 'aises').forEach(y => { const r = rang(y, best); if (!pire || r > pire.r) pire = { y, r }; });
    const b = bandeQ(x, best);
    ctr = `<div><h3>En tête en ${an}${an === 2037 ? ' (tendance)' : ''} : ${nom(best)}</h3><p>${fv(x, v(x, best))} avec vos réglages. Sa fourchette complète va de ${fv(x, b[0])} à ${fv(x, b[1])}.</p></div>
      <div><h3>En contrepartie</h3><p>${pire.r >= 2 ? `Sur « ${pire.y.court.toLowerCase()} », ce programme se classe ${pire.r + 1}<sup>e</sup> sur ${ids.length} : ${fv(pire.y, v(pire.y, best))}.` : 'Ce programme se classe dans les deux premiers sur toutes les autres questions.'}</p></div>`;
  } else ctr = `<div><h3>Pas de classement</h3><p>Cette question n'a pas de bonne réponse en soi : elle décrit un choix. Comparez chaque programme à la France sans changement (${fv(x, refV(x))}).</p></div>`;
  const vdQ = F.estNeutre(x.k) ? `<p class="vd-q">${F.icone(x.k, 'neutre')}Pas de verdict pour l'économie : ${x.grp ? "cette question dit qui gagne et qui perd." : "c'est un choix de partage."}</p>` : '';
  $('#reponse').innerHTML = `<h2>${x.titre}</h2><p class="def">${x.def}</p>${vdQ}
    <h3 class="sec">En ${an}</h3>
    <div class="tri"><div class="lecture"><span><i class="pt"></i>avec vos réglages</span><span><i class="bd"></i>fourchette complète, tous réglages confondus</span><span><i class="rf"></i>France sans changement</span></div>
    <button id="alpha">${alpha ? 'Classer par résultat' : 'Ordre alphabétique'}</button></div>
    <div id="g-an"></div>${x.id === 'dette' && F.notePrets() ? '<p class="sec-l">' + F.notePrets() + '</p>' : ''}
    <h3 class="sec">De 2027 à ${an === 2037 ? '2037' : '2032'}</h3><p class="sec-l">${choisi ? 'En couleur, la trajectoire de <b>' + nom(choisi) + '</b> et sa fourchette ; les autres candidats en gris.' : 'Choisissez un candidat en haut de page, ou touchez une ligne du classement, pour suivre sa trajectoire et sa fourchette.'}</p>
    <div id="g-tr"></div>
    <div class="verdict">${ctr}</div><div id="detail"></div>`;
  F.fourchettes($('#g-an'), items, { ref: refV(x), unite: x.unite === 'milliers' ? 'milliers' : x.unite, dec: dec(x), signe: !!x.signe || x.k === 'dE', focus: choisi, ligne: 40, libelle: 'Avec vos réglages', clic: i => FRISE.choisir(i) });
  // trajectoires : tous les candidats en gris, celui qu'on suit en bleu avec sa fourchette
  const series = ids.filter(i => i !== choisi).map(i => ({ nom: F.QUI[i].nom, data: serieQ(x, i), role: 'autre' }));
  if (choisi) series.push({ nom: F.QUI[choisi].nom, data: serieQ(x, choisi), role: 'focus' });
  series.push({ nom: 'Sans changement', data: serieQ(x, 'ref'), role: 'ref' });
  F.courbes($('#g-tr'), { series, bande: choisi ? VIVANT.bande(choisi, x.k) : null, cadre: VIVANT.cadre(x.k, 2027, an === 2037 ? 2037 : 2032), de: 2027, a: an === 2037 ? 2037 : 2032, unite: x.unite === 'milliers' ? 'milliers' : x.unite, dec: dec(x), hauteur: 280, zero: !!x.ecart, signe: !!x.ecart });
  $('#alpha').onclick = () => { alpha = !alpha; reponse(); };
  if (choisi || echec) detail();
}
// Pourquoi ce résultat : aux réglages du milieu, c'est précalculé ; sinon le moteur se charge et calcule l'apport de chaque mesure
let moteur = null;
const charger = () => moteur || (moteur = ['moteur', 'programmes', 'calcul'].reduce((p, f) => p.then(() => new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'commun/' + f + '.js' + REGLAGES.version; s.onload = ok; s.onerror = non; document.head.appendChild(s); })), Promise.resolve()));
let demande = 0, echec = false;
async function preciser() {
  const { l, e } = VIVANT.etat(), n = ++demande; echec = false;
  if (l !== 0.5 || e !== 0) { try { await charger(); } catch (x) { if (n === demande) { echec = true; moteur = null; tout(); } return; } if (n !== demande) return; }
  F.regler(l, e); VIVANT.figer(); tout();
}
function detail() {
  const z = $('#detail'), id = choisi;
  if (echec) { // moteur introuvable : les courbes restent, sans le détail par mesure
    z.innerHTML = '<div class="detail"><p><b>Détail impossible avec vos réglages</b> : le modèle ne s\'est pas chargé.</p><button type="button">Réessayer</button></div>'; z.querySelector('button').onclick = async () => { await preciser(); const d = $('#detail'); d.tabIndex = -1; (echec ? d.querySelector('button') : d).focus({ preventScroll: true }); }; return; }
  if (VIVANT.juste() && F.pret(id)) { ecrireDetail(); return; }
  z.innerHTML = `<div class="detail"><h3>Pourquoi ${nom(id)} arrive là en ${an}</h3><p>Calcul en cours avec vos réglages…</p></div>`;
  if (VIVANT.juste()) { const n = demande; F.preparer(id).then(ok => { if (ok && n === demande && id === choisi) ecrireDetail(); }); }
}
function ecrireDetail() {
  const x = QQ[q], k = x.k, P = F.POURQUOI[k] || { haut: 'Ce qui le fait monter', bas: 'Ce qui le fait baisser' };
  const a2 = F.R.anneesApport.indexOf(an) >= 0 ? an : 2032, r = F.raisons(choisi, k, a2, 3), est = F.estimees(choisi, k, a2, 2).filter(m => fv(x, m.sans) !== fv(x, v(x, choisi, a2)));
  const li = l => l.map(m => `<li>${F.court(m.nom, 90)} : <b>${F.fmtApport(k, m.v)}</b></li>`).join('');
  const ic = d => { const vd = F.signeSens(k, d); return vd === 'neutre' ? '' : F.icone(k, vd); };
  $('#detail').innerHTML = `<div class="detail"><h3>Pourquoi ${nom(choisi)} arrive là en ${an}</h3>
    ${r.hausse.length ? '<p><b>' + P.haut + '</b>' + ic(1) + '</p><ul>' + li(r.hausse) + '</ul>' : ''}${r.baisse.length ? '<p><b>' + P.bas + '</b>' + ic(-1) + '</p><ul>' + li(r.baisse) + '</ul>' : ''}
    ${est.length ? '<p><b>Ce que le site a estimé lui-même, et qui pèse le plus sur ce chiffre</b></p><ul>' + est.map(m => `<li>${F.court(m.nom, 110)}. Sans cette mesure : <b>${fv(x, m.sans)}</b> au lieu de ${fv(x, v(x, choisi, a2))}</li>`).join('') + '</ul>' : ''}
    <p class="ast">Chaque mesure est retirée à tour de rôle du programme ; la différence est son apport, avec vos réglages. <a href="${FRISE.lien('labo.html', choisi)}#changer">Modifier ce programme</a></p></div>`;
}
function tableau() {
  const cl = i => choisi ? (i === choisi ? ' choisi' : ' retrait') : '';
  $('#tableau').classList.toggle('avec-choix', !!choisi);
  let h = '<thead><tr><th>Question</th>' + ids.map(i => `<th class="${cl(i)}"><span class="m">${F.portrait(i)}</span>${F.QUI[i].nom}</th>`).join('') + '<th>Sans changement</th></tr></thead><tbody>';
  Q.forEach(x => { const best = meilleur(x);
    const neutre = F.estNeutre(x.k);
    h += `<tr><th scope="row">${x.court}${neutre ? F.icone(x.k, 'neutre') : ''}</th>` + ids.map(i => { const vd = neutre ? null : x.k === 'debt' ? F.signeDette(serieQ(x, i), refV(x), F.A.indexOf(an)) : F.signe(x.k, v(x, i), refV(x));
      return `<td class="${i === best ? 'tete' : ''}${cl(i)}"><button data-q="${x.id}" data-i="${i}" aria-label="${x.court}, ${nom(i)} : ${fv(x, v(x, i))}${vd ? ', ' + F.VERDICTS[vd].toLowerCase() : ''}">${fv(x, v(x, i))}${F.icone(x.k, vd, { span: true })}</button></td>`; }).join('') + `<td class="ref">${fv(x, refV(x))}</td></tr>`; });
  $('#tableau').innerHTML = h + '</tbody>';
}
$('#tableau').onclick = e => { const b = e.target.closest('button'); if (!b) return; q = b.dataset.q; if (b.dataset.i !== choisi) FRISE.choisir(b.dataset.i, { silence: true }); choisi = b.dataset.i; tout(); VIVANT.marquer(); $('#reponse').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
function tout() { $('#rappel').textContent = VIVANT.reglages(); document.querySelectorAll('#questions button').forEach(b => b.setAttribute('aria-current', b.dataset.q === q)); reponse(); tableau(); $('#l-prog').href = FRISE.lien('labo.html', choisi) + '#changer'; $('#l-eh').href = FRISE.lien('ecole-hopital.html', choisi); $('#l-prog').textContent = choisi ? 'Changer le programme de ' + F.QUI[choisi].nom : 'Changer un programme'; FILM.maj(); }
$('#leg-t').innerHTML = F.legendeSignes();
FRISE.quandChange(id => { choisi = id; tout(); VIVANT.marquer(); });
$('#changer').onclick = e => { e.preventDefault(); $('.desaccord').scrollIntoView({ behavior: 'smooth' }); $('#cv-l').focus({ preventScroll: true }); };
VIVANT.monter($('#cv'), { choisi: () => choisi, choisir: id => FRISE.choisir(id), change: () => { tout(); preciser(); }, indicateurs: [
  { k: 'y', bouton: 'Richesse', titre: 'Richesse produite (PIB)', sous: ": écart avec une France où rien ne change, en %", ecart: true, dec: 1 },
  { k: 'dE', bouton: 'Emplois', titre: 'Emplois', sous: ": en plus ou en moins qu'une France où rien ne change", ecart: true, dec: 0 },
  { k: 'infl', bouton: 'Inflation', titre: 'Inflation', sous: ': hausse des prix sur un an, en %', dec: 1 },
  { k: 'def', bouton: 'Déficit', titre: 'Déficit public', sous: ': en % du PIB (plus la courbe est haute, plus il se creuse)', dec: 1 },
  { k: 'debt', bouton: 'Dette', titre: 'Dette publique', sous: ': en % du PIB', dec: 0 }
] });
if (REGLAGES.actif) tout(); // en attendant le modèle ; au milieu, preciser() dessine la page tout de suite
preciser();
}
