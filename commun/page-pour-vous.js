/* Script de la page pour-vous.html (« Pour vous »), à part pour que la page refuse tout code écrit dans le HTML (Content-Security-Policy).
   Le visiteur décrit sa situation ; commun/foyer.js calcule son budget avec la loi de janvier 2027, commun/foyer-mesures.js avec les règles de chaque candidat.
   Les réponses restent dans l'onglet du navigateur (sessionStorage) : rien n'est envoyé. */
{
const F = FR, M = FOYER_MESURES, $ = s => document.querySelector(s), AN = 2032, CLE = 'crash-test-foyer', NB = F.NB;
const eur = x => F.fmt(Math.round(x), 0) + NB + '€', seur = x => F.sgn(Math.round(x), 0) + NB + '€';
const pluriel = (n, s, p) => n + ' ' + (n > 1 ? p : s), de = id => /^[AEÉIOU]/.test(F.QUI[id].prenom) ? 'd\'' : 'de ';

/* ---------- Questions ---------- */
const SIT = [['prive', 'Salarié du privé'], ['public', 'Agent public'], ['indep', 'Indépendant'], ['chomage', 'Au chômage indemnisé'], ['sans', 'Sans emploi, ou au RSA'], ['etudiant', 'Étudiant'], ['retraite', 'À la retraite'], ['aah', 'Allocation handicap']];
const MONTANT = { // libellé et aide de la troisième question, selon la situation
  prive: ['Votre salaire net par mois', 'La ligne « net à payer avant impôt sur le revenu » de votre fiche de paie.'],
  public: ['Votre salaire net par mois', 'Primes comprises, avant l\'impôt sur le revenu.'],
  indep: ['Votre revenu net par mois', 'Ce qui vous reste après charges et cotisations, avant l\'impôt sur le revenu.'],
  chomage: ['Votre allocation chômage par mois', 'Avant l\'impôt sur le revenu.'],
  etudiant: ['Ce que vous gagnez en travaillant, par mois', 'Mettez 0 si vous ne travaillez pas. La bourse se renseigne plus bas, dans « Affiner mon calcul ».'],
  retraite: ['Votre pension nette par mois', 'Retraite de base et complémentaire, avant l\'impôt sur le revenu.']
};
const TEMPS = [[1, 'Temps plein'], [0.8, 'Quatre cinquièmes'], [0.5, 'Mi-temps'], [0.3, 'Moins d\'un mi-temps']], salarie = s => s === 'prive' || s === 'public', actif = s => salarie(s) || s === 'indep';
// [clé, type, libellé, unité ou choix, à afficher si…, précision]
const GROUPES = [
  ['Votre travail', [
    ['quotite', 'liste', 'Votre temps de travail', TEMPS, s => salarie(s.sit)],
    ['quotite2', 'liste', 'Temps de travail de l\'autre personne', TEMPS, s => s.couple && salarie(s.sit2)],
    ['debut', 'nombre', 'Âge de votre premier emploi', 'ans', s => s.sit !== 'retraite', 'Il sert à calculer votre âge de départ.'],
    ['trous', 'nombre', 'Années sans cotiser depuis', 'ans', s => s.sit !== 'retraite' && s.sit !== 'etudiant', 'Le chômage indemnisé et les congés maternité comptent comme cotisés.'],
    ['grande', 'liste', 'Votre entreprise compte', [['', 'Je ne sais pas'], ['oui', '50 salariés ou plus'], ['non', 'moins de 50 salariés']], s => s.sit === 'prive'],
    ['hsup', 'nombre', 'Heures supplémentaires par mois', 'heures', s => s.sit === 'prive'],
    ['prof', 'coche', 'Je suis enseignant', '', s => s.sit === 'public'],
    ['penible', 'coche', 'Je travaille de nuit, ou mon travail est pénible', '', s => salarie(s.sit)]]],
  ['Votre retraite', [
    ['trous', 'nombre', 'Années qui manquent à votre carrière', 'ans', s => s.sit === 'retraite'],
    ['trois', 'liste', 'Avez-vous eu trois enfants ou plus ?', [['', 'Non'], ['mere', 'Oui, je suis leur mère'], ['pere', 'Oui, je suis leur père']], s => s.sit === 'retraite'],
    ['veuf', 'coche', 'Je suis veuf ou veuve', '', s => s.sit === 'retraite' && !s.couple],
    ['benevole', 'coche', 'Je suis bénévole dans une association', '', s => s.sit === 'retraite']]],
  ['Vos études', [
    ['bourse', 'liste', 'Votre bourse', [['', 'Pas de bourse'], ['0', 'Échelon 0 bis'], ['1', 'Échelon 1'], ['2', 'Échelon 2'], ['3', 'Échelon 3'], ['4', 'Échelon 4'], ['5', 'Échelon 5'], ['6', 'Échelon 6'], ['7', 'Échelon 7']], s => s.sit === 'etudiant']]],
  ['Votre déclaration d\'impôts', [
    ['rattache', 'coche', 'Je suis encore sur la déclaration d\'impôts de mes parents', '', s => s.age < 25 && !s.couple && !s.enfants.length]]],
  ['Vos factures et vos déplacements', [
    ['elec', 'nombre', 'Électricité par mois', '€', () => true, 'Vide : le site l\'estime.'],
    ['gaz', 'nombre', 'Gaz par mois', '€', () => true],
    ['moteur', 'liste', 'Votre voiture', [['essence', 'Essence'], ['gazole', 'Gazole'], ['elec', 'Électrique'], ['aucun', 'Pas de voiture']], () => true],
    ['km', 'nombre', 'Kilomètres par an, pour tout le foyer', 'km', s => s.moteur === 'essence' || s.moteur === 'gazole', 'Vide : le site l\'estime.'],
    ['transport', 'nombre', 'Transports en commun par mois', '€', () => true, 'Ce que vous payez, aide de l\'employeur déduite.']]],
  ['Vos impôts', [
    ['domicile', 'nombre', 'Emploi à domicile, par an', '€', () => true, 'Ménage, garde, aide à domicile.'],
    ['garde', 'nombre', 'Garde hors de la maison, par an', '€', s => s.enfants.some(e => e < 6), 'Crèche ou assistante maternelle.'],
    ['dons', 'nombre', 'Dons aux associations, par an', '€', () => true]]],
  ['Votre patrimoine', [
    ['logement', 'nombre', 'Valeur de votre logement', '€', s => s.loge === 'proprio'],
    ['immo', 'nombre', 'Autres biens immobiliers', '€', () => true],
    ['epargne', 'nombre', 'Épargne et placements', '€', () => true],
    ['revcap', 'nombre', 'Intérêts et dividendes imposables, par an', '€', () => true, 'Sans le livret A ni le LDD.'],
    ['interets', 'nombre', 'dont intérêts', '€', s => s.revcap > 0, 'Le reste est compté comme des dividendes.'],
    ['loyers', 'nombre', 'Loyers que vous touchez, par an', '€', () => true]]],
  ['Votre nationalité', [
    ['nation', 'liste', 'Vous êtes', [['', 'français'], ['dix', 'étranger, en France depuis plus de dix ans'], ['cinq', 'étranger, en France depuis cinq à dix ans'], ['nouveau', 'étranger, en France depuis moins de cinq ans']], () => true, 'Quatre programmes réservent des aides selon ce critère. Hors Union européenne, la loi demande déjà cinq ans de séjour pour le RSA et la prime d\'activité.']]]
];
const NOMBRES = { age: [16, 100], net: [0, 60000], net2: [0, 60000], loyer: [0, 9000], debut: [14, 45], trous: [0, 45], hsup: [0, 80], transport: [0, 900], km: [0, 120000], elec: [0, 1500], gaz: [0, 1500], logement: [0, 3e7], immo: [0, 1e8], epargne: [0, 1e9], revcap: [0, 2e7], interets: [0, 2e7], loyers: [0, 2e7], domicile: [0, 1e5], garde: [0, 1e5], dons: [0, 1e6] };
const VIDES = ['km', 'elec', 'gaz']; // laissés vides, ils sont estimés
const LISTES = { sit: SIT, sit2: SIT, loge: [['locataire', 'Locataire'], ['proprio', 'Propriétaire'], ['gratuit', 'Logé gratuitement']], zone: [[1], [2], [3]], secteur: [['']].concat(F.R.secteurs.map(s => [s.id])) };
GROUPES.forEach(g => g[1].forEach(c => { if (c[1] === 'liste') LISTES[c[0]] = c[3]; }));
const COCHES = ['couple', 'prof', 'penible', 'veuf', 'benevole', 'rattache'];
const VIERGE = { sit: 'prive', age: 32, net: 2200, couple: false, sit2: 'prive', net2: 1800, enfants: [], loge: 'locataire', loyer: 700, zone: 2, quotite: 1, quotite2: 1, debut: 21, trous: 0, grande: '', hsup: 0, prof: false, penible: false, trois: '', veuf: false, benevole: false,
  bourse: '', rattache: true, elec: null, gaz: null, moteur: 'essence', km: null, transport: 0, domicile: 0, garde: 0, dons: 0, logement: 0, immo: 0, epargne: 0, revcap: 0, interets: 0, loyers: 0, nation: '', secteur: '' };
const EXEMPLES = [
  { nom: 'Étudiante boursière, petit boulot', mois: 450, sit: 'etudiant', age: 20, net: 450, loyer: 420, bourse: '4', moteur: 'aucun', transport: 30 },
  { nom: 'Couple sans enfant', mois: 4000, sit: 'prive', age: 32, net: 2200, couple: true, sit2: 'prive', net2: 1800, loyer: 850 },
  { nom: 'Aide-soignante, seule avec un enfant', mois: 1900, sit: 'public', age: 38, net: 1900, enfants: [8], loyer: 620 },
  { nom: 'Employé au SMIC, seul', mois: 1502, sit: 'prive', age: 29, net: 1502, loyer: 520 },
  { nom: 'Couple, deux enfants, un salaire et demi', mois: 3400, sit: 'prive', age: 41, net: 2300, couple: true, sit2: 'prive', net2: 1100, quotite2: 0.5, enfants: [10, 6], loyer: 780 },
  { nom: 'Artisan, en couple, un enfant', mois: 3600, sit: 'indep', age: 47, net: 2000, couple: true, sit2: 'public', net2: 1600, enfants: [13], loge: 'proprio', logement: 210000, zone: 3 },
  { nom: 'Couple de cadres, deux enfants', mois: 8200, sit: 'prive', age: 45, net: 4700, couple: true, sit2: 'prive', net2: 3500, enfants: [15, 12], loge: 'proprio', logement: 620000, zone: 1, epargne: 90000, grande: 'oui' },
  { nom: 'Au chômage à 56 ans', mois: 1300, sit: 'chomage', age: 56, net: 1300, loyer: 560 },
  { nom: 'Couple de retraités', mois: 3300, sit: 'retraite', age: 71, net: 1900, couple: true, sit2: 'retraite', net2: 1400, loge: 'proprio', logement: 220000, zone: 3 }
];
const copie = x => { const o = Object.assign({}, VIERGE, x); o.enfants = (x.enfants || []).slice(); delete o.nom; delete o.mois; return o; };
// Réponses gardées dans l'onglet : on ne reprend que des valeurs attendues
function lire() {
  let o; try { o = JSON.parse(sessionStorage.getItem(CLE)); } catch (e) { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const s = copie({}), a = k => Object.prototype.hasOwnProperty.call(o, k);
  Object.keys(NOMBRES).forEach(k => { if (a(k) && typeof o[k] === 'number' && o[k] >= NOMBRES[k][0] && o[k] <= NOMBRES[k][1]) s[k] = o[k]; });
  Object.keys(LISTES).forEach(k => { if (a(k) && LISTES[k].some(x => x[0] === o[k])) s[k] = o[k]; });
  COCHES.forEach(k => { if (a(k) && typeof o[k] === 'boolean') s[k] = o[k]; });
  if (Array.isArray(o.enfants)) s.enfants = o.enfants.filter(e => Number.isInteger(e) && e >= 0 && e <= 20).slice(0, 8);
  return s;
}
const CLE_EX = 'crash-test-exemple', garder = () => { try { if (exemple < 0) { sessionStorage.setItem(CLE, JSON.stringify(st)); sessionStorage.removeItem(CLE_EX); } else sessionStorage.setItem(CLE_EX, exemple); } catch (e) { /* navigation privée : tant pis */ } };
// mien : les réponses du visiteur, gardées pendant qu'il regarde un exemple
const exGarde = () => { try { const i = sessionStorage.getItem(CLE_EX); return i !== null && /^\d$/.test(i) && EXEMPLES[+i] ? +i : null; } catch (e) { return null; } };
let mien = lire(), exemple = exGarde() !== null ? exGarde() : mien ? -1 : 1, st = exemple < 0 ? copie(mien) : copie(EXEMPLES[exemple]), sansFlou = false, ouvert = FRISE.choisi;

/* ---------- Formulaire ---------- */
const AGE_ENFANT = e => e === 0 ? 'moins d\'un an' : pluriel(e, 'an', 'ans');
$('#personas').innerHTML = '<button type="button" data-i="-1">Mes réponses<small>revenir à ma situation</small></button>' + EXEMPLES.map((p, i) => `<button type="button" data-i="${i}">${p.nom}<small>${eur(p.mois)} par mois</small></button>`).join('');
$('#q-sit').innerHTML = SIT.map(s => `<button type="button" data-k="sit" data-v="${s[0]}">${s[1]}</button>`).join('');
$('#sit2').innerHTML = SIT.map(s => `<option value="${s[0]}">${s[1]}</option>`).join('');
$('#q-couple').innerHTML = [['', 'Seul'], ['1', 'En couple']].map(s => `<button type="button" data-k="couple" data-v="${s[0]}">${s[1]}</button>`).join('');
$('#q-loge').innerHTML = LISTES.loge.map(s => `<button type="button" data-k="loge" data-v="${s[0]}">${s[1]}</button>`).join('');
[['#age', 'age'], ['#rev', 'net'], ['#net2', 'net2'], ['#loyer', 'loyer'], ['#sit2', 'sit2'], ['#zone', 'zone']].forEach(x => $(x[0]).dataset.k = x[1]);
$('#champs').innerHTML = GROUPES.map((g, i) => `<div class="gr" data-g="${i}"><h3>${g[0]}</h3><div class="grille">${g[1].map((c, j) => { const id = 'c-' + i + '-' + j, aide = c[5] ? `<small>${c[5]}</small>` : '';
  return c[1] === 'coche' ? `<label class="coche" data-c="${j}"><input type="checkbox" id="${id}" data-k="${c[0]}"> <span>${c[2]}${aide ? '<br>' + aide : ''}</span></label>`
    : `<label class="ch" data-c="${j}"><span>${c[2]}</span>${c[1] === 'liste' ? `<select id="${id}" data-k="${c[0]}">${c[3].map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select>` : `<span class="u"><input type="number" inputmode="decimal" autocomplete="off" min="${NOMBRES[c[0]][0]}" max="${NOMBRES[c[0]][1]}" id="${id}" data-k="${c[0]}"> ${c[3]}</span>`}${aide}</label>`; }).join('')}</div></div>`).join('');

const nombre = (k, brut) => { if (brut === '' && VIDES.includes(k)) return null; const x = +String(brut).replace(',', '.'); return Math.min(NOMBRES[k][1], Math.max(NOMBRES[k][0], isFinite(x) ? x : 0)); };
function change(k, v, saisie) { st[k] = v; exemple = -1; mien = copie(st); maj(saisie); }
$('#personas').onclick = e => { const b = e.target.closest('button'); if (!b) return; exemple = +b.dataset.i; st = copie(exemple < 0 ? mien : EXEMPLES[exemple]); maj(); };
$('#formulaire').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.k) change(b.dataset.k, b.dataset.k === 'couple' ? !!b.dataset.v : b.dataset.v);
  else if (b.closest('.pas')) { const l = st.enfants.slice(); if (b.dataset.n === '1') { if (l.length < 8) l.push(l.length ? Math.max(0, l[l.length - 1] - 2) : 8); } else l.pop(); change('enfants', l); }
});
$('#formulaire').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'age-r') return change('age', +t.value); if (t.id === 'rev-r') return change('net', +t.value);
  if (t.dataset.enfant) { st.enfants[+t.dataset.enfant] = +t.value; return change('enfants', st.enfants); }
  const k = t.dataset.k; if (!k) return;
  if (t.type === 'checkbox') change(k, t.checked); else if (t.tagName === 'SELECT') change(k, typeof LISTES[k][0][0] === 'number' ? +t.value : t.value); else { if (k === 'age' && t.value.length < 2) return; change(k, nombre(k, t.value), t); }
});
// En quittant une case, on y remet la valeur retenue (bornée)
$('#formulaire').addEventListener('change', e => { if (e.target.type === 'number') maj(); });
// Toucher une case sélectionne son chiffre : ce qu'on tape le remplace, au lieu de s'y ajouter
$('#formulaire').addEventListener('focusin', e => { const t = e.target; if (t.type === 'number') setTimeout(() => t.select(), 0); });

function formulaire(saisie) {
  document.querySelectorAll('#personas button').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.i === exemple); if (b.dataset.i === '-1') b.hidden = !mien; });
  document.querySelectorAll('#formulaire .choix button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === 'couple' ? !!b.dataset.v === st.couple : b.dataset.v === st[b.dataset.k]));
  document.querySelectorAll('#formulaire [data-k]:not(button)').forEach(c => { if (c === saisie) return; if (c.type === 'checkbox') c.checked = st[c.dataset.k]; else c.value = st[c.dataset.k] === null ? '' : st[c.dataset.k]; });
  $('#age-r').value = st.age; $('#rev-r').value = Math.min(9000, st.net);
  const m = MONTANT[st.sit]; $('#bloc-net').hidden = !m; if (m) { $('#net-nom').textContent = m[0]; $('#net-aide').textContent = salarie(st.sit) && st.net > 0 && st.net < 0.93 * FOYER.SMIC * st.quotite ? 'C\'est moins que le SMIC (' + eur(FOYER.SMIC) + ' à temps plein) : le site compte un temps partiel.' : m[1]; }
  $('#bloc-couple').hidden = !st.couple; $('#bloc-net2').hidden = !MONTANT[st.sit2]; $('#bloc-loyer').hidden = st.loge !== 'locataire';
  const z = $('#q-enfants'), n = st.enfants.length;
  if (+z.dataset.n !== n || !z.firstChild) { z.dataset.n = n;
    z.innerHTML = `<span class="pas" data-k="enfants" role="group" aria-label="Nombre d'enfants"><button type="button" data-n="-1" aria-label="Moins">−</button><output>${n}</output><button type="button" data-n="1" aria-label="Plus">+</button></span>` + st.enfants.map((e, i) => `<select data-enfant="${i}" aria-label="Âge de l'enfant ${i + 1}">${Array.from({ length: 21 }, (_, a) => `<option value="${a}">${AGE_ENFANT(a)}</option>`).join('')}</select>`).join(''); }
  z.querySelectorAll('select').forEach((s, i) => s.value = st.enfants[i]);
  document.querySelectorAll('#champs .gr').forEach(g => { const l = GROUPES[+g.dataset.g][1]; let un = false; g.querySelectorAll('[data-c]').forEach(c => { const oui = l[+c.dataset.c][4](st); c.hidden = !oui; un = un || oui; }); g.hidden = !un; });
  $('#drap').textContent = exemple >= 0 ? 'Exemple : ' + EXEMPLES[exemple].nom.charAt(0).toLowerCase() + EXEMPLES[exemple].nom.slice(1) : 'Votre situation';
}

/* ---------- Aujourd'hui ---------- */
const NOM_POSTE = { sal: 'Revenus du travail', pens: 'Pensions', cho: 'Allocation chômage', alloc: 'Allocation handicap', bourse: 'Bourse', cap: 'Placements et loyers, impôts déduits', fam: 'Aides pour les enfants', apl: 'Aide au logement', pa: 'Prime d\'activité', min: 'RSA', ir: 'Impôt sur le revenu', fortune: 'Impôt sur la fortune' };
const phrase = d => d === 0 ? 'parmi les 10 % les plus modestes' : d === 9 ? 'parmi les 10 % les plus aisés' : (d * 10) + ' % des Français vivent avec moins que vous';
// Arrondit des montants à l'euro sans que leur somme s'écarte du total arrondi
function repartir(l, total) { const bas = l.map(Math.floor), manque = Math.round(total) - bas.reduce((s, x) => s + x, 0), rang = l.map((x, i) => [x - bas[i], i]).sort((a, b) => b[0] - a[0]); for (let i = 0; i < manque && i < rang.length; i++) bas[rang[i][1]]++; return bas; }
function aujourdhui(v) {
  const b = v.base, k = Object.keys(NOM_POSTE).filter(k => Math.abs(b[k]) >= 6), m = repartir(k.map(x => b[x] / 12), b.total / 12), d = F.dixiemeDe(v.niveau), n = v.personnes, vieux = v.adultes.some(a => a.age >= 65 && a.sit !== 'sans');
  $('#auj-lignes').innerHTML = k.map((x, i) => `<li><span>${x === 'ir' && b.ir > 0 ? 'Crédits d\'impôt' : x === 'min' && vieux ? 'Minimum vieillesse' : NOM_POSTE[x]}</span><b>${x === 'ir' || x === 'fortune' ? seur(m[i]) : eur(m[i])}</b></li>`).join('') || '<li><span>Aucun revenu ni aide d\'après vos réponses</span></li>';
  $('#auj-total').textContent = eur(b.total / 12);
  $('#echelle').innerHTML = Array.from({ length: 10 }, (_, i) => `<span class="${i === d ? 'vous' : ''}"></span>`).join('');
  $('#place-txt').innerHTML = `${n === 1 ? 'Vous êtes' : 'Votre foyer de ' + n + ' personnes est'} dans le <b>${d + 1}${d ? 'e' : 'er'} dixième</b> de la population : ${phrase(d)}.`;
}

/* ---------- Les dix programmes ---------- */
let v, T = {};
const moisRetraite = t => { const r = t.retraite; if (!r) return ''; if (r.apres === null) return 'Retraite à <b>l\'âge choisi</b>'; return 'Retraite à <b>' + M.ageTxt(r.apres) + '</b>' + (Math.abs(r.apres - r.avant) < 0.1 ? ', comme aujourd\'hui' : ''); };
function rangs() {
  const ids = F.CANDIDATS.map(c => c.id), x = ids.map(i => Math.round(T[i].total / 12)), haut = Math.max(50, ...x), bas = Math.min(0, ...x), large = haut - bas, zero = -bas / large * 100, z = $('#rangs');
  if (!z.firstChild) z.innerHTML = ids.map(i => `<li><button type="button" class="rang" data-id="${i}"><span class="p">${F.portrait(i)}</span><span class="nom">${F.nomComplet(i)}</span><span class="piste" aria-hidden="true"><span class="bar"></span></span><span class="m"></span><span class="age"></span></button></li>`).join('');
  z.querySelectorAll('.rang').forEach((b, i) => { const m = x[i], w = Math.abs(m) / large * 100, r = b.querySelector('.bar');
    b.setAttribute('aria-pressed', ids[i] === ouvert); b.querySelector('.piste').style.setProperty('--zero', zero + '%');
    r.className = 'bar ' + (m < 0 ? 'perte' : 'gain'); r.style.left = (m < 0 ? zero - w : zero) + '%'; r.style.width = w + '%';
    b.querySelector('.m').innerHTML = seur(m) + '<span class="par"> par mois</span>'; b.querySelector('.age').innerHTML = moisRetraite(T[ids[i]]) || pluriel(T[ids[i]].lignes.length, 'mesure vous touche', 'mesures vous touchent'); });
}

/* ---------- Le ticket du candidat choisi ---------- */
const ICONES = { temps: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', une: '<path d="M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20M12 7.5S10.8 3.5 8.3 3.5a2 2 0 0 0 0 4zM12 7.5s1.2-4 3.7-4a2 2 0 0 1 0 4z"/>', pret: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', epargne: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', emploi: '<rect x="3.5" y="8" width="17" height="11.5" rx="2"/><path d="M9 8V5.5h6V8M3.5 13h17"/>', droit: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', perte: '<path d="M5 12h14"/>' };
const SORTE = { une: 'Une seule fois. ', pret: 'Un prêt ou une location. ', epargne: 'Argent bloqué. ' };
const icone = k => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[k]}</svg>`;
function ligne(l, m) {
  const marque = l.hausse ? 'Hausse annoncée sans règle, répartie par le site' : l.flou ? 'Économie annoncée sans dire qui paie, répartie par le site' : l.moy ? 'Effet moyen, pas votre cas précis' : l.s === 'h' ? 'Hypothèse du site' : l.s === 'n' ? 'Chiffre non vérifié à la source' : '';
  return `<details data-l="${l.id}"><summary><span class="l"><span class="t">${l.n}</span>${marque ? `<span class="hyp">${marque}</span>` : ''}</span><span class="m${m < 0 ? ' moins' : ''}">${seur(m)}</span></summary><div class="calc">${l.x ? `<p>${l.x}</p>` : ''}${l.detail.length > 1 ? `<p class="somme">Le calcul : ${l.detail.map(d => d.nom + ' ' + seur(d.an / 12)).join(', ')}.</p>` : ''}${l.u.length ? `<p>${l.u.length > 1 ? 'Sources' : 'Source'} : ${l.u.map(u => u[1] ? `<a href="${u[1]}" rel="noopener">${u[0]}</a>` : u[0]).join(', ')}.</p>` : ''}</div></details>`;
}
function ticket() {
  const id = ouvert, z = $('#tickets');
  $('#l-fiche').href = id ? FRISE.lien('index.html', id) : 'index.html'; $('#l-fiche').textContent = id ? 'Voir toute la France ' + de(id) + F.nomComplet(id) : 'Voir la France de chaque candidat';
  if (!id) { $('#detail-titre').textContent = 'Le ticket, ligne par ligne'; z.innerHTML = '<article class="ticket"><div class="vide"><b>Choisissez un candidat</b> dans la liste ci-dessus : son ticket s\'imprime ici, mesure par mesure, avec le calcul et la source de chacune.</div></article>'; $('#non').innerHTML = ''; $('#cote').innerHTML = ''; return; }
  const t = T[id], total = t.total / 12, m = repartir(t.lignes.map(l => l.an / 12), total), L = t.lignes.map((l, i) => [l, m[i]]), plus = L.filter(x => x[1] >= 0).sort((a, b) => b[1] - a[1]), moins = L.filter(x => x[1] < 0).sort((a, b) => a[1] - b[1]);
  const ouverts = [...z.querySelectorAll('details[open]')].map(d => d.dataset.l), meme = z.dataset.id === id; z.dataset.id = id;
  $('#detail-titre').innerHTML = 'Le programme ' + de(id) + '<span class="nb">' + F.QUI[id].prenom + '</span> ' + F.QUI[id].nom + ', pour vous';
  const flou = L.filter(x => x[0].flou && !x[0].hausse).reduce((s, x) => s + x[1], 0);
  z.innerHTML = `<article class="ticket${meme ? '' : ' sort'}"><div class="tete"><div class="mini">${F.portrait(id)}</div><p>Programme de</p><h3>${F.nomComplet(id).toUpperCase()}</h3><p>${exemple >= 0 ? $('#drap').textContent : 'Votre foyer'}, par mois, avec les règles de 2032</p></div>
    ${plus.length ? '<h4>En plus</h4>' + plus.map(x => ligne(...x)).join('') : ''}${moins.length ? '<h4>En moins</h4>' + moins.map(x => ligne(...x)).join('') : ''}
    ${L.length ? '' : '<div class="vide">Aucune mesure chiffrable de ce programme ne change votre budget, d\'après vos réponses.</div>'}
    <div class="total"><span>TOTAL PAR MOIS</span><span class="m${Math.round(total) < 0 ? ' moins' : ''}">${seur(total)}</span></div>
    <p class="fin">Environ ${F.sgn(Math.round(t.total / 10) * 10, 0) + NB}€ par an. Aujourd'hui : ${eur(v.base.total / 12)} par mois. Avec ce programme : ${eur(v.base.total / 12 + total)}.${flou ? ' Dont ' + seur(flou) + ' d\'économies annoncées sans dire qui les paie.' : ''}</p>
    ${L.length ? '<p class="fin">Touchez une ligne pour voir le calcul et la source. Sans mention, le chiffre est celui du candidat.</p>' : ''}</article>`;
  if (meme) ouverts.forEach(l => { const d = z.querySelector('details[data-l="' + l + '"]'); if (d) d.open = true; });
  const non = $('#non'), replie = !non.querySelector('details[open]');
  non.innerHTML = t.non.length ? `<details class="non"${meme && !replie ? ' open' : ''}><summary>${pluriel(t.non.length, 'mesure ne change rien', 'mesures ne changent rien')} pour vous</summary><ul>${t.non.map(x => `<li>${x.n}<span>${x.x}</span></li>`).join('')}</ul></details>` : '';
  cote(t);
}
function cote(t) {
  const r = t.retraite, h = []; let vie = '';
  if (r) { const pos = a => Math.max(0, Math.min(100, (a - 58) / 10 * 100)), d = r.apres === null ? 0 : r.apres - r.avant, avant = pos(r.avant), apres = r.apres === null ? avant : pos(r.apres);
    vie += `<div class="depart"><div class="gros">${r.apres === null ? 'Retraite à l\'âge choisi' : 'Retraite à ' + M.ageTxt(r.apres)}</div><p class="sous">${r.apres === null ? 'La pension dépendrait de points : on ne peut pas encore calculer ce que vous toucheriez. Loi actuelle : ' + M.ageTxt(r.avant) + '.' : Math.abs(d) < 0.1 ? 'Comme avec la loi actuelle.' : duree(Math.abs(d)) + (d < 0 ? ' plus tôt' : ' plus tard') + ' qu\'avec la loi actuelle (' + M.ageTxt(r.avant) + ').'}</p>
      <div class="axe" aria-hidden="true"><span class="seg${d > 0 ? ' tard' : ''}" style="left:${Math.min(avant, apres)}%;width:${Math.abs(apres - avant)}%"></span><span class="pt" style="left:${avant}%"></span>${r.apres === null ? '' : `<span class="pt neuf" style="left:${apres}%"></span>`}${[58, 60, 62, 64, 66, 68].map(a => `<i style="left:${pos(a)}%">${a}</i>`).join('')}</div>
      <p class="note">Premier âge où vous auriez une pension complète si vous travaillez sans interruption. Point blanc : ce programme. Point gris : la loi actuelle.${r.note ? ' ' + r.note : ''}</p></div>`; }
  const l = t.droits.slice(), c = t.chomage;
  if (c && Math.abs(c.apres - c.avant) > 0.1) l.unshift({ k: 'temps', n: 'Chômage indemnisé ' + F.fmt(c.apres, c.apres % 1 ? 1 : 0) + ' mois au plus, contre ' + F.fmt(c.avant, c.avant % 1 ? 1 : 0), s: c.s, x: c.s === 'h' ? 'Le candidat veut revenir aux durées d\'avant 2023. À votre âge.' : 'À votre âge.' });
  if (l.length) vie += `<ul class="droits">${l.map(d => `<li${d.k === 'perte' ? ' class="perte"' : ''}>${icone(d.k)}<div><b>${d.n}</b><span>${SORTE[d.k] || ''}${d.s === 'h' ? 'Hypothèse du site. ' : ''}${d.x}</span></div></li>`).join('')}</ul>`;
  if (vie) h.push(`<section class="carte"><h3>Votre vie, pas seulement votre argent</h3><p class="sous">Ce que le total ne compte pas.</p>${vie}</section>`);
  h.push('<section class="carte" id="eco"></section>'); $('#cote').innerHTML = h.join(''); economie(t.id);
}
const duree = a => { const ans = Math.floor(a + 0.01), m = Math.round((a - ans) * 12); return [ans ? pluriel(ans, 'an', 'ans') : '', m ? m + ' mois' : ''].filter(Boolean).join(' et '); };
// Effets sur l'économie : moyennes nationales du modèle, avec les réglages du visiteur s'il en a gardé
function valeursEco(id) {
  if (REGLAGES.actif && window.CALCUL) { const c = CALCUL.contexte(REGLAGES.l, REGLAGES.e), p = CALCUL.programmes().find(x => x.id === id); return Object.assign({ ref: c.ref.u[CALCUL.YEARS.indexOf(AN)] }, M.economie(CALCUL.simuler(p.measures, REGLAGES.l, REGLAGES.e), c.ref, CALCUL.YEARS.indexOf(AN))); }
  return Object.assign({ ref: FOYER_MOY.economie.ref.u }, FOYER_MOY.economie[id]);
}
function economie(id) {
  const z = $('#eco'); if (!z) return; const e = valeursEco(id), s = F.R.secteurs.find(x => x.id === st.secteur), n = s ? F.val(id, 'sec.' + s.id + '.emp', AN) : 0, prix = F.fmt(Math.abs(e.prix), 1), marge = F.val(id, 'size.tpe.margin', AN) - F.val('ref', 'size.tpe.margin', AN);
  z.innerHTML = `<h3>Et l'économie ? À part du total</h3><p class="sous">Moyennes de tout le pays en 2032, face à une France sans changement. Elles viennent du modèle du site, pas de votre situation.</p>
    <div class="eco"><div><b>${F.spct(e.prix)}</b><span>les prix, en niveau</span></div><div><b>${F.spct(e.salaires)}</b><span>le salaire moyen, prix déduits</span></div><div><b>${F.pct(e.u)}</b><span>de chômage (${F.pct(e.ref)} sans changement)</span></div></div>
    <p class="note">${Math.abs(e.prix) < 0.3 ? 'Les prix seraient presque les mêmes.' : e.prix > 0 ? 'Avec des prix plus hauts de ' + prix + ' % que sans changement, 100 € achèteraient autant que ' + Math.round(100 / (1 + e.prix / 100)) + ' € sans ce programme.' : 'Avec des prix plus bas de ' + prix + ' % que sans changement, 100 € achèteraient autant que ' + Math.round(100 / (1 + e.prix / 100)) + ' € sans ce programme.'} La hausse moyenne des salaires contient déjà celles du ticket : il ne faut pas les additionner.</p>
    ${st.sit === 'indep' ? `<p class="note">Marge moyenne des entreprises de moins de dix salariés : ${F.sgn(marge)} ${Math.abs(marge) >= 2 ? 'points' : 'point'} de leur valeur ajoutée.</p>` : ''}
    <label class="ch" style="margin-top:16px"><span>L'emploi dans votre secteur</span><select id="secteur"><option value="">Choisir un secteur</option>${F.R.secteurs.map(x => `<option value="${x.id}"${x.id === st.secteur ? ' selected' : ''}>${x.nom}</option>`).join('')}</select></label>
    ${s ? `<p class="note"><b>${s.nom}</b> : ${Math.abs(n) < 5 ? 'presque autant d\'emplois' : (n > 0 ? '+' : '−') + F.milliers(n) + ' emplois'} en 2032, pour tout le pays.</p>` : ''}`;
}
$('#cote').addEventListener('change', e => { if (e.target.id === 'secteur') { st.secteur = e.target.value; garder(); economie(ouvert); } });

/* ---------- Tout remettre à jour ---------- */
// Une case cachée ne compte pas : elle reprend sa valeur de départ (un retraité devenu salarié, un propriétaire devenu locataire…)
function utiles() { const s = copie(st), vues = new Set(), toutes = new Set(); GROUPES.forEach(g => g[1].forEach(c => { toutes.add(c[0]); if (c[4](st)) vues.add(c[0]); })); toutes.forEach(k => { if (!vues.has(k)) s[k] = k === 'rattache' ? false : VIERGE[k]; }); return s; }
function maj(saisie) {
  formulaire(saisie); v = FOYER.foyer(Object.assign({}, utiles(), { carriere: st.trous > 0 ? 'incomplete' : 'complete' }));
  F.CANDIDATS.forEach(c => T[c.id] = M.ticket(c.id, v, { sansFlou })); aujourdhui(v); rangs(); ticket(); barre(); garder();
}
// Au téléphone, une barre en bas garde le résultat à l'écran pendant qu'on répond ; elle s'efface quand la liste ou le ticket est visible
function barre() { const b = $('#barre-res'), t = ouvert && T[ouvert]; b.href = t ? '#detail' : '#huit'; b.innerHTML = t ? '<span>' + F.nomComplet(ouvert) + ' : ' + seur(t.total / 12) + ' par mois</span><span>Voir le ticket</span>' : '<span>Les dix programmes, pour vous</span><span>Voir</span>'; }
{ const vus = new Set(), o = new IntersectionObserver(l => { l.forEach(e => vus[e.isIntersecting ? 'add' : 'delete'](e.target.id)); $('#barre-res').hidden = vus.has('huit') || vus.has('detail') || !vus.size; }); ['formulaire', 'huit', 'detail'].forEach(i => o.observe(document.getElementById(i))); }
const doux = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
$('#rangs').addEventListener('click', e => { const b = e.target.closest('.rang'); if (!b) return; ouvert = b.dataset.id; FRISE.choisir(ouvert, { silence: true }); rangs(); ticket(); barre(); $('#detail').scrollIntoView({ behavior: doux(), block: 'start' }); });
$('#flou').addEventListener('change', e => { sansFlou = !e.target.checked; maj(); });
// Changer de candidat en lisant un ticket ramène en haut du nouveau
FRISE.quandChange(id => { const lu = $('#detail').getBoundingClientRect().top < innerHeight / 2; ouvert = id; rangs(); ticket(); barre(); if (id && lu) $('#detail').scrollIntoView({ behavior: doux(), block: 'start' }); });
REGLAGES.quandChange(() => { F.regler(REGLAGES.l, REGLAGES.e); if (ouvert) economie(ouvert); });
maj();
}
