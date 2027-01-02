/* Le calcul personnel de « Pour vous ».
   budget(v, R) dit ce qu'un foyer touche et paie en un an avec des règles R. Les règles de départ sont celles de la loi au 1er janvier 2027.
   Un candidat change quelques règles (commun/foyer-mesures.js) : l'effet d'une mesure est l'écart entre deux budgets, impôts et aides compris.
   Tout se calcule dans le navigateur, rien n'est envoyé. Pas de vieillissement : on garde la situation du visiteur et on lui applique les règles de 2032. */
(function (root) {
'use strict';
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const somme = (l, f) => l.reduce((s, x) => s + f(x), 0);
// Impôt d'un barème à tranches : [[haut de la tranche, taux en %], …]
const tranches = (x, T) => { let t = 0, bas = 0; for (const [haut, taux] of T) { if (x <= bas) break; t += (Math.min(x, haut) - bas) * taux / 100; bas = haut; } return t; };

/* ---------- Barèmes au 1er janvier 2027 ---------- */
const PLAFOND = 4075;            // plafond mensuel de la Sécurité sociale
const SMIC = 1501.94;            // SMIC net mensuel, 35 heures, depuis le 1er décembre 2026
const CSG = 0.9825 * 0.097;      // CSG et CRDS sur les salaires, en part du brut
const NET_PUBLIC = 0.808206, NET_PROF = 0.7982; // net ÷ brut d'un agent public (primes : 25,4 % du traitement) et d'un enseignant sans heures supplémentaires (8,1 %, comme dans « L'école et l'hôpital »)
const LOI = {
  ir: [[11855, 0], [30230, 11], [86438, 30], [185919, 41], [Infinity, 45]],
  quotient: 1847, quotientParent: 4356, quotientVeuf: 1103, // gain maximal par demi-part, premier enfant d'un parent seul, demi-part supplémentaire
  abattementPensions: 1000,      // plafond par foyer voté pour 2027 (4 537 € avant)
  csgPensions: [[13165, 3515, 0, 0], [17211, 4596, 0.043, 0.038], [26709, 7130, 0.074, 0.042], [Infinity, 0, 0.091, 0.059]], // revenu fiscal pour une part, par demi-part, taux total, part déductible
  capitalSociaux: 0.186, loyersSociaux: 0.172, // prélèvements sociaux sur les placements et sur les loyers
  fortune: [[800000, 0], [1300000, 0.5], [2570000, 0.7], [5000000, 1], [10000000, 1.25], [Infinity, 1.5]],
  rsa: [[651.69, 977.54, 1173.05], [977.54, 1173.05, 1368.56]], rsaEnfant: 260.68, logementRsa: [78.20, 156.41, 193.55],
  prime: 638.28, logementPrime: [76.59, 153.19, 189.57],
  aspa: [1062.37, 1649.34], aah: 1041.59,
  bourses: [1454, 2163, 3071, 3828, 4587, 5212, 5506, 6335], // par an, échelons 0 bis à 7
  loyers: { 1: [336.97, 406.40, 459.32, 66.65], 2: [293.68, 359.47, 404.49, 58.88], 3: [275.25, 333.67, 374.13, 53.62] }, // loyers pris en compte par l'aide au logement : seul, couple, 1 personne à charge, par personne en plus
  essence: { essence: 1.905, gazole: 1.985 }
};

/* ---------- Du net au brut ---------- */
const netPrive = b => b - (0.069 + 0.0401) * Math.min(b, PLAFOND) - 0.004 * b - 0.0972 * Math.max(0, Math.min(b, 8 * PLAFOND) - PLAFOND) - (b > PLAFOND ? 0.0014 * Math.min(b, 8 * PLAFOND) : 0)
  - 0.097 * (0.9825 * Math.min(b, 4 * PLAFOND) + Math.max(0, b - 4 * PLAFOND));
function brutPrive(net) { if (net <= 0.7915975 * PLAFOND) return net / 0.7915975; let a = PLAFOND, b = net * 2; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (netPrive(m) < net) a = m; else b = m; } return (a + b) / 2; }
const brutDe = a => a.sit === 'public' ? a.net / (a.prof ? NET_PROF : NET_PUBLIC) : a.sit === 'indep' ? a.net * 1.057 : brutPrive(a.net); // indépendant : assiette sociale, environ 1,06 fois le revenu net

/* ---------- Le foyer ---------- */
const TRAVAIL = ['prive', 'public', 'indep'], travaille = a => TRAVAIL.includes(a.sit), salarie = a => a.sit === 'prive' || a.sit === 'public';
const DEFAUT = { sit: 'prive', net: 2000, age: 40, couple: false, sit2: 'prive', net2: 0, enfants: [], loge: 'locataire', loyer: 600, zone: 2,
  quotite: 1, quotite2: 1, debut: 21, carriere: 'complete', veuf: false, trois: '', prof: false, penible: false, hsup: 0, grande: '', benevole: false,
  bourse: '', rattache: true, transport: 0, km: null, moteur: 'essence', elec: null, gaz: null, logement: 0, immo: 0, epargne: 0, revcap: 0, interets: 0, loyers: 0, domicile: 0, garde: 0, dons: 0, nation: '' };
function foyer(x) {
  const v = Object.assign({}, DEFAUT, x), seul = !v.couple;
  if (v.couple || (v.enfants || []).length || v.age >= 25) v.rattache = false; // en couple, parent ou à 25 ans, on n'est plus sur la déclaration de ses parents
  v.enfants = (v.enfants || []).slice().sort((a, b) => b - a);
  v.adultes = [{ i: 0, sit: v.sit, net: v.net, q: v.quotite || 1, age: v.age, prof: v.prof && v.sit === 'public' }].concat(seul ? [] : [{ i: 1, sit: v.sit2, net: v.net2, q: v.quotite2 || 1, age: v.age2 || v.age, prof: false }]);
  v.adultes.forEach(a => { if (travaille(a) && !(a.net > 0)) a.sit = 'sans'; // un travail qui ne rapporte rien : compté comme sans emploi
    if (salarie(a) && a.net < 0.93 * SMIC * a.q) a.q = Math.max(0.05, a.net / SMIC); // payé moins que le SMIC : c'est un temps partiel
    if (a.sit === 'sans') a.net = 0; if (a.sit === 'aah') a.net = LOI.aah; a.net0 = a.net; a.coupe = 0; a.deja = 0; if (travaille(a)) a.brut = brutDe(a); });
  v.uc = 1 + 0.5 * (v.adultes.length - 1 + v.enfants.filter(e => e >= 14).length) + 0.3 * v.enfants.filter(e => e < 14).length;
  v.personnes = v.adultes.length + v.enfants.length;
  // Retraités : on remonte du net au brut avec le taux de CSG qui correspond au revenu du foyer
  const P = v.adultes.filter(a => a.sit === 'retraite');
  if (P.length) { const R = regles(), pt = parts(v, R).total; for (const [s, demi, taux, ded] of LOI.csgPensions) { P.forEach(a => { a.brut = a.net / (1 - taux); }); if (revenus(v, v.adultes, R, taux, ded).rfr <= s + demi * 2 * (pt - 1)) break; } }
  const base = budget(v, regles()); v.base = base; v.niveau = base.total / v.uc; // revenu disponible par unité de consommation, règle de l'Insee
  return v;
}

/* ---------- Règles que les candidats modifient ---------- */
function regles() { return {
  salaires: [], pensions: [], chomage: [], allocations: 1, apl: 1, prestations: 1, famille: 1, minima: 1, indemnites: 1, aspaAah: 1, // multiplicateurs des aides
  partDeux: false, veuf: false, plafondQuotient: true, abattementPensions: LOI.abattementPensions, abattementMax: Infinity, jeunes: false, individuel: false,
  csgPensionsPlus: 0, baisseImpot: 0, naissance: false, credits: 1, benevole: false, capitalPlus: 0, capitalBareme: false, dividendes: 1, loyersTaux: null, fortune: 'ifi',
  garantie: 0, aspa: LOI.aspa, aah: LOI.aah, plancher: 0, jeunesRsa: false, unique: false, bourse: 1, allocationEtudiant: 0, primeEtudiant: false, priorite: false, residence: false, francais: false, sansModulation: false, vie: []
}; }

/* ---------- Impôt sur le revenu ---------- */
function parts(v, R) {
  const n = v.enfants.length, base = v.adultes.length, isole = base === 1 && n > 0;
  let demi = n ? 1 + (n > 1 ? (R.partDeux ? 2 * (n - 1) : 1 + 2 * (n - 2)) : 0) : 0; if (isole) demi += 1; // demi-parts des enfants, plus une pour le parent seul
  const veuf = R.veuf && v.veuf && base === 1 && !isole ? 1 : 0;
  const plafond = !R.plafondQuotient ? Infinity : isole ? LOI.quotientParent + (demi - 2) * LOI.quotient : demi * LOI.quotient;
  return { base, demi, veuf, total: base + (demi + veuf) / 2, plafond, plafondVeuf: veuf * LOI.quotientVeuf };
}
// Revenus imposables du foyer. taux et ded : CSG appliquée aux pensions
function revenus(v, A, R, taux, ded) {
  let net = 0, exonere = 0, pensions = 0, abatt = 0; const parAdulte = [];
  A.forEach(a => {
    let s = 0, p = 0, i = 0;
    if (salarie(a)) s = 12 * (a.net * (1 + 0.029 * 0.9825 * brutRatio(a)) + a.coupe - a.deja); // a.deja : CSG rendue qui était déjà imposée (2,4 points sur 9,2)
    else if (a.sit === 'chomage') s = 12 * a.net * (a.net > 1916 ? 1.03 : 1);
    else if (a.sit === 'indep') i = 12 * (a.net * 1.03 + a.coupe - a.deja);
    else if (a.sit === 'etudiant') s = Math.max(0, 12 * a.net - 3 * 1897.35); // un étudiant de moins de 26 ans ne déclare que la part au-dessus de trois SMIC mensuels
    else if (a.sit === 'retraite') p = 12 * a.brut * (1 - ded);
    const sn = s ? s - Math.min(s, borne(0.1 * s, 520, 14875)) : 0;
    let imp = sn + i;
    if (R.jeunes && a.age < 30 && imp > 0) { const an = 12 * (a.net + a.coupe), ex = imp * Math.min(1, 4 * 12 * SMIC / an); exonere += ex; imp -= ex; }
    net += imp; pensions += p; const sansAbattement = p / (1 - ded) / 12 > R.abattementMax; if (p) abatt += sansAbattement ? 0 : Math.max(Math.min(p, 464), 0.1 * p);
    parAdulte.push({ imp, p });
  });
  const ab = Math.min(pensions, Math.min(abatt, R.abattementPensions)), foncier = 0.7 * v.loyers; net += pensions - ab + foncier;
  const ages = A.filter(a => a.age >= 65).length; if (ages) net -= Math.min(net, ages * (net <= 18060 ? 2885 : net <= 29060 ? 1443 : 0));
  return { net, exonere, rfr: net + exonere + v.revcap, parAdulte, pensions, ab, foncier };
}
const brutRatio = a => a.brut && a.net0 ? a.brut / a.net0 : 1.263; // brut ÷ net de départ
const decote = (t, couple) => Math.max(0, t - Math.max(0, (couple ? 1513 : 915) - 0.4525 * t));
const leger = t => t < 61 ? 0 : t; // un impôt de moins de 61 € n'est pas réclamé
function impotLoi(v, r, R) {
  const q = parts(v, R), T = LOI.ir, seul = q.base * tranches(r.net / q.base, T), avecEnfants = q.base + q.demi / 2;
  let t = Math.max(avecEnfants * tranches(r.net / avecEnfants, T), seul - q.plafond);
  if (q.veuf) t = Math.max(q.total * tranches(r.net / q.total, T), t - q.plafondVeuf);
  return decote(t, v.couple);
}
// Barème à 14 tranches de La France insoumise (amendement I-316, octobre 2026), par personne
const IR14 = [[10653, 0], [15967, 5], [21294, 10], [28743, 15], [32968, 20], [36159, 25], [39652, 27.5], [45791, 32.5], [63893, 40], [104291, 45], [146015, 50], [261173, 55], [400000, 65], [Infinity, 70]];
const CSG14 = [[12000, 4], [18000, 7.8], [24000, 9], [30000, 9.8], [36000, 10.6], [48000, 11.2], [61000, 11.7], [80000, 19.3], [100000, 19.7], [130000, 20.2], [180000, 20.6], [260000, 20.9], [400000, 21.3], [Infinity, 21.6]]; // barème de CSG du site, calé sur les repères de LFI
const marginal = (x, T) => { for (const [haut, taux] of T) if (x <= haut) return taux / 100; return T[T.length - 1][1] / 100; };
function impot(v, A, r, R) {
  const reduit = t => { const dons = R.credits ? Math.min(t, 0.66 * v.dons) : 0; return t - dons; };
  const credits = R.credits * (0.5 * Math.min(v.domicile, Math.min(15000, 12000 + 1500 * v.enfants.length)) + 0.5 * Math.min(v.garde, 3500 * v.enfants.filter(e => e < 6).length));
  let t = impotLoi(v, r, R), csg = 0;
  if (R.individuel) { // chacun pour soi, 14 tranches, crédit par enfant, CSG progressive ; personne ne perd sous 4 000 € nets
    const n = v.enfants.length, credit = 1000 * Math.min(2, n) + 1500 * Math.max(0, n - 2), autres = (v.revcap + v.loyers) / A.length / 12, sous = a => a.net + autres <= 4000, petits = A.every(sous), communs = (r.foncier || 0) / A.length;
    const pens = A.map((a, i) => r.pensions ? r.parAdulte[i].p / r.pensions : 0), ages = A.filter(a => a.age >= 65).length, avant = A.map((a, i) => r.parAdulte[i].imp + r.parAdulte[i].p - r.ab * pens[i] + communs), tot = somme(avant, x => x) || 1, rab = tot - r.net;
    let neuf = 0; const X = []; A.forEach((a, i) => { const x = avant[i] - rab * avant[i] / tot; X.push(x); let u = decote(tranches(x, IR14), false); if (sous(a)) u = Math.min(u, decote(tranches(x, LOI.ir), false)); neuf += u; });
    csg = 12 * somme(A, a => a.csg);
    const loi = leger(t); neuf = leger(neuf) - credit; if (petits && neuf - csg > loi) neuf = loi + csg; t = neuf;
    return { ir: (t > 0 ? reduit(t) : t) - credits, csg, X, petits };
  }
  t = leger(t); if (R.baisseImpot) t *= 1 - R.baisseImpot; if (R.benevole && v.benevole && A.some(a => a.sit === 'retraite')) t *= 0.9;
  if (R.naissance && v.enfants.some(e => e < 3) && A.some(travaille)) t = Math.max(0, t - 3000);
  return { ir: reduit(t) - credits, csg };
}

/* ---------- Aides ---------- */
function familiales(v, r, R) { // allocations familiales, complément familial, prestation d'accueil, allocation de rentrée, par an
  const E = v.enfants, af = E.filter(e => e < 20), n = af.length, deux = !v.couple || v.adultes.every(travaille), res = r.rfr; let m = 0, hors = 0;
  if (n >= 2) { let b = 152.25 + (n > 2 ? 195.07 * (n - 2) : 0) + 76.13 * af.filter((e, i) => e >= 18 && !(n === 2 && i === 0)).length; const s = 6724 * (n - 2); b *= R.sansModulation || res <= 80700 + s ? 1 : res <= 107563 + s ? 0.5 : 0.25; m += 12 * b * R.allocations; }
  const grands = E.filter(e => e >= 3 && e < 21), k = E.length;
  if (grands.length >= 3) { const s = (deux ? 55217 : 45138) + 7523 * (k - 3), bas = (deux ? 27613 : 22573) + 3762 * (k - 3); if (res <= s) m += 12 * (res <= bas ? 297.26 : 198.16); }
  if (E.some(e => e < 3)) { const i = Math.min(k, 3) - 1, plein = [[31346, 41425], [37615, 47694], [45138, 55217]][i][+deux] + 7523 * Math.max(0, k - 3), part = [[37451, 49494], [44941, 56984], [53929, 65972]][i][+deux] + 8988 * Math.max(0, k - 3); m += 12 * (res <= plein ? 198.16 : res <= part ? 99.09 : 0); }
  const ecole = E.filter(e => e >= 6 && e < 18); if (ecole.length && res <= 29216 + 6742 * (k - 1)) hors += somme(ecole, e => e < 11 ? 426.87 : e < 15 ? 450.41 : 466.02);
  return { mensuelles: m, rentree: hors };
}
function aideLogement(v, A, r, R) { // par mois
  if (v.loge !== 'locataire' || !v.loyer) return 0;
  const n = v.enfants.length, couple = v.couple, Z = LOI.loyers[v.zone] || LOI.loyers[2], plaf = T => n ? T[2] + T[3] * (n - 1) : couple ? T[1] : T[0];
  const cap = plaf(Z), L = Math.min(v.loyer, cap), C = 61.29 + 13.90 * n, etu = A.length === 1 && A[0].sit === 'etudiant';
  let res = r.net + r.exonere + v.revcap; if (etu) res = Math.max(res, v.bourse !== '' ? 6900 : 8600);
  const TF = n ? [2.70, 2.38, 2.01, 1.85, 1.79, 1.73][Math.min(n, 6) - 1] : couple ? 3.15 : 2.83, R0 = n ? [8947, 9148, 9498, 9851, 10202, 10554][Math.min(n, 6) - 1] : couple ? 7501 : 5235;
  const rl = L / plaf(LOI.loyers[2]), TL = rl < 0.45 ? 0 : rl < 0.75 ? 0.45 * (rl - 0.45) : 0.135 + 0.68 * (rl - 0.75);
  const pp = Math.max(40.01, 0.085 * (L + C)) + (TF + TL) / 100 * Math.max(0, res - R0); let a = Math.max(0, L + C - pp - 5) * 0.995;
  const [bas, haut] = v.zone === 1 ? [3.4, 4] : [2.5, 3.1]; a *= borne((haut - v.loyer / cap) / (haut - bas), 0, 1); // loyer très élevé : l'aide s'éteint
  return a < 10 ? 0 : a * R.apl;
}
const forfait = (v, apl, T) => { const f = T[Math.min(3, v.personnes) - 1]; return v.loge === 'locataire' ? Math.min(apl, f) : f; }; // avantage logement compté dans les ressources : l'aide reçue, dans la limite d'un forfait
function rsa(v, A, r, ressources, apl, R) { // par mois
  const jeune = v.age < 25 && !v.enfants.length, etu = A.some(a => a.sit === 'etudiant'), vieux = A.every(a => a.age >= 65 || a.sit === 'retraite'), handicap = A.some(a => a.sit === 'aah');
  if (etu || vieux || handicap || (jeune && !(R.jeunesRsa && v.age >= 18))) return 0;
  const n = v.enfants.length, m = LOI.rsa[+v.couple][Math.min(n, 2)] + LOI.rsaEnfant * Math.max(0, n - 2), log = forfait(v, apl, LOI.logementRsa);
  return Math.max(0, m - ressources - log);
}
function prime(v, A, ressources, apl, R) { // prime d'activité, par mois
  const W = A.filter(a => travaille(a) || (a.sit === 'etudiant' && a.net > 1117.26)); if (!W.length || v.age < 18) return 0;
  const n = v.enfants.length, coef = v.couple ? 1.5 + 0.3 * Math.min(2, n) + 0.4 * Math.max(0, n - 2) : 1 + (n ? 0.5 + 0.3 * (n > 1) + 0.4 * Math.max(0, n - 2) : 0);
  const f = LOI.prime * coef, log = forfait(v, apl, LOI.logementPrime), gain = a => a.net + a.coupe + (a.csg || 0), w = somme(W, gain), bonus = somme(W, a => 240.63 * borne((gain(a) - 738.09) / (1726.38 - 738.09), 0, 1));
  const p = f + 0.5985 * w + bonus - Math.max(f, ressources + log); return p < 15 ? 0 : Math.min(p, f + bonus);
}

const longtemps = v => v.nation === '' || v.nation === 'dix'; // français, ou en France depuis plus de dix ans

/* ---------- Le budget d'une année ---------- */
function budget(v, R) {
  const A = v.adultes.map(a => Object.assign({}, a)), N = { sal: 0, pens: 0, cho: 0, alloc: 0, bourse: 0, cap: 0, ir: 0, fortune: 0, fam: 0, min: 0, pa: 0, apl: 0, vie: 0 };
  A.forEach(a => { if (travaille(a)) R.salaires.forEach(f => f(a, v)); if (a.sit === 'retraite') R.pensions.forEach(f => f(a, v)); if (a.sit === 'chomage') { a.net *= R.indemnites; R.chomage.forEach(f => f(a, v)); } if (a.sit === 'aah') a.net = R.francais && v.nation !== '' ? 0 : Math.max(R.aah * R.aspaAah, R.plancher); });
  A.forEach(a => { a.csg = 0; if (R.individuel && travaille(a)) { const b = 12 * a.brut * (a.net / a.net0); a.csg = (b * CSG - tranches(b, CSG14)) / 12; } });
  // CSG des pensions : elle dépend du revenu fiscal, qui dépend lui-même de la CSG
  const P = A.filter(a => a.sit === 'retraite'), pt = parts(v, R).total; let r = revenus(v, A, R, 0, 0);
  if (P.length) for (const [s, demi, taux, ded] of LOI.csgPensions) { r = revenus(v, A, R, taux, ded); if (r.rfr <= s + demi * 2 * (pt - 1)) {
    P.forEach(a => { a.net = a.brut * (1 - taux - (taux ? R.csgPensionsPlus : 0)); if (a.plancher && a.net < a.plancher) { a.net = a.plancher; a.brut = a.net / (1 - taux); } }); break; } }
  if (P.some(a => a.plancher)) r = revenus(v, A, R, 0.043, 0.038).rfr <= LOI.csgPensions[1][0] + LOI.csgPensions[1][1] * 2 * (pt - 1) ? revenus(v, A, R, 0.043, 0.038) : revenus(v, A, R, 0.074, 0.042);
  const I = impot(v, A, r, R);
  N.sal = 12 * somme(A.filter(a => travaille(a) || a.sit === 'etudiant'), a => a.net + a.coupe + a.csg); N.pens = 12 * somme(P, a => a.net); N.cho = 12 * somme(A.filter(a => a.sit === 'chomage'), a => a.net); N.alloc = 12 * somme(A.filter(a => a.sit === 'aah'), a => a.net);
  N.ir = -I.ir;
  const etudiants = A.filter(a => a.sit === 'etudiant'), echelon = v.bourse === '' ? 0 : LOI.bourses[+v.bourse];
  if (etudiants.length) N.bourse = Math.max(echelon * R.bourse, 12 * R.allocationEtudiant);
  // Revenus du capital et loyers
  const tmi = R.individuel ? marginal(r.net / A.length, IR14) : marginal(r.net / parts(v, R).total, LOI.ir);
  const cap = v.revcap - (1 - R.dividendes) * Math.max(0, v.revcap - v.interets), taxe = () => Math.max(0, leger(impotLoi(v, { net: r.net + cap }, R)) - leger(impotLoi(v, r, R)));
  let surCap = cap ? Math.min(0.128 * cap, taxe()) : 0; // aujourd'hui, au choix : 12,8 % ou le barème ; on garde le plus avantageux
  if (R.capitalBareme && cap) { const part = cap / A.length, neuf = somme(I.X || A.map(() => r.net / A.length), x => tranches(x + part, IR14) - tranches(x, IR14)); surCap = I.petits ? Math.min(neuf, surCap) : neuf; }
  N.cap = cap * (1 - LOI.capitalSociaux - R.capitalPlus) - surCap + v.loyers * (1 - 0.7 * LOI.loyersSociaux - 0.7 * R.capitalPlus);
  if (R.loyersTaux != null && v.loyers) N.cap += Math.max(0, 0.7 * v.loyers * (tmi + LOI.loyersSociaux - R.loyersTaux)); // impôt à taux unique sur les loyers
  N.fortune = -fortune(v, R.fortune);
  // Aides : d'abord la famille et le logement, puis les minima
  const fam = familiales(v, r, R); let famille = fam.mensuelles * R.prestations * R.famille, apl = aideLogement(v, A, r, R) * R.prestations;
  const exclu = R.priorite && v.nation === 'nouveau' || R.residence && !longtemps(v) || R.francais && v.nation !== '', jamais = exclu || v.nation === 'nouveau'; // la loi demande déjà cinq ans de séjour pour le RSA et la prime d'activité, dix ans pour le minimum vieillesse
  if (exclu) { famille = 0; apl = 0; }
  const propres = (N.sal + N.pens + N.cho + N.alloc + N.cap) / 12 + (etudiants.length ? N.bourse / 12 : 0), compte = R.unique && !R.uniqueHors ? unique(v, A, N) : fam.mensuelles / 12; // les allocations pour enfants comptent dans les ressources du RSA et de la prime d'activité ; les coupes ou hausses sans règle sont réparties après
  let min = jamais ? 0 : rsa(v, A, r, propres + compte, apl, R) * R.minima;
  if (longtemps(v) && !(R.francais && exclu) && A.some(a => a.age >= 65) && A.every(a => a.sit === 'retraite' || a.sit === 'sans')) min += Math.max(0, R.aspa[+v.couple] * R.aspaAah - propres);
  const pa = jamais ? 0 : prime(v, A, propres + compte, apl, R) * R.minima;
  if (R.plancher && v.base && v.base.min > 0) min = Math.max(min, somme(A.filter(a => a.sit === 'sans'), () => R.plancher) - 0); // Arthaud : chaque allocataire à 2 200 €
  if (R.unique && !exclu) famille = 12 * unique(v, A, N);
  const primeEtu = R.primeEtudiant && etudiants.length ? Math.max(pa, Math.min(v.bourse === '' ? 200 : 300, (v.bourse === '' ? 0.2 : 0.3) * somme(etudiants, a => a.net))) : pa;
  N.fam = famille + (exclu ? 0 : fam.rentree); N.apl = 12 * apl; N.pa = 12 * primeEtu; N.min = 12 * min;
  if (R.garantie && v.age >= 18) { // garantie d'autonomie : complète les ressources jusqu'au seuil de pauvreté, à la place du RSA, études comprises (chacun peut faire sa propre déclaration d'impôts dès 18 ans) ; un minimum vieillesse plus élevé est gardé
    const acquis = N.min; N.min = 0; const tout = somme(Object.keys(N), k => k === 'ir' ? Math.min(0, N[k]) : k === 'fortune' || k === 'vie' ? 0 : N[k]); N.min = Math.max(acquis, 12 * R.garantie * v.uc - tout); }
  N.vie = somme(R.vie, f => f(v, A));
  N.total = somme(Object.keys(N), k => N[k]);
  return N;
}
// Allocation unique d'Édouard Philippe : 350 € par enfant, qui baisse avec le niveau de vie (barème du site, calé pour un coût constant)
function unique(v, A, N) { const n = v.enfants.filter(e => e < 20).length, nv = (N.sal + N.pens + N.cho + N.alloc) / 12 / v.uc; return 350 * n * borne((2200 - nv) / 1200, 0, 1); }
function fortune(v, mode) {
  const ifi = b => b < 1300000 ? 0 : tranches(b, LOI.fortune), immo = 0.7 * v.logement + v.immo, tout = immo + v.epargne;
  if (mode === 'zero') return 0;
  if (mode === 'financiere') return ifi(v.immo + v.epargne); // impôt sur la fortune financière : la résidence principale ne compte plus
  if (mode === 'double') return 2 * ifi(tout);
  if (mode === 'tout') return ifi(tout);
  if (mode === 'haut') return tout < 2200000 ? 0 : ifi(tout); // rien en dessous du seuil
  return ifi(immo);
}

root.FOYER = { foyer, budget, longtemps, regles, LOI, SMIC, DEFAUT, travaille, salarie, brutDe, brutPrive, netPrive, tranches, somme, borne, NET_PUBLIC, NET_PROF, parts, IR14, CSG14 };
if (typeof module !== 'undefined' && module.exports) module.exports = root.FOYER;
})(typeof window !== 'undefined' ? window : globalThis);
