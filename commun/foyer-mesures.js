/* Ce que chaque programme change pour une personne : une mesure = une règle du calcul personnel (commun/foyer.js).
   n : nom complet, jamais coupé. s : « c » chiffre ou règle du candidat, « h » hypothèse du site, « n » chiffre lu dans une source secondaire ; « h » et « n » sont toujours affichés.
   q(v) : la mesure concerne-t-elle ce foyer ? r(R, v) : règle modifiée. x : explication affichée sous la ligne. u : sources (voir SOURCES).
   moy : effet moyen (prix). flou : économie annoncée sans dire qui paie, répartie en proportion de ce que le foyer touche.
   hausse : l'inverse, une hausse annoncée sans règle, répartie de la même façon.
   droits : ce qui compte sans être un revenu annuel (temps, âge de départ, héritage, prêt, épargne bloquée, perte possible). Relevé du 2 janvier 2027. */
(function (root) {
'use strict';
const F = root.FOYER || (typeof require !== 'undefined' ? require('./foyer.js') : null), { SMIC, LOI, travaille, salarie, borne, somme } = F;
const eur = x => Math.round(x).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' €';
const un = (v, f) => v.adultes.some(f), enfants = (v, a, b) => v.enfants.filter(e => e >= a && e <= b).length;
const plein = a => a.net0 / a.q; // salaire ramené à un temps plein
const retraite = a => a.sit === 'retraite', etudiant = v => v.sit === 'etudiant';
const brutTraitement = a => a.brut / (a.prof ? 1.081 : 1.254); // traitement de base d'un agent public, hors primes

/* ---------- Dépenses du foyer, quand le visiteur ne les donne pas (Insee et SDES, par cinquième de niveau de vie) ---------- */
const cinq = v => v.niveau < 17800 ? 0 : v.niveau < 23960 ? 1 : v.niveau < 29870 ? 2 : v.niveau < 38740 ? 3 : 4;
const taille = v => v.adultes.length > 1 ? 1.2 : 0.75;
const litres = v => v.moteur === 'aucun' || v.moteur === 'elec' ? 0 : v.km != null && v.km !== '' ? v.km * (v.moteur === 'gazole' ? 5.93 : 6.72) / 100 : etudiant(v) ? 0 : [570, 790, 965, 1100, 1360][cinq(v)] * taille(v) * (v.zone === 1 ? 0.7 : v.zone === 3 ? 1.25 : 1);
const pompe = v => LOI.essence[v.moteur] || LOI.essence.essence;
const elec = v => v.elec != null && v.elec !== '' ? 12 * v.elec : (etudiant(v) ? 0.45 : 1) * [1065, 1190, 1275, 1360, 1800][cinq(v)] * (v.adultes.length > 1 ? 1.1 : 0.85);
const gaz = v => v.gaz != null && v.gaz !== '' ? 12 * v.gaz : 0;
const soins = v => somme(v.adultes, a => a.age < 40 ? 80 : a.age < 60 ? 150 : a.age < 70 ? 220 : 290);
const estime = (v, quoi) => quoi === 'km' ? (v.km == null || v.km === '') : (v.elec == null || v.elec === '');
const kmx = v => litres(v) ? eur(litres(v)).replace(' €', '') + ' litres par an' + (estime(v, 'km') ? ', estimés d\'après votre niveau de vie : donnez vos kilomètres pour affiner' : '') : 'pas de voiture à essence ou au gazole';
const facture = v => 'Facture comptée : ' + eur(elec(v) + gaz(v)) + ' par an' + (estime(v, 'elec') ? ', estimée d\'après votre niveau de vie (électricité seulement) : donnez vos factures pour affiner.' : '.');

/* ---------- Retraite : âge de départ avec une pension complète, par quart d'année ---------- */
const loiAge = (n, d) => { // âge légal et trimestres exigés, loi en vigueur au 1er janvier 2027
  const [a, t] = n <= 1961 ? [62, 168] : n === 1962 ? [62.5, 169] : n <= 1964 ? [62.75, 170] : n === 1965 ? [63, 171] : [Math.min(64, 63.25 + 0.25 * (n - 1966)), 172];
  const long = d < 16 ? 58 : d < 18 ? 60 : d < 20 ? (n <= 1964 ? 60.5 : n <= 1966 ? 60.75 : Math.min(62, 61 + 0.25 * (n - 1967))) : d < 21 ? 63 : 99; return [Math.min(a, long), t]; };
function depart(v, regle) { // premier âge, à partir d'aujourd'hui, où la personne a l'âge et la durée exigés
  const n = 2027 - v.age, d = v.debut, trous = v.carriere === 'complete' ? 0 : +v.trous || 0;
  for (let k = 0; k <= 200; k++) { const age = Math.max(v.age, 55) + k / 4, an = 2027 + (age - v.age), [a, t] = regle(n, d, an); if (age >= a && (age >= d + t / 4 + trous || age >= 67)) return age; }
  return 67;
}
const avance = (n, d, age, t) => { const l = loiAge(n, d); return [Math.min(age, l[0]), Math.min(t, l[1])]; }; // un départ avancé ne supprime pas les départs pour carrière longue
const ageTxt = a => { const ans = Math.floor(a), m = Math.round((a - ans) * 12); return ans + ' ans' + (m ? ' et ' + m + ' mois' : ''); };
const AGES = {
  loi: loiAge,
  lfi: (n, d, an) => avance(n, d, an < 2029 ? 62 : an < 2030 ? 61.25 : an < 2031 ? 60.75 : 60, 160),
  glucksmann: (n, d) => [d < 16 ? 58 : d < 20 ? 60 : 62, n <= 1963 ? 168 : n <= 1966 ? 169 : n <= 1969 ? 170 : n <= 1972 ? 171 : 172],
  roussel: (n, d, an) => avance(n, d, an < 2028 ? 62 : Math.max(60, 62 - 0.5 * (an - 2028)), 160),
  arthaud: (n, d, an) => an < 2028 ? loiAge(n, d) : avance(n, d, 60, an >= 2032 ? 150 : 160 - 2.5 * Math.floor(an - 2028)),
  rn: (n, d, an) => { const l = loiAge(n, d); if (an < 2028) return l; const r = d < 20 ? [60, 160] : d < 21 ? [60.5, 162] : d < 22 ? [61, 164] : d < 23 ? [61.5, 166] : [62, 168]; return d < 18 && l[0] <= r[0] ? [l[0], Math.min(l[1], r[1])] : r; },
  lisnard: (n, d) => { const l = loiAge(n, d); if (n < 1966) return l; const long = l[0] < 64 && d < 21; return [long ? l[0] : n >= 1971 ? 65 : [63.5, 63.75, 64, 64.25, 64.75][n - 1966], n >= 1970 ? 174 : n >= 1968 ? 173 : 172]; },
  philippe: (n, d) => { const l = loiAge(n, d); if (n < 1966) return l; const long = l[0] < 64 && d < 21; return [long ? l[0] : n >= 1971 ? 65 : [63.5, 63.75, 64, 64.25, 64.75][n - 1966], n >= 1971 ? 180 : [173, 174, 176, 177, 179][n - 1966]]; },
  villepin: null // âge choisi, pension par points : rien de calculable
};
const MOIS = { loi: a => a < 55 ? 18 : a < 57 ? 22.5 : 27, avant: a => a < 53 ? 24 : a < 55 ? 30 : 36 }; // durée maximale d'indemnisation du chômage

/* ---------- Règles communes à plusieurs candidats, avec la même hypothèse pour tous ---------- */
const H = {
  loyer: (id, u, n) => ({ id, n: n || 'Loyers bloqués', s: 'h', u, q: v => v.loge === 'locataire' && v.loyer > 0, non: 'Vous n\'êtes pas locataire.', r: R => R.vie.push(v => v.loge === 'locataire' ? 12 * v.loyer * (Math.pow(1.0157, 5) - 1) : 0),
    x: (n ? 'Le niveau du plafond n\'est pas donné. ' : '') + 'Hypothèse du site, la même pour les trois candidats qui le promettent : loyer gelé de 2027 à 2032. Vous évitez cinq hausses de 1,57 % par an (le dernier indice des loyers).' }),
  indexation: (id, u) => ({ id, n: 'Salaires des agents publics indexés sur les prix', s: 'h', u, q: v => un(v, a => a.sit === 'public'), non: 'Vous n\'êtes pas agent public.', r: R => R.salaires.push(a => { if (a.sit === 'public') a.net += 0.02 * a.net0; }),
    x: 'Hypothèse du site, la même pour les quatre candidats qui le promettent : 2 % de pouvoir d\'achat de plus en 2032 par rapport à la politique actuelle.' }),
  produits: (id, n, u, x) => ({ id, n, s: 'h', moy: true, u, q: () => true, r: R => R.vie.push(v => 51 * v.personnes), x }),
  soins: (id, n, u) => ({ id, n, s: 'h', u, q: () => true, r: R => R.vie.push(soins), x: v => 'Hypothèse du site : vous ne payez plus ce qui reste à votre charge après la mutuelle, soit ' + eur(soins(v)) + ' par an en moyenne à votre âge. La cotisation de mutuelle n\'est pas comptée comme un gain : on ne sait pas ce qui la remplacerait.' }),
  plafondCarburant: (id, n, prix, u) => ({ id, n, s: 'c', u, q: v => litres(v) > 0, non: 'Pas de voiture à essence ou au gazole.', r: R => R.vie.push(v => Math.max(0, pompe(v) - prix) * litres(v)), x: v => 'Prix en décembre 2026 : ' + pompe(v).toFixed(2).replace('.', ',') + ' € le litre. Consommation : ' + kmx(v) + '.' }),
  certificats: (id, n, u) => ({ id, n, s: 'h', u, q: v => litres(v) > 0, non: 'Pas de voiture à essence ou au gazole.', r: R => R.vie.push(v => 0.12 * litres(v)), x: v => 'Hypothèse du site : 12 centimes de moins par litre, l\'ordre de grandeur donné par l\'administration. Consommation : ' + kmx(v) + '.' }),
  energie: (id, n, taux, avecGaz, u, suite) => ({ id, n, s: 'c', u, q: () => true, r: R => R.vie.push(v => taux * (elec(v) + (avecGaz ? gaz(v) : 0))), x: v => facture(v) + (suite || '') }),
  prof: (id, n, s, gain, x, u) => ({ id, n, s, u, q: v => un(v, a => a.prof), non: 'Vous n\'êtes pas enseignant.', r: (R, v) => R.salaires.push(a => { if (a.prof) a.net += gain(a, v) * a.q; }), x }),
  prix: (id, n, cle, u, x) => ({ id, n, s: 'h', moy: true, u, q: () => true, r: (R, v) => { const p = root.FOYER_MOY ? root.FOYER_MOY[cle] : 0; R.vie.push(w => -p / 100 * w.base.total); }, x })
};
const FLOU = ' Le candidat annonce l\'économie, pas qui la paie : le site la répartit en proportion de ce que vous touchez aujourd\'hui.';

/* ---------- Les huit programmes ---------- */
const P = {};

P.lfi = {
  lignes: [
    { id: 'smic', n: 'SMIC à 1 700 € nets', s: 'c', u: ['a', 'b'], q: v => un(v, a => salarie(a) && plein(a) < 1700), non: v => un(v, salarie) ? 'Vous gagnez déjà plus que ce nouveau SMIC. Les hausses qui suivraient par entraînement sont comptées dans les effets de l\'économie.' : 'Vous n\'êtes pas salarié.',
      r: R => R.salaires.push(a => { if (salarie(a)) a.net = Math.max(a.net, 1700 * a.q); }), x: 'Le SMIC est à 1 502 € nets depuis décembre 2026. La hausse s\'applique en proportion du temps travaillé.' },
    { id: 'point', n: 'Point d\'indice des agents publics : +10 %', s: 'c', u: ['a'], q: v => un(v, a => a.sit === 'public'), non: 'Vous n\'êtes pas agent public.',
      r: R => R.salaires.push(a => { if (a.sit === 'public') a.net = Math.max(a.net, a.net0 + 0.10 * 0.79 * brutTraitement(a)); }), x: 'La hausse porte sur le traitement de base, pas sur les primes.' },
    H.indexation('index', ['a']),
    { id: 'impot', n: 'Impôt sur le revenu à 14 tranches, calculé chacun pour soi, et CSG progressive', s: 'h', u: ['c', 'd'], q: () => true, r: R => { R.individuel = true; },
      x: 'Barème : amendement LFI au budget 2027. Hypothèses du site : un crédit d\'impôt de 1 000 € par enfant (1 500 € à partir du troisième), comme en 2022, et un barème de CSG calé sur les repères donnés par LFI, car aucun n\'est publié. Personne ne perd sous 4 000 € nets par mois, c\'est l\'engagement du candidat.' },
    { id: 'capital', n: 'Dividendes, intérêts et plus-values imposés comme les salaires', s: 'h', u: ['c'], q: v => v.revcap > 0, non: 'Pas de revenus de placements indiqués.', r: R => { R.capitalBareme = true; }, x: 'Aujourd\'hui, ces revenus sont imposés à 31,4 %, ou selon le barème de l\'impôt si c\'est plus avantageux : le site retient le mieux pour vous. Ils s\'ajouteraient à vos autres revenus dans les 14 tranches, plus 18,6 % de prélèvements sociaux. Hypothèse du site : en couple, chacun en déclare la moitié.' },
    { id: 'isf', n: 'Impôt sur la fortune rétabli et renforcé', s: 'h', u: ['c', 'e'], q: v => v.logement + v.immo + v.epargne >= 1300000, non: 'Pas de patrimoine de plus de 1,3 million d\'euros indiqué.', r: R => { R.fortune = 'double'; }, x: 'Hypothèse du site : le barème actuel de l\'impôt sur la fortune immobilière, appliqué à tout le patrimoine et doublé pour approcher les 10 Md€ annoncés. Le barème du candidat n\'est pas publié.' },
    { id: 'aah', n: 'Allocation aux adultes handicapés à 1 700 €', s: 'c', u: ['f'], q: v => un(v, a => a.sit === 'aah'), non: 'Vous ne touchez pas cette allocation.', r: R => { R.aah = 1700; }, x: 'Elle est à 1 041,59 € aujourd\'hui.' },
    { id: 'af', n: 'Allocations familiales : +10 %', s: 'n', u: ['e'], q: v => v.base.fam > 0 && enfants(v, 0, 19) > 1, non: 'Vous ne touchez pas d\'allocations familiales.', r: R => { R.allocations = 1.10; }, x: 'Hausse reprise du contre-budget, que nous n\'avons pas pu relire dans le texte d\'origine.' },
    { id: 'apl', n: 'Aides au logement : +10 %', s: 'c', u: ['f'], q: v => v.base.apl > 0, non: 'D\'après vos réponses, vous ne touchez pas d\'aide au logement.', r: R => { R.apl = 1.10; }, x: 'La hausse s\'applique à l\'aide que le calcul vous attribue aujourd\'hui.' },
    { id: 'pension', n: 'Aucune pension sous 1 700 € pour une carrière complète', s: 'c', u: ['f', 'g'], q: v => un(v, a => retraite(a) && a.net0 < 1700), non: v => un(v, retraite) ? 'Votre pension dépasse déjà 1 700 €.' : 'Vous n\'êtes pas à la retraite.',
      r: (R, v) => R.pensions.push((a, w) => { const part = w.carriere === 'complete' ? 1 : borne(1 - (+w.trous || 8) / 40, 0, 1); a.plancher = Math.max(a.plancher || 0, 1700 * part, a.age >= 65 ? (w.couple ? 1002 : 1337) : 0); }),
      x: v => v.carriere === 'complete' ? 'Calculé pour une carrière complète de 40 ans. Si elle est incomplète, dites-le dans « Affiner » : la pension minimale est alors réduite, sans descendre sous 1 337 € à 65 ans pour une personne seule.' : 'Hypothèse du site pour une carrière incomplète : 1 700 € réduits selon les années qui manquent, sans descendre sous le seuil de pauvreté à 65 ans.' },
    { id: 'aspa', n: 'Minimum vieillesse porté au seuil de pauvreté', s: 'c', u: ['f'], q: v => v.adultes.every(a => retraite(a) || a.sit === 'sans') && un(v, a => a.age >= 65) && v.base.total / 12 < (v.couple ? 2800 : 1900), non: 'Vos ressources dépassent le minimum vieillesse, ou vous n\'avez pas 65 ans.', r: R => { R.aspa = [1337, 2005.5]; }, x: '1 337 € par mois pour une personne seule, 2 005,50 € pour un couple, contre 1 062 € et 1 649 € aujourd\'hui.' },
    { id: 'garantie', n: 'Garantie d\'autonomie : aucun revenu sous 1 337 € par mois', s: 'c', u: ['f', 'h'], q: v => true, r: R => { R.garantie = 1337; },
      non: v => v.rattache && (etudiant(v) || v.sit === 'sans') ? 'Vous êtes compté sur la déclaration d\'impôts de vos parents : la garantie demande d\'avoir la sienne. Changez la réponse dans « Affiner » pour voir la différence.' : 'Les ressources de votre foyer dépassent déjà ce seuil.',
      x: v => 'Elle complète ce que touche le foyer jusqu\'à ' + eur(1337 * v.uc) + ' par mois pour votre foyer, et remplace le RSA. D\'abord pour les jeunes, puis pour tous, sans date annoncée. Hypothèse du site : salaires, allocations et aide au logement comptent dans les ressources.' },
    { id: 'cantine', n: 'Cantine, fournitures et transport scolaire gratuits', s: 'h', u: ['i'], q: v => enfants(v, 3, 17) > 0, non: 'Pas d\'enfant à l\'école dans votre foyer.', r: R => R.vie.push(v => 500 * enfants(v, 3, 17)), x: 'Hypothèse du site : 500 € par an et par enfant qui mange chaque jour à la cantine.' },
    H.soins('soins', 'Soins prescrits remboursés à 100 %', ['f', 'j']),
    { id: 'energie', n: 'Premières quantités d\'électricité, de gaz et d\'eau gratuites', s: 'h', u: ['f'], q: () => true, r: R => R.vie.push(v => 170 * v.personnes), x: 'Le volume gratuit n\'est pas précisé. Hypothèse du site : 500 kWh et 15 m³ d\'eau par personne et par an, soit environ 170 €.' },
    H.plafondCarburant('carburant', 'Carburant bloqué à 1,70 € le litre', 1.70, ['f', 'j']),
    H.loyer('loyer', ['k']),
    H.prix('prix', 'Prix des produits de première nécessité encadrés', 'prixLfi', ['f'], 'Effet moyen sur les prix tiré du modèle du site, hors carburant, appliqué au revenu de votre foyer. La liste des produits n\'est pas publiée.'),
    { id: 'niches', n: 'Avantages fiscaux des plus aisés supprimés', s: 'h', flou: true, u: ['e'], q: v => v.base.ir < -3000 && v.niveau > 38740, non: 'Concerne les foyers les plus aisés.', r: (R, v) => R.vie.push(w => (w.niveau > 48580 ? 0.15 : 0.06) * Math.min(0, w.base.ir)), x: v => 'La moitié des 22 Md€ annoncés est supposée payée par les ménages. Aucune liste n\'est publiée : en moyenne, cela pèse ' + (v.niveau > 48580 ? '15' : '6') + ' % de l\'impôt d\'un foyer comme le vôtre.' }
  ],
  droits: [
    { k: 'temps', n: 'Une sixième semaine de congés payés', s: 'c', q: v => un(v, salarie), x: 'Cinq jours de repos de plus par an, même salaire.' },
    { k: 'temps', n: '32 heures par semaine pour le travail de nuit ou pénible', s: 'c', q: v => v.penible && un(v, salarie), x: 'Trois heures de moins par semaine, même salaire.' },
    { k: 'emploi', n: 'Un emploi garanti au SMIC pour les chômeurs de longue durée', s: 'c', q: v => un(v, a => a.sit === 'chomage' || a.sit === 'sans'), x: 'Payé au moins 1 700 € nets. Aucune date donnée.' },
    { k: 'une', n: 'Héritages : rien à payer sous 150 000 €', s: 'c', q: () => true, x: 'Contre 100 000 € par enfant aujourd\'hui. Au-dessus, le barème n\'est pas publié ; rien au-delà de 12 millions.' },
    { k: 'droit', n: 'Crèche publique gratuite', s: 'c', q: v => enfants(v, 0, 2) > 0, x: 'Votre gain serait ce que vous payez aujourd\'hui. 500 000 places à ouvrir, sans calendrier.' },
    { k: 'droit', n: 'Université gratuite', s: 'c', q: etudiant, x: 'Environ 180 € de droits d\'inscription par an en licence.' }
  ], age: 'lfi', mois: MOIS.avant, moisSource: 'h'
};

P.glucksmann = {
  lignes: [
    { id: 'smic', n: 'SMIC : +100 € nets par mois', s: 'c', u: ['c'], q: v => un(v, a => salarie(a) && plein(a) < SMIC + 100), non: v => un(v, salarie) ? 'Vous gagnez déjà plus que ce nouveau SMIC.' : 'Vous n\'êtes pas salarié.', r: R => R.salaires.push(a => { if (salarie(a)) a.net = Math.max(a.net, (SMIC + 100) * a.q); }), x: 'Le SMIC est à 1 502 € nets depuis décembre 2026.' },
    { id: 'csg', n: 'CSG allégée : 85 à 150 € de plus par mois sous 4 000 € nets', s: 'c', u: ['a', 'd'], q: v => un(v, a => salarie(a) && a.net0 < 4000), non: v => un(v, salarie) ? 'Vous gagnez plus de 4 000 € nets par mois.' : 'La baisse promise concerne les salariés.',
      r: R => R.salaires.push(a => { if (salarie(a) && a.net < 4000) a.coupe += a.net >= SMIC ? Math.min(150, Math.max(86, 0.05 * a.net)) : 86 * a.net / SMIC; }), x: 'Dès le 1er septembre 2027. Repères donnés : 86 € au SMIC, 100 € à 2 000 €, 150 € au plus. Entre ces points, le site compte 5 % du salaire net.' },
    H.prof('prof', 'Enseignants : de 10 à 25 % de plus', 'h', (a, v) => a.net0 / a.q * (() => { const t = Math.max(0, a.age - Math.max(23, v.debut)); return t <= 12 ? 0.10 + 0.15 * t / 12 : t <= 20 ? 0.25 : Math.max(0.10, 0.25 - 0.15 * (t - 20) / 20); })(), 'Annoncé : 10 % au moins, jusqu\'à 25 % en milieu de carrière. Hypothèse du site : le maximum entre 12 et 20 ans d\'ancienneté, estimée d\'après votre âge.', ['a']),
    { id: 'minimum', n: 'Un minimum social dès 18 ans', s: 'h', u: ['c'], q: v => v.age < 25 && !v.enfants.length && !etudiant(v) && !v.rattache && un(v, a => a.sit === 'sans' || a.net0 < 700), non: 'Il s\'ajouterait pour les 18-24 ans sans ressources, hors études, qui ne dépendent plus de leurs parents.', r: R => { R.jeunesRsa = true; }, x: 'Montant non précisé. Hypothèse du site : le RSA d\'aujourd\'hui (651,69 €), ouvert dès 18 ans.' },
    { id: 'bourse', n: 'Bourses étudiantes revalorisées', s: 'h', u: ['c'], q: v => etudiant(v) && v.bourse !== '', non: v => etudiant(v) ? 'Vous n\'avez pas indiqué de bourse : ajoutez votre échelon dans « Affiner ».' : 'Vous n\'êtes pas étudiant.', r: R => { R.bourse = 1.2; }, x: 'Montant non précisé. Hypothèse du site : +20 %.' },
    { id: 'pass', n: 'Pass à 1 € par jour pour tous les transports avant 25 ans', s: 'c', u: ['a', 'b'], q: v => v.age < 25 && v.transport * 12 > 365, non: v => v.age < 25 ? 'Indiquez dans « Affiner » ce que vous payez pour les transports.' : 'Réservé aux moins de 25 ans.', r: R => R.vie.push(v => v.age < 25 ? Math.max(0, 12 * v.transport - 365) : 0), x: 'Il remplace votre dépense actuelle par 365 € par an.' },
    H.loyer('loyer', ['c'], 'Loyers plafonnés'),
    H.produits('produits', 'Cent produits du quotidien vendus à prix coûtant', ['a'], 'Ni la liste ni les prix ne sont publiés. Hypothèse du site : le même gain que pour les cent produits à TVA zéro de Marine Le Pen, soit 51 € par personne et par an.'),
    H.prix('prix', 'Niches polluantes supprimées, camions en transit taxés', 'prixGlucksmann', ['c'], 'Effet moyen sur les prix tiré du modèle du site : une partie de ces taxes se retrouve dans les prix.')
  ],
  droits: [
    { k: 'une', n: 'Chèque énergie de 500 € ou de 200 €, une seule fois', s: 'c', q: v => v.niveau < 26740, x: v => 'Après l\'élection. Hypothèse du site : ' + (v.niveau < 17800 ? '500 €' : '200 €') + ' pour un foyer comme le vôtre, car les plafonds de revenu ne sont pas publiés.' },
    { k: 'une', n: 'Carburant : 20 centimes de moins par litre, pour un temps', s: 'c', q: v => litres(v) > 0, x: v => 'Environ ' + eur(0.2 * litres(v)) + ' par an. Mesure présentée comme temporaire : elle n\'est pas comptée en 2032.' },
    { k: 'pret', n: 'Voiture électrique à 100 € par mois, sans apport', s: 'c', q: v => un(v, travaille) && un(v, a => a.net0 < 2000), x: 'Sous 2 000 € nets et avec plus de 30 km par jour pour aller travailler. Un million de voitures en cinq ans : pas pour tout le monde.' },
    { k: 'pret', n: 'Pompe à chaleur à 1 € par jour', s: 'c', q: v => v.loge === 'proprio', x: 'D\'abord pour les logements chauffés au fioul ou au gaz. Un million d\'installations en cinq ans.' },
    { k: 'temps', n: 'Service civique obligatoire de dix mois', s: 'c', q: v => v.age < 25, x: 'Âge et indemnité non précisés. Le site compte 620 € par mois.' },
    { k: 'droit', n: 'Stages de plus de deux mois payés au moins 1 000 € par mois', s: 'c', q: etudiant, x: 'Environ 317 € de plus par mois de stage que le minimum de 2026.' },
    { k: 'une', n: 'Une colonie de vacances pour chaque enfant', s: 'c', q: v => enfants(v, 6, 17) > 0, x: 'Un séjour pendant la scolarité.' },
    { k: 'perte', n: 'Héritages : plus taxés au-dessus de 2 millions par héritier', s: 'c', q: v => v.logement + v.immo + v.epargne > 1500000, x: 'Rien ne change en dessous. Le taux n\'est pas publié.' }
  ], age: 'glucksmann', mois: MOIS.avant, moisSource: 'h'
};

P.roussel = {
  lignes: [
    { id: 'smic', n: 'SMIC à 2 200 € bruts', s: 'c', u: ['a', 'b'], q: v => un(v, a => salarie(a) && plein(a) < 1741.5), non: v => un(v, salarie) ? 'Vous gagnez déjà plus que ce nouveau SMIC.' : 'Vous n\'êtes pas salarié.', r: R => R.salaires.push(a => { if (salarie(a)) a.net = Math.max(a.net, 1741.5 * a.q); }), x: 'Soit 1 741,50 € nets, avec les cotisations d\'aujourd\'hui.' },
    { id: 'hausse', n: '300 € nets de plus pour les salaires sous 3 000 € nets', s: 'c', u: ['f'], q: v => un(v, a => a.sit === 'prive' && plein(a) < 3000), non: v => un(v, a => a.sit === 'prive') ? 'Vous gagnez plus de 3 000 € nets.' : 'La hausse vise les salariés du privé.', r: R => R.salaires.push(a => { if (a.sit === 'prive' && plein(a) < 3000) a.net = Math.max(a.net, a.net0 + 300 * a.q); }), x: 'Promis dans le rapport du 21 août 2026, payé par l\'employeur. Cette hausse n\'est pas redite dans les textes de décembre.' },
    { id: 'point', n: 'Point d\'indice des agents publics : +30 %', s: 'c', u: ['f'], q: v => un(v, a => a.sit === 'public'), non: 'Vous n\'êtes pas agent public.', r: R => R.salaires.push(a => { if (a.sit === 'public') a.net = Math.max(a.net, a.net0 + 0.30 * 0.79 * brutTraitement(a)); }), x: 'La hausse porte sur le traitement de base, pas sur les primes.' },
    H.indexation('index', ['a', 'b']),
    { id: 'pension', n: 'Aucune pension sous 1 700 € nets', s: 'c', u: ['b', 'd'], q: v => un(v, a => retraite(a) && a.net0 < 1700), non: v => un(v, retraite) ? 'Votre pension dépasse déjà 1 700 €.' : 'Vous n\'êtes pas à la retraite.', r: R => R.pensions.push(a => { a.plancher = Math.max(a.plancher || 0, 1700); }), x: 'Promis le 6 et le 15 décembre 2026, sans condition de carrière. Les résultats nationaux du site comptent encore l\'ancienne promesse, 1 200 €.' },
    { id: 'etudiant', n: 'Allocation d\'autonomie pour les étudiants', s: 'h', u: ['d', 'e'], q: etudiant, non: 'Vous n\'êtes pas étudiant.', r: R => { R.allocationEtudiant = 850; }, x: 'Montant de 2026 non précisé. Hypothèse du site : 850 € par mois, le montant de 2022, à la place de la bourse.' },
    { id: 'capital', n: 'Cotisations sur les dividendes et les revenus financiers', s: 'h', u: ['f'], q: v => v.revcap > 0, non: 'Pas de revenus de placements indiqués.', r: R => { R.capitalPlus += 0.046; }, x: 'Taux non précisé. Hypothèse du site : 4,6 points de plus, pour rapporter les 10 Md€ retenus dans le modèle.' },
    { id: 'isf', n: 'Impôt sur la fortune rétabli', s: 'h', u: ['f'], q: v => v.logement + v.immo + v.epargne >= 1300000, non: 'Pas de patrimoine de plus de 1,3 million d\'euros indiqué.', r: R => { R.fortune = 'tout'; }, x: 'Hypothèse du site : le barème actuel de l\'impôt sur la fortune immobilière, appliqué à tout le patrimoine.' },
    { id: 'apl', n: 'Aides au logement revalorisées', s: 'h', u: ['d'], q: v => v.base.apl > 0, non: 'D\'après vos réponses, vous ne touchez pas d\'aide au logement.', r: R => { R.apl = 1.10; }, x: 'Montant non précisé. Hypothèse du site : +10 %, comme chez Jean-Luc Mélenchon.' },
    H.energie('energie', 'Factures de gaz et d\'électricité : −30 %', 0.30, true, ['a', 'd']),
    H.plafondCarburant('carburant', 'Carburant plafonné à 1,60 € le litre', 1.60, ['a']),
    H.soins('soins', 'Soins prescrits remboursés à 100 %', ['a', 'b']),
    H.loyer('loyer', ['b', 'd'], 'Loyers plafonnés')
  ],
  droits: [
    { k: 'temps', n: 'Semaine de 32 heures sans perte de salaire', s: 'h', q: v => un(v, salarie), x: 'Trois heures de moins par semaine. Promesse de 2022, non redite en 2026 : le site la garde comme hypothèse.' },
    { k: 'une', n: 'Héritages : rien à payer sous 200 000 €', s: 'c', q: () => true, x: 'Contre 100 000 € par enfant aujourd\'hui.' },
    { k: 'pret', n: 'Voiture électrique à moins de 100 € par mois', s: 'c', q: v => litres(v) > 0, x: 'Un million de véhicules, conditions de revenu non précisées.' },
    { k: 'droit', n: 'Salaires des femmes et des hommes égaux en un an', s: 'c', q: v => un(v, salarie), x: 'Aucun montant : cela dépend de l\'écart dans votre entreprise.' }
  ], age: 'roussel', mois: MOIS.loi
};

P.arthaud = {
  lignes: [
    { id: 'salaire', n: 'Aucun salaire sous 2 200 € nets', s: 'c', u: ['a', 'b'], q: v => un(v, a => salarie(a) && plein(a) < 2200), non: v => un(v, salarie) ? 'Vous gagnez déjà plus de 2 200 € nets.' : 'Vous n\'êtes pas salarié.', r: R => R.salaires.push(a => { if (salarie(a)) a.net = Math.max(a.net, 2200 * a.q); }), x: 'En proportion du temps travaillé.' },
    { id: 'hausse', n: '400 € de plus pour les autres salaires', s: 'h', u: ['b'], q: v => un(v, a => salarie(a) && plein(a) > 1800), non: v => un(v, salarie) ? 'Le plancher de 2 200 € vous donne déjà davantage.' : 'Vous n\'êtes pas salarié.', r: R => R.salaires.push(a => { if (salarie(a)) a.net = Math.max(a.net, a.net0 + 400 * a.q); }), x: 'La candidate parle de « 300, 400, 500 euros ». Hypothèse du site : 400 €.' },
    H.indexation('index', ['a', 'b']),
    { id: 'pension', n: 'Aucune pension sous 2 200 € nets', s: 'h', u: ['b', 'e'], q: v => un(v, a => retraite(a) && a.net0 < 2200), non: v => un(v, retraite) ? 'Votre pension dépasse déjà 2 200 €.' : 'Vous n\'êtes pas à la retraite.', r: R => R.pensions.push(a => { a.plancher = Math.max(a.plancher || 0, 2200); }), x: 'Montant du programme de 2022. En 2026, la candidate demande une « augmentation massive » des pensions sans donner de chiffre.' },
    { id: 'chomage', n: 'Aucune allocation chômage sous 2 200 € nets', s: 'h', u: ['b', 'e'], q: v => un(v, a => a.sit === 'chomage' && a.net0 < 2200), non: 'Vous n\'êtes pas au chômage.', r: R => R.chomage.push(a => { a.net = Math.max(a.net, 2200); }), x: 'Montant du programme de 2022, non redit en 2026.' },
    { id: 'minima', n: 'RSA, minimum vieillesse et allocation handicap à 2 200 €', s: 'h', u: ['b', 'e'], q: v => un(v, a => a.sit === 'aah') || (v.base.min > 0 && un(v, a => a.sit === 'sans' || retraite(a))), non: 'Vous ne touchez pas ces allocations.', r: R => { R.plancher = 2200; }, x: 'Montant du programme de 2022, compté pour chaque adulte allocataire. Non redit en 2026.' },
    { id: 'profits', n: 'Profits des entreprises réquisitionnés : presque plus de dividendes', s: 'h', u: ['a', 'b'], q: v => v.revcap > v.interets, non: 'Pas de dividendes indiqués.', r: R => { R.dividendes = 0.10 / 0.75; }, x: 'Hypothèse du site, la même que pour ses résultats nationaux : l\'impôt sur les bénéfices passe de 25 à 90 %. Un dividende de 100 € tombe à 13 €. La perte de valeur des actions, elle, n\'est pas comptée.' },
    { id: 'transport', n: 'Transports en commun gratuits', s: 'h', u: ['d'], q: v => v.transport > 0, non: 'Indiquez dans « Affiner » ce que vous payez pour les transports.', r: R => R.vie.push(v => 12 * v.transport), x: 'Mesure comptée par le modèle du site, mais nous ne l\'avons pas retrouvée dans ses textes de 2026.' }
  ],
  droits: [
    { k: 'emploi', n: 'Licenciements interdits', s: 'c', q: v => un(v, salarie), x: 'Votre emploi serait protégé. Aucun effet direct sur le revenu.' },
    { k: 'temps', n: 'Moins d\'heures de travail sans perte de salaire', s: 'h', q: v => un(v, salarie), x: 'Aucune durée donnée. Hypothèse du site : 32 heures par semaine, soit trois heures de moins.' }
  ], age: 'arthaud', mois: MOIS.loi
};

P.rn = {
  lignes: [
    { id: 'jeunes', n: 'Plus d\'impôt sur le revenu avant 30 ans, jusqu\'à 4 SMIC', s: 'c', u: ['a', 'b'], q: v => un(v, a => a.age < 30 && travaille(a)), non: 'Réservé aux moins de 30 ans qui travaillent.', r: R => { R.jeunes = true; }, x: v => v.base.ir > -1 ? 'Vous ne payez déjà pas d\'impôt sur le revenu : la mesure ne change rien pour vous.' : 'Hypothèse du site : la règle s\'applique à chaque personne, et seule la part au-dessus de 4 SMIC (6 008 € nets par mois) reste imposée.' },
    { id: 'part', n: 'Une part fiscale entière dès le deuxième enfant', s: 'c', u: ['a'], q: v => v.enfants.length > 1, non: 'Il faut au moins deux enfants à charge.', r: R => { R.partDeux = true; }, x: v => v.base.ir > -1 ? 'Vous ne payez pas d\'impôt sur le revenu : la mesure ne change rien pour vous.' : 'Aujourd\'hui, le deuxième enfant compte pour une demi-part. Le gain est limité à 1 847 € par demi-part, comme dans la loi actuelle.' },
    { id: 'veuf', n: 'Une demi-part de plus pour les veufs et les veuves', s: 'c', u: ['a'], q: v => v.veuf && !v.couple, non: 'Vous n\'avez pas indiqué être veuf ou veuve.', r: R => { R.veuf = true; }, x: 'Elle réduit l\'impôt et peut aussi faire baisser la CSG sur la pension. Hypothèse du site : gain limité à 1 103 €, comme la demi-part qui existe déjà.' },
    { id: 'abattement', n: 'Abattement de 10 % des retraités remis à son ancien niveau', s: 'c', u: ['k'], q: v => un(v, retraite), non: 'Vous n\'êtes pas à la retraite.', r: R => { R.abattementPensions = 4537; }, x: 'Le budget 2027 l\'a limité à 1 000 € par foyer. Il reviendrait à 4 537 €.' },
    { id: 'trois', n: 'Trois enfants ou plus : bonus de pension pour la mère seulement', s: 'h', u: ['d', 'f'], q: v => un(v, retraite) && v.trois !== '', non: v => un(v, retraite) ? 'Indiquez dans « Affiner » si vous avez eu trois enfants ou plus.' : 'Vous n\'êtes pas à la retraite.', r: R => R.pensions.push((a, v) => { const mere = (v.trois === 'mere') === (a.i === 0); a.brut *= mere ? 1.12 / 1.10 : 1 / 1.10; }), x: v => 'La mère passe de 10 à 12 % de bonus. Le bonus du père disparaît peu à peu. Hypothèse du site : il a disparu en 2032' + (v.couple ? ', et l\'autre personne du couple est l\'autre parent.' : '.') },
    { id: 'fortune', n: 'Impôt sur la fortune financière à la place de l\'impôt immobilier', s: 'c', u: ['a', 'h'], q: v => v.logement + v.immo + v.epargne >= 1300000, non: 'Pas de patrimoine de plus de 1,3 million d\'euros indiqué.', r: R => { R.fortune = 'financiere'; }, x: 'La résidence principale ne compte plus, l\'épargne et les actions comptent. Barème de 2022, le seul détaillé.' },
    { id: 'prime', n: 'Prime d\'activité pour les étudiants qui travaillent', s: 'n', u: ['b'], q: v => etudiant(v) && v.net > 0, non: v => etudiant(v) ? 'Indiquez ce que vous rapporte un petit emploi.' : 'Vous n\'êtes pas étudiant.', r: R => { R.primeEtudiant = true; }, x: 'Taux lus dans une source secondaire, non vérifiés : 20 % du salaire jusqu\'à 200 € par mois, 30 % jusqu\'à 300 € pour les boursiers.' },
    { id: 'cvec', n: 'Fin de la contribution étudiante de 105 €', s: 'c', u: ['b', 'g'], q: v => etudiant(v) && v.bourse === '', non: v => etudiant(v) ? 'Les boursiers ne la paient déjà pas.' : 'Vous n\'êtes pas étudiant.', r: R => R.vie.push(() => 105), x: 'Elle se paie une fois par an avant l\'inscription.' },
    H.energie('tva', 'TVA à 5,5 % sur l\'électricité et le gaz', 1 - 1.055 / 1.20, true, ['a']),
    { id: 'tvacarburant', n: 'TVA à 5,5 % sur les carburants', s: 'c', u: ['a'], q: v => litres(v) > 0, non: 'Pas de voiture à essence ou au gazole.', r: R => R.vie.push(v => (1 - 1.055 / 1.20) * pompe(v) * litres(v)), x: v => 'Le litre baisse de ' + Math.round(100 * (1 - 1.055 / 1.20) * pompe(v)) + ' centimes si toute la baisse arrive à la pompe. Consommation : ' + kmx(v) + '.' },
    H.certificats('certificats', 'Fin des certificats d\'économies d\'énergie sur les carburants', ['m']),
    H.produits('tvazero', 'TVA à 0 % sur cent produits de première nécessité', ['a'], 'Moyenne : les 3,5 Md€ annoncés divisés par le nombre d\'habitants, soit 51 € par personne et par an. La liste des produits n\'est pas publiée.'),
    H.prof('prof', 'Enseignants : 3 % de plus par an pendant cinq ans', 'h', a => (Math.pow(1.03, 5) - 1) * a.net0 / a.q, 'Promesse de 2022, non redite depuis : le site la garde comme hypothèse.', ['g']),
    { id: 'priorite', n: 'Aides réservées aux Français ou après cinq ans de travail', s: 'c', u: ['a', 'j'], q: v => v.nation === 'nouveau', non: 'Ne change rien pour un foyer français, ou après cinq ans de travail à temps plein.', r: R => { R.priorite = true; }, x: 'Après une révision de la Constitution, à partir de 2028. Votre foyer perdrait les aides aux familles et au logement. Le RSA et la prime d\'activité demandent déjà cinq ans de séjour.' },
    { id: 'capital', n: 'Autres hausses d\'impôts sur les ménages', s: 'h', flou: true, u: ['a'], q: v => v.revcap > 0, non: 'Pas de revenus de placements indiqués.', r: R => { R.capitalPlus += 0.009; }, x: 'Il reste 2 Md€ de hausses annoncées sans détail. Le site les met sur les revenus du capital.' },
    { id: 'secu', n: 'Sécurité sociale : autres économies', s: 'h', flou: true, u: ['a'], q: v => v.base.fam > 0 || v.base.apl > 0, non: 'Vous ne touchez ni allocations familiales ni aide au logement.', r: R => { R.prestations *= 1 - 10.1 / 41; }, x: 'Dix milliards d\'économies, soit environ 25 % des prestations familiales et des aides au logement.' + FLOU },
    { id: 'minima', n: 'Minimum vieillesse, handicap et familles : 9,6 milliards de plus', s: 'h', flou: true, hausse: true, u: ['a'], q: v => v.base.fam > 0 || un(v, a => a.sit === 'aah') || (!v.nation && un(v, a => a.age >= 65) && v.adultes.every(a => retraite(a) || a.sit === 'sans') && (v.base.total - v.base.apl) / 12 < LOI.aspa[+v.couple] * (1 + 9.6 / 41.6)), non: 'Vous ne touchez pas ces aides.', r: R => { R.famille *= 1 + 9.6 / 41.6; R.aspaAah *= 1 + 9.6 / 41.6; }, x: 'Hausse annoncée sans règle. Le site la répartit en proportion de ce que vous touchez, soit environ 23 %.' }
  ],
  droits: [
    { k: 'une', n: 'Maison familiale transmise sans droits jusqu\'à 850 000 €', s: 'c', q: () => true, x: 'Par succession, d\'après la dernière annonce.' },
    { k: 'une', n: 'Permis de conduire gratuit l\'année de ses 18 ans', s: 'c', q: v => v.age <= 18 || enfants(v, 10, 17) > 0, x: 'Environ 1 000 €, avec un casier judiciaire vierge.' },
    { k: 'epargne', n: 'Épargne retraite obligatoire : environ 500 € par an', s: 'c', q: v => un(v, a => salarie(a) && a.age <= 52), x: 'Argent bloqué jusqu\'à la retraite, financé en redirigeant d\'autres contributions.' },
    { k: 'pret', n: 'Prêt à taux zéro de 100 000 €, effacé au troisième enfant', s: 'c', q: v => v.age < 35 && un(v, travaille), x: 'Pour les jeunes couples dont un parent est français.' },
    { k: 'droit', n: 'Hausse de salaire de 10 % sans cotisations, si l\'employeur l\'accepte', s: 'c', q: v => un(v, a => a.sit === 'prive' && a.net0 < 3 * SMIC), x: 'Rien d\'automatique : le site ne compte donc aucun gain.' },
    { k: 'perte', n: 'Partir avec des trimestres manquants coûterait quatre fois plus cher', s: 'c', q: v => un(v, travaille), x: '5 % de pension en moins par trimestre manquant, contre 1,25 % aujourd\'hui.' }
  ], age: 'rn', mois: MOIS.loi
};

P.lisnard = {
  lignes: [
    { id: 'net', n: 'Salaire net : environ 10 % de plus', s: 'c', u: ['a'], q: v => un(v, a => a.sit === 'prive'), non: v => un(v, travaille) ? 'Les 10 % concernent les salariés du privé : voir la ligne suivante.' : 'Vous ne travaillez pas.', r: R => R.salaires.push(a => { if (a.sit === 'prive') a.coupe += 0.10 * a.net; }), x: 'Par une baisse de cotisations et de CSG. Exemple du candidat : 250 € de plus pour 2 500 € nets. Il parle de 400 € à terme, sans date.' },
    { id: 'csg', n: 'CSG : trois points de moins pour les agents publics et les indépendants', s: 'h', u: ['c', 'd'], q: v => un(v, a => a.sit === 'public' || a.sit === 'indep'), non: 'Déjà comprise dans la hausse du salaire net des salariés du privé.', r: R => R.salaires.push(a => { if (a.sit === 'public' || a.sit === 'indep') a.coupe += 0.03 * 0.9825 * a.brut; }), x: 'Le candidat parle des actifs en général. Hypothèse du site : sans les mêmes cotisations, les agents publics et les indépendants ne gagnent que la baisse de CSG.' },
    { id: 'quotient', n: 'Quotient familial sans plafond', s: 'c', u: ['d', 'i'], q: v => v.enfants.length > 0, non: 'Il faut des enfants à charge.', r: R => { R.plafondQuotient = false; }, x: 'Aujourd\'hui, l\'avantage fiscal des enfants est limité à 1 847 € par demi-part. Le gain n\'existe qu\'à partir d\'environ 7 000 € nets par mois à deux.' },
    { id: 'heures', n: 'Heures supplémentaires payées 10 % de plus au lieu de 25 %', s: 'c', u: ['k'], q: v => v.hsup > 0 && v.sit === 'prive', non: 'Vous n\'avez pas indiqué d\'heures supplémentaires.', r: R => R.salaires.push((a, v) => { if (a.i === 0 && a.sit === 'prive') a.net -= 0.15 * a.brut / 151.67 * 0.9 * v.hsup; }), x: 'Perte comptée si aucun accord de votre branche ne prévoit mieux.' },
    { id: 'pension', n: 'Pensions au-dessus de 2 200 € : hausse plus faible que les prix', s: 'h', u: ['f'], q: v => un(v, a => retraite(a) && a.brut > 2200), non: v => un(v, retraite) ? 'Votre pension brute ne dépasse pas 2 200 €.' : 'Vous n\'êtes pas à la retraite.', r: R => R.pensions.push(a => { if (a.brut > 2200) a.brut = Math.max(2200, a.brut * 0.957); }), x: 'Ni la durée ni l\'ampleur ne sont données. Hypothèse du site : la moitié de l\'inflation pendant cinq ans, soit 4,3 % de pouvoir d\'achat en moins en 2032.' },
    H.prof('prof', 'Enseignants : 20 % de plus avec un nouveau contrat', 'c', a => 0.20 * a.net0 / a.q, 'En cinq ans, pour ceux qui acceptent le nouveau contrat : plus de présence et une évaluation.', ['d']),
    { id: 'electricite', n: 'Taxe d\'État sur l\'électricité supprimée', s: 'c', u: ['c', 'd'], q: () => true, r: R => R.vie.push(v => 0.036 * elec(v) / 0.325), x: v => 'Environ 3,6 centimes de moins par kWh. ' + facture(v) + ' Le candidat annonce 300 € par foyer : cela correspond à un logement chauffé à l\'électricité.' },
    H.certificats('certificats', 'Certificats d\'économies d\'énergie suspendus sur les carburants', ['d']),
    { id: 'ifi', n: 'Impôt sur la fortune immobilière supprimé', s: 'c', u: ['d'], q: v => v.base.fortune < 0, non: 'D\'après vos réponses, vous ne payez pas cet impôt.', r: R => { R.fortune = 'zero'; }, x: 'Annoncé le 10 novembre 2026, non repris à Lyon en décembre.' },
    { id: 'etrangers', n: 'Étrangers : dix ans de présence avant les aides', s: 'c', u: ['c'], q: v => v.nation === 'nouveau' || v.nation === 'cinq', non: 'Ne change rien pour un foyer français, ou après dix ans de présence.', r: R => { R.residence = true; }, x: 'Les aides non liées aux cotisations sont supprimées avant dix ans de résidence régulière : familles, logement, RSA et prime d\'activité.' },
    { id: 'minima', n: 'Allocation sociale unique et plafonnée : RSA, prime d\'activité, minima', s: 'h', flou: true, u: ['a', 'b'], q: v => (v.base.min > 0 && !un(v, retraite)) || v.base.pa > 0, non: 'Vous ne touchez ni RSA ni prime d\'activité. Le candidat n\'annonce rien sur l\'allocation handicap : rien n\'est compté.', r: R => { R.minima *= 1 - 20 / 42; }, x: 'Le plafond n\'est pas chiffré. Le site compte 20 Md€ d\'économies, soit environ 48 % de ces aides.' + FLOU },
    { id: 'aides', n: 'Allocation sociale unique et plafonnée : familles et logement', s: 'h', flou: true, u: ['a', 'b'], q: v => v.base.fam > 0 || v.base.apl > 0, non: 'Vous ne touchez ni allocations familiales ni aide au logement.', r: R => { R.prestations *= 1 - 10 / 41; }, x: 'Le site compte 10 Md€ d\'économies, soit environ 24 % de ces aides.' + FLOU },
    { id: 'chomage', n: 'Économies sur l\'assurance chômage', s: 'h', flou: true, u: ['a'], q: v => un(v, a => a.sit === 'chomage'), non: 'Vous n\'êtes pas au chômage.', r: R => { R.indemnites *= 1 - 6 / 38; }, x: 'Le site compte 6 Md€ d\'économies, soit environ 16 % des allocations.' + FLOU }
  ],
  droits: [
    { k: 'epargne', n: 'Trois points de cotisation placés à votre nom', s: 'c', q: v => un(v, travaille), x: v => 'Environ ' + eur(somme(v.adultes.filter(travaille), a => 0.03 * 12 * a.brut)) + ' par an d\'épargne bloquée jusqu\'à la retraite, prise sur la cotisation actuelle.' },
    { k: 'une', n: 'Plus de droits de succession entre parents et enfants', s: 'c', q: () => true, x: 'Aujourd\'hui, chaque enfant ne paie rien jusqu\'à 100 000 € par parent.' },
    { k: 'une', n: 'Plus de droits de mutation à l\'achat d\'un logement', s: 'c', q: v => v.loge !== 'proprio', x: 'Environ 12 000 € de moins pour un logement ancien de 200 000 €.' }
  ], age: 'lisnard', mois: MOIS.loi
};

P.philippe = {
  lignes: [
    { id: 'naissance', n: 'Jusqu\'à 3 000 € d\'impôt en moins par an après une naissance', s: 'c', u: ['a', 'i'], q: v => enfants(v, 0, 2) > 0 && un(v, travaille), non: 'Il faut un enfant de moins de trois ans et un revenu du travail.', r: R => { R.naissance = true; }, x: v => v.base.ir > -1 ? 'Vous ne payez pas d\'impôt sur le revenu : la mesure ne change rien pour vous.' : 'Pendant trois ans. Hypothèse du site : 3 000 € par foyer, et non par enfant.' },
    { id: 'allocation', n: 'Une allocation unique de 350 € au plus par enfant, dès le premier', s: 'h', u: ['a', 'i'], q: v => enfants(v, 0, 19) > 0, non: 'Il faut des enfants à charge.', r: R => { R.unique = true; }, x: 'Elle remplace les allocations familiales, sans dépense de plus : il y a donc des gagnants et des perdants. Seul le maximum est publié. Hypothèses du site : 350 € pour les revenus modestes, puis de moins en moins jusqu\'à zéro vers 2 200 € de niveau de vie ; elle compte dans les ressources du RSA et de la prime d\'activité, comme les allocations familiales d\'aujourd\'hui.', hors: 'uniqueHors' },
    H.prof('prof', 'Enseignants : 20 % de plus en cinq ans', 'c', a => 0.20 * a.net0 / a.q, 'C\'est une moyenne promise pour la fin du mandat, d\'abord en milieu de carrière.', ['h']),
    { id: 'loyers', n: 'Impôt à taux unique sur les loyers perçus', s: 'h', u: ['f'], q: v => v.loyers > 0, non: 'Vous n\'avez pas indiqué de loyers reçus.', r: R => { R.loyersTaux = 0.314; }, x: 'Pour les locations longues. Taux non écrit. Hypothèse du site : 31,4 %, comme les dividendes.' },
    { id: 'etrangers', n: 'Aides aux étrangers : une durée de présence exigée', s: 'h', u: ['e'], q: v => v.nation === 'nouveau', non: 'Ne change rien pour un foyer français, ou en France depuis plus de cinq ans.', r: R => { R.priorite = true; }, x: 'Le candidat veut s\'aligner sur la moyenne européenne, sans donner la durée. Hypothèse du site : cinq ans, pour les aides aux familles et au logement.' },
    { id: 'minima', n: 'Aides sous condition de ressources : économies annoncées', s: 'h', flou: true, u: ['e'], q: v => (v.base.min > 0 && !un(v, retraite)) || v.base.pa > 0, non: 'Vous ne touchez ni RSA ni prime d\'activité.', r: R => { R.minima *= 1 - 6 / 42; }, x: 'Le site compte 6 Md€ d\'économies, soit environ 14 % de ces aides.' + FLOU }
  ],
  droits: [
    { k: 'perte', n: 'Trois jours non payés au début de chaque arrêt maladie', s: 'c', q: v => un(v, salarie), x: v => { const a = v.adultes.find(salarie); return 'Jusqu\'à ' + eur(a.net0 * (a.sit === 'public' ? 2 : 3) / 30) + ' de moins par arrêt' + (a.sit === 'public' ? ' : un agent public perd déjà un jour.' : ', si votre employeur paie aujourd\'hui ces trois jours.'); } },
    { k: 'droit', n: 'Heures au-delà de 35 heures sans impôt ni cotisations salariales', s: 'c', q: v => un(v, a => a.sit === 'prive'), x: 'Presque rien pour qui en fait déjà : elles sont déjà largement exonérées. Deux heures de plus par semaine au SMIC rapporteraient environ 123 € par mois.' },
    { k: 'une', n: 'Plus de droits de mutation pour un premier achat avant 35 ans', s: 'c', q: v => v.age < 35 && v.loge !== 'proprio', x: 'Environ 7 000 € de moins pour 100 000 €, d\'après le candidat.' },
    { k: 'une', n: 'Travailler à 80 % payé 100 % pendant deux mois après un congé parental', s: 'c', q: v => v.age < 45 && un(v, salarie), x: 'Une fois par naissance.' },
    { k: 'epargne', n: '500 € versés sur un plan d\'épargne retraite au premier emploi', s: 'c', q: v => v.age < 25, x: 'Une seule fois, argent bloqué.' }
  ], age: 'philippe', mois: a => a < 50 ? 12 : MOIS.loi(a), moisSource: 'c'
};

P.villepin = {
  lignes: [
    { id: 'net', n: 'Salaire net : 3,5 % de plus en 2032, 7 % en 2037', s: 'c', u: ['a', 'c'], q: v => un(v, a => a.sit === 'prive'), non: v => un(v, travaille) ? 'Le candidat ne parle que des salariés : rien de compté pour les agents publics et les indépendants.' : 'Vous ne travaillez pas.', r: R => R.salaires.push(a => { if (a.sit === 'prive') a.coupe += 0.035 * a.net; }), x: 'Promis : 200 € par mois en moyenne au bout de dix ans. Hypothèse du site : la moitié du chemin en 2032.' },
    { id: 'csg', n: 'CSG plus élevée sur les pensions', s: 'h', u: ['a', 'c'], q: v => un(v, retraite) && v.base.pens > 0 && un(v, a => retraite(a) && a.net0 < a.brut), non: v => un(v, retraite) ? 'Votre pension est exonérée de CSG : le site suppose qu\'elle le reste.' : 'Vous n\'êtes pas à la retraite.', r: R => { R.csgPensionsPlus = 0.055; }, x: 'Le candidat dit que « les retraites contribueront », sans taux. Hypothèse du site : 5,5 points de plus en 2032, à mi-chemin d\'une hausse étalée sur dix ans.' },
    { id: 'abattement', n: 'Abattement de 10 % retiré aux pensions de plus de 2 000 €', s: 'c', u: ['d'], q: v => un(v, a => retraite(a) && a.brut > 2000), non: v => un(v, retraite) ? 'Votre pension brute ne dépasse pas 2 000 €.' : 'Vous n\'êtes pas à la retraite.', r: R => { R.abattementMax = 2000; }, x: 'La loi le limite déjà à 1 000 € par foyer depuis 2027 : la perte est donc de 110 à 300 € par an.' },
    { id: 'bareme', n: 'Barème de l\'impôt sur le revenu allégé', s: 'h', u: ['b', 'e'], q: v => v.base.ir < -60, non: 'Vous ne payez pas d\'impôt sur le revenu.', r: R => { R.baisseImpot = 0.18; }, x: 'Il rend un tiers de ce que rapporte la fin des avantages fiscaux. Hypothèse du site : 18 % d\'impôt en moins.' },
    { id: 'credits', n: 'Crédits d\'impôt supprimés : emploi à domicile, garde, dons', s: 'h', u: ['b', 'e'], q: v => v.domicile + v.garde + v.dons > 0, non: 'Vous n\'en avez indiqué aucun : ajoutez-les dans « Affiner » si vous en avez.', r: R => { R.credits = 0; }, x: 'Le candidat supprime tous les avantages fiscaux en cinq ans, sans publier la liste. Hypothèse du site : ceux-ci en font partie.' },
    { id: 'niches', n: 'Autres avantages fiscaux supprimés', s: 'h', flou: true, u: ['b', 'e'], q: v => v.base.ir < -100 || v.domicile + v.garde > 0, non: 'Vous ne payez pas d\'impôt sur le revenu.', r: R => R.vie.push(w => { const brut = -w.base.ir + connus(w); return -Math.max(0, 0.40 * brut - connus(w)); }), x: 'Le site compte 40 Md€ d\'avantages supprimés pour les ménages, soit en moyenne 40 % de l\'impôt payé. On retire ceux que vous avez indiqués. Votre vraie perte dépend des avantages dont vous profitez.' },
    { id: 'benevole', n: 'Retraités engagés dans une association : 10 % d\'impôt en moins', s: 'c', u: ['a'], q: v => v.benevole && un(v, retraite), non: 'Vous n\'avez pas indiqué être un retraité bénévole.', r: R => { R.benevole = true; }, x: 'La preuve de l\'engagement n\'est pas précisée.' },
    { id: 'capital', n: 'CSG plus élevée sur les placements et les loyers', s: 'h', u: ['a', 'c'], q: v => v.revcap + v.loyers > 0, non: 'Pas de revenus de placements ni de loyers indiqués.', r: R => { R.capitalPlus += 0.055; }, x: 'Hypothèse du site : 5,5 points de plus en 2032. Le livret A et les livrets exonérés ne sont pas touchés.' },
    { id: 'isf', n: 'Impôt sur la fortune rétabli à partir de 2,2 millions d\'euros', s: 'c', u: ['a', 'b'], q: v => v.logement + v.immo + v.epargne >= 1300000, non: 'Pas de patrimoine de plus de 1,3 million d\'euros indiqué.', r: R => { R.fortune = 'haut'; }, x: 'Sur tout le patrimoine sauf l\'entreprise. Il remplace l\'impôt sur la fortune immobilière.' },
    { id: 'participation', n: 'Participation : 1 € aux salariés pour 2 € de dividendes', s: 'h', u: ['a'], q: v => v.adultes.some(a => part(a, v) > 0), non: v => v.sit === 'prive' ? 'Votre entreprise compte moins de 50 salariés.' : 'Réservée aux salariés du privé.', r: R => R.vie.push(v => 12 * somme(v.adultes, a => part(a, v))), x: v => 'Hypothèse du site : 48 € par mois et par salarié en moyenne, soit environ 80 € dans une entreprise de plus de 50 salariés et rien ailleurs. Très inégal d\'une entreprise à l\'autre.' + (v.sit === 'prive' && !v.grande ? ' Dites dans « Affiner » si la vôtre compte plus de 50 salariés.' : '') },
    H.prof('prof', 'Enseignants : au moins 10 % de plus', 'c', a => 0.10 * a.net0 / a.q, 'Promis pour tous les enseignants.', ['e']),
    H.indexation('public', ['e']),
    H.energie('electricite', 'Électricité facturée au coût de production : −15 %', 0.15, false, ['a', 'b'], ' Le prix plancher du gaz n\'ajouterait rien aux prix de janvier 2027.'),
    { id: 'sante', n: 'Reste à charge de santé plafonné selon le revenu', s: 'h', moy: true, u: ['a'], q: () => true, r: R => R.vie.push(v => 44 * v.adultes.length), x: 'Moyenne par adulte : aucun seuil n\'est publié.' },
    H.prix('tva', 'TVA réduite supprimée, sauf sur l\'essentiel', 'prixVillepin', ['b', 'e'], 'Effet moyen sur les prix tiré du modèle du site : restaurants, travaux et sorties passent au taux normal.')
  ],
  droits: [
    { k: 'pret', n: 'Bourse de 400 € par mois, à rembourser plus tard', s: 'c', q: v => v.age <= 25, x: 'Un à deux ans, sans intérêts, sous condition de revenus. C\'est un prêt : il n\'est pas compté comme un gain.' },
    { k: 'emploi', n: 'Un emploi ou une formation garantis entre 18 et 25 ans', s: 'c', q: v => v.age <= 25 && un(v, a => a.sit === 'sans' || a.sit === 'chomage'), x: 'Pour les jeunes sans emploi ni formation.' },
    { k: 'une', n: 'Héritages : rien à payer jusqu\'à 1 million d\'euros par enfant', s: 'c', q: () => true, x: 'Puis 50 %, et 60 % au-delà de 5 millions. Hypothèse du site : seuil compté par enfant.' },
    { k: 'epargne', n: 'Une part de retraite placée, environ 500 € par an', s: 'h', q: v => un(v, travaille), x: 'Argent bloqué sur un compte individuel, financé par l\'État.' },
    { k: 'droit', n: 'Retraite à l\'âge choisi, par points', s: 'c', q: v => un(v, a => !retraite(a)), x: 'Soumise à référendum après 2028. La pension dépendrait des points : rien n\'est calculable aujourd\'hui.' }
  ], age: 'villepin', mois: MOIS.loi
};
function part(a, v) { return a.sit !== 'prive' ? 0 : a.i || !v.grande ? 48 : v.grande === 'oui' ? 80 : 0; } // participation : l'entreprise de l'autre personne n'est pas connue, on compte la moyenne
function connus(v) { return 0.5 * Math.min(v.domicile, Math.min(15000, 12000 + 1500 * v.enfants.length)) + 0.5 * Math.min(v.garde, 3500 * enfants(v, 0, 5)) + 0.66 * v.dons; }

/* ---------- Sources affichées sous chaque ligne ---------- */
const S = {
  lfi: { a: ['L\'Avenir en commun 2027, l\'économie', 'https://www.lavenirencommun.org/programme/une-economie-au-service-des-besoins/'], b: ['Atelier insoumis, SMIC', 'https://atelier-insoumis.fr/programme/simulateur/smic/'], c: ['L\'Avenir en commun 2027, la révolution fiscale', 'https://www.lavenirencommun.org/programme/une-economie-au-service-des-besoins/faire-la-revolution-fiscale/'], d: ['Atelier insoumis, les 14 tranches', 'https://atelier-insoumis.fr/blog/programme-lfi-impot-sur-le-revenu-14-tranches/'], e: ['Contre-budget 2027, analyse de Bourse Direct', 'https://bourseendirect.com/mag/contre-budget-lfi-2027-106-milliards-recettes-verification'], f: ['Plan « Abolir la pauvreté », novembre 2026', 'https://www.lavenirencommun.org/plans/pauvrete/'], g: ['L\'Avenir en commun 2027, les retraites', 'https://www.lavenirencommun.org/pour-moi/retraites/'], h: ['Atelier insoumis, garantie d\'autonomie', 'https://atelier-insoumis.fr/blog/garantie-autonomie-jeunes-1337-euros/'], i: ['L\'Avenir en commun 2027, les parents', 'https://www.lavenirencommun.org/pour-moi/parents/'], j: ['L\'Avenir en commun 2027, la sécurité sociale', 'https://www.lavenirencommun.org/programme/mettre-en-securite-sociale/'], k: ['L\'Avenir en commun 2027, le logement', 'https://www.lavenirencommun.org/programme/fonder-la-6e-republique/garantir-le-droit-au-logement/'] },
  glucksmann: { a: ['Cahier de Noël, décembre 2026', 'https://cahierdenoel.glucks2027.fr/wp-content/plugins/cahierdenoel-contenu/fichiers/cahier-de-noel-glucks-2027.pdf'], b: ['Livret « Vie chère », 9 novembre 2026', 'https://glucks2027.fr/revolution-ecologique/vie-chere/'], c: ['Wiki Glucksmann, mesures datées (non officiel)', 'https://www.wikiglucksmann.fr/programme-raphael-glucksmann-2027.pdf'], d: ['Econostrum, 7 décembre 2026', 'https://econostrum.info/salaire-glucksmann-promet-jusqua-150-euros-de-plus/'] },
  roussel: { a: ['Nos propositions, site du candidat', 'https://www.fabienroussel2027.fr/pages/1rwsiNi7SAI0XvTGq0MO4N/nos-propositions'], b: ['Discours d\'Avion, 6 décembre 2026', 'https://lepcf.fr/Une-France-courage-une-France-honnete'], d: ['Travailleur alpin, 17 décembre 2026', 'https://travailleur-alpin.fr/2026/12/17/industrie-jeunesse-vie-chere-a-echirolles-fabien-roussel-marque-sa-difference/'], e: ['Mon vote 2027 (compilation)', 'https://monvote2027.fr/candidat/roussel'], f: ['Rapport du 21 août 2026 au conseil national du PCF', 'https://po.pcf.fr/wp-content/uploads/sites/40/2026/09/Rapport-F.-Roussel-CN210826.pdf'] },
  arthaud: { a: ['Dépliant, 3 novembre 2026', 'https://www.lutte-ouvriere.org/medias/document/fichiers/2026/11/Depliant-NA-3nov.pdf'], b: ['Brochure, mai 2026', 'https://www.lutte-ouvriere.org/medias/document/fichiers/2026/06/brochure_caravane_2026-01_-_couleur.pdf'], d: ['Poligraph (compilation), décembre 2026', 'https://poligraph.fr/elections/presidentielle-2027/candidats/nathalie-arthaud'], e: ['Programme de 2022', ''] },
  rn: { a: ['Plan de redressement, 6 octobre 2026', 'https://marinelepen.com/actualites/marine-le-pen-presente-un-plan-de-redressement-budgetaire-pour-la-france'], b: ['LCP, mesures pour les jeunes', 'https://lcp.fr/actualites/permis-de-conduire-gratuit-exoneration-d-impot-jusqu-a-30-ans-comment-le-rn-veut'], d: ['SeniorActu, réforme des retraites, 17 novembre 2026', 'https://www.senioractu.com/Marine-Le-Pen-presente-sa-reforme-des-retraites-age-de-depart-decote-pensions-capitalisation-ce-que-Bardella-et_a28359.html'], f: ['Conférence du 17 novembre 2026, transcription', 'https://pourquijevote.com/transcripts/5f9f02c5-39e1-4d3f-80fd-8b1c64761d7d'], g: ['Les programmes, fiche vérifiée', 'https://www.lesprogrammes.org/candidats/marine-le-pen/'], h: ['Tout sur mes finances, impôt sur la fortune financière', 'https://www.toutsurmesfinances.com/patrimoine/a/impot-sur-la-fortune-financiere-iff'], j: ['LCP, 15 novembre 2026', 'https://lcp.fr/actualites/permis-gratuit-apl-climatisation-des-ecoles-marine-le-pen-passe-son-brevet-presidentiel'], k: ['AFP, abattement des retraités, décembre 2026', 'https://www.boursedirect.fr/fr/actualites/categorie/politique/budget-le-rn-deposera-un-amendement-pour-retablir-totalement-l-abattement-des-retraites-annonce-le-pen-afp-41cac9cf3fa17587514e973bcab42ce44b03f129'], m: ['Selectra, promesses sur les carburants', 'https://selectra.info/energie/actualites/marche/presidentielle-2027-carburants-promesses-plein'] },
  lisnard: { a: ['Nouvelle Énergie, pouvoir d\'achat, 27 novembre 2026', 'https://www.unenouvelleenergie.fr/questions/que-propose-david-lisnard-pour-le-pouvoir-d-achat/'], b: ['Nouvelle Énergie, allocation unique', 'https://www.unenouvelleenergie.fr/questions/quel-candidat-veut-regrouper-les-aides-sociales-en-une-allocation-unique/'], c: ['LCP, annonces de Lyon, 14 décembre 2026', 'https://lcp.fr/actualites/presidentielle-2027-retraites-immigration-sante-que-propose-david-lisnard-446793'], d: ['Les programmes, fiche vérifiée', 'https://www.lesprogrammes.org/candidats/david-lisnard/'], f: ['Cabinet Kohen, pensions au-dessus de 2 200 €', 'https://kohenavocats.com/lisnard-retraites-desindexation-pensions-2200-euros-presidentielle-2027-constitution-droit-europeen/'], i: ['Nouvelle Énergie, natalité, juin 2025', 'https://www.unenouvelleenergie.fr/redresser-la-natalite-un-enjeu-national/'], k: ['Nouvelle Énergie, 35 heures (page non vérifiée)', 'https://www.unenouvelleenergie.fr/questions/quel-candidat-veut-assouplir-les-35-heures/'] },
  philippe: { a: ['Programme, famille, 18 novembre 2026', 'https://edouardphilippe.fr/programme/famille'], e: ['Programme, comptes publics', 'https://edouardphilippe.fr/programme/comptes-publics'], f: ['Programme, logement', 'https://edouardphilippe.fr/programme/logement'], h: ['Programme, école', 'https://edouardphilippe.fr/programme/ecole'], i: ['Annonces du 8 octobre 2026', 'https://edouardphilippe.fr/actualites/trois-principales-annonces-dedouard-philippe-a-lheure-de-verite'] },
  villepin: { a: ['Programme « Réussir à nouveau », novembre 2026', 'https://lafrancehumaniste.fr/programme/reussir-a-nouveau/chapitre-12.html'], b: ['Vingt propositions économiques', 'https://lafrancehumaniste.fr/programme/economie.html'], c: ['« La règle républicaine », 28 août 2026', 'https://lafrancehumaniste.fr/articles/big-bang-la-regle-republicaine.html'], d: ['Économie Matin, 13 décembre 2026', 'https://www.economiematin.fr/retraites-abattement-fiscal-10-pour-cent-dominique-de-villepin'], e: ['Les programmes, fiche vérifiée', 'https://www.lesprogrammes.org/candidats/dominique-de-villepin/'] }
};

/* ---------- Le ticket d'un candidat ---------- */
const POSTES = { sal: 'salaire', pens: 'pension', cho: 'allocation chômage', alloc: 'allocation handicap', bourse: 'bourse', cap: 'revenus du patrimoine', ir: 'impôt sur le revenu', fortune: 'impôt sur la fortune', fam: 'allocations familiales', min: 'RSA et minima', pa: 'prime d\'activité', apl: 'aide au logement', vie: 'dépenses' };
const txt = (x, v) => typeof x === 'function' ? x(v) : x || '';
// Chaque mesure est ajoutée à son tour : sa ligne est l'écart qu'elle crée, impôts et aides recalculés. La somme des lignes est donc exactement le total.
function ticket(id, v, options) {
  const R = F.regles(), sansFlou = options && options.sansFlou, lignes = [], non = []; let avant = F.budget(v, R), depart0 = avant.total;
  P[id].lignes.forEach(m => {
    if (sansFlou && m.flou) return;
    if (!m.q(v)) { if (m.non) non.push({ id: m.id, n: m.n, x: txt(m.non, v) }); return; }
    m.r(R, v); const apres = F.budget(v, R), an = apres.total - avant.total, detail = Object.keys(POSTES).map(k => ({ k, nom: POSTES[k], an: apres[k] - avant[k] })).filter(d => Math.abs(d.an) >= 6);
    const libre = m.hors ? F.budget(v, Object.assign({}, R, { [m.hors]: true })).total - apres.total : 0;
    const l = { id: m.id, n: m.n, s: m.s, moy: !!m.moy, flou: !!m.flou, hausse: !!m.hausse, an, detail, x: txt(m.x, v) + (libre > 60 ? ' Si elle n\'y comptait pas, vous toucheriez ' + eur(libre / 12) + ' de plus par mois.' : ''), u: (m.u || []).map(k => S[id][k]).filter(Boolean) };
    if (Math.abs(an) < 6 && libre <= 60) non.push({ id: m.id, n: m.n, x: m.id === 'garantie' && m.non ? txt(m.non, v) : l.x, nul: true }); else lignes.push(l);
    avant = apres;
  });
  const droits = P[id].droits.filter(d => d.q(v)).map(d => ({ k: d.k, n: d.n, s: d.s, x: txt(d.x, v) }));
  const actif = v.adultes[0].sit !== 'retraite' && v.age < 67, a0 = actif ? depart(v, AGES.loi) : null, a1 = actif && AGES[P[id].age] ? depart(v, AGES[P[id].age]) : null;
  return { id, lignes, non, droits, total: avant.total - depart0, budget: avant, retraite: actif ? { avant: a0, apres: a1 } : null, chomage: v.sit === 'chomage' || v.sit === 'prive' ? { avant: MOIS.loi(v.age), apres: P[id].mois(v.age), s: P[id].moisSource } : null };
}
// État de l'économie en 2032 (t : rang de l'année) pour un programme simulé R, face à la France sans changement : prix et salaires en écart cumulé depuis 2027, en %
function economie(R, ref, t) { let w = 0; for (let k = 1; k <= t; k++) w += R.wageG[k] - ref.wageG[k]; const prix = R.p[t] - ref.p[t]; return { prix, salaires: w - prix, u: R.u[t], emplois: R.dE[t], y: R.y[t] }; }
root.FOYER_MESURES = { economie, P, S, POSTES, ticket, depart, AGES, MOIS, ageTxt, litres, elec, gaz, soins, eur };
if (typeof module !== 'undefined' && module.exports) module.exports = root.FOYER_MESURES;
})(typeof window !== 'undefined' ? window : globalThis);
