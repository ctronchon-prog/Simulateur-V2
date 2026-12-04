/* Machine sur téléphone : données communes aux quatre pistes (mêmes calculs que expliquer.html) */
(function () {
const F = FR, E = ENGINE, PG = PROGRAMMES;
const ORIG = {}; PG.exampleProgs().slice(2).filter(p => F.QUI[p.id]).forEach(p => ORIG[p.id] = p);
const P = E.defaultParams(), B = E.baseline(P);
const run = prog => E.simulate(P, B, E.buildImpulses(P, B, prog, [], null, 'central'), {});
const RES = { sans: run(null) }; F.CANDIDATS.forEach(c => RES[c.id] = run(ORIG[c.id]));
const ACTEURS = {
  mar: { t: 'Marchés et BCE', c: 'Marchés', s: 'prêteurs, banques, taux' },
  apu: { t: 'Administrations', c: 'État', s: 'État, collectivités, Sécurité sociale' },
  men: { t: 'Ménages', c: 'Ménages', s: '31 millions de foyers, en dix dixièmes' },
  ent: { t: 'Entreprises', c: 'Entreprises', s: 'grandes, ETI, PME, TPE' },
  rdm: { t: 'Reste du monde', c: 'Monde', s: 'clients et fournisseurs' } };
const FLUX = [
  { k: 'conso', nom: 'Consommation', court: 'Consommation', de: 'men', a: 'ent' },
  { k: 'revenus', nom: 'Salaires et revenus', court: 'Salaires', de: 'ent', a: 'men' },
  { k: 'impM', nom: 'Impôts des ménages', court: 'Impôts', de: 'men', a: 'apu' },
  { k: 'presta', nom: 'Prestations et salaires publics', court: 'Prestations', de: 'apu', a: 'men' },
  { k: 'impE', nom: 'Impôts des entreprises', court: 'Impôts', de: 'ent', a: 'apu' },
  { k: 'commandes', nom: 'Commandes et aides publiques', court: 'Commandes', de: 'apu', a: 'ent' },
  { k: 'importations', nom: 'Importations', court: 'Importations', de: 'ent', a: 'rdm' },
  { k: 'exportations', nom: 'Exportations', court: 'Exportations', de: 'rdm', a: 'ent' },
  { k: 'emprunt', nom: 'Emprunts (déficit)', court: 'Emprunts', de: 'mar', a: 'apu' },
  { k: 'interets', nom: 'Intérêts de la dette', court: 'Intérêts', de: 'apu', a: 'mar' },
  { k: 'epargne', nom: 'Épargne', court: 'Épargne', de: 'men', a: 'mar' } ];
const TEXTES = {
  conso: ['Ce que les ménages achètent aux entreprises.', "C'est le plus gros tuyau. Un ménage modeste dépense presque tout euro supplémentaire, un ménage aisé en épargne une grande part."],
  revenus: ['Ce que les entreprises versent aux ménages : salaires, revenus des indépendants, dividendes, intérêts.', "Ce tuyau dépend de l'activité et du partage entre salaires et profits."],
  impM: ["Impôt sur le revenu, CSG, TVA, taxes sur l'énergie et le patrimoine, cotisations salariales.", 'La TVA est payée par les ménages quand ils consomment : elle grossit quand la consommation grossit.'],
  presta: ['Pensions, allocations, remboursements de soins, et salaires des agents publics.', "C'est le principal canal par lequel l'État soutient le revenu des ménages modestes."],
  impE: ['Impôt sur les sociétés, impôts de production, cotisations patronales.', 'Baisser ces impôts laisse plus de marge aux entreprises, qui investissent ou embauchent, mais seulement en partie et avec retard.'],
  commandes: ["Achats de l'État aux entreprises, investissement public, aides et subventions.", "Quand l'État commande, les entreprises produisent tout de suite : c'est le canal le plus direct de la dépense publique vers l'activité."],
  importations: ["Ce que la France achète à l'étranger.", 'Une fuite du circuit : chaque euro dépensé en produits importés fait travailler une entreprise étrangère.'],
  exportations: ["Ce que l'étranger achète aux entreprises françaises.", "Dépend de la demande mondiale et de nos prix face à ceux des concurrents."],
  emprunt: ['Ce que les administrations empruntent chaque année : le déficit.', "Il s'ajoute à la dette. Plus la dette monte, plus les prêteurs demandent un taux élevé."],
  interets: ['Ce que les administrations paient aux prêteurs.', "Plus de la moitié de la dette de l'État est détenue à l'étranger : une partie de ces intérêts sort du pays."],
  epargne: ['Ce que les ménages mettent de côté, une fois consommé et payé leur logement.', 'Quand les ménages ont peur, ils épargnent plus et le tuyau de la consommation rétrécit.'],
  men: ['Les ménages, du plus modeste au plus aisé.', "Écart de pouvoir d'achat de chaque dixième avec une France sans programme."],
  ent: ['Les entreprises de toutes tailles.', "Le taux de marge dit ce qu'il leur reste pour investir après salaires et impôts sur la production."],
  apu: ["L'État, les collectivités et la Sécurité sociale.", "Le solde dit s'ils dépensent plus qu'ils n'encaissent (négatif) ou moins."],
  mar: ["Les prêteurs de l'État, les banques et la Banque centrale européenne.", "Le taux à dix ans de la France dépend du taux de la BCE, de l'inflation et de la confiance dans la dette."],
  rdm: ['Les pays avec lesquels la France échange.', 'Balance commerciale : exportations moins importations, en % du PIB.'] };
function idx(arr, k) { let v = 1; for (let s = 1; s <= k; s++) v *= 1 + arr[s] / 100; return v; }
function flux(R, an) {
  const k = F.A.indexOf(an), G = R.gdpN[k], G0 = R.gdpN[0], Pp = G / (G0 * idx(R.gdpG, k)), r = R.recI, d = R.depN;
  return { conso: 0.526 * G0 * idx(R.cG, k) * Pp, revenus: G * (0.305 * R.wsh[k] / 66.3 + 0.175),
    impM: r.ir[k] + r.csg[k] + r.tva[k] + r.acc[k] + r.cap[k] + 0.35 * r.cot[k], presta: d.presta[k] + d.salaires[k],
    impE: r.is[k] + r.prod[k] + 0.65 * r.cot[k] + r.autres[k], commandes: d.fonct[k] + d.invest[k] + d.subv[k],
    importations: 0.353 * G0 * idx(R.mG, k) * Pp, exportations: 0.339 * G0 * idx(R.xG, k) * Pp,
    emprunt: Math.max(0, R.depMd[k] - R.recMd[k]), interets: d.interets[k], epargne: Math.max(0, R.sfHh[k] / 100 * G) };
}
// Données prêtes à dessiner pour un candidat et une année
function donnees(id, an) {
  const fp = flux(RES[id], an), fr = flux(RES.sans, an), i = F.A.indexOf(an), V = RES[id], R0 = RES.sans;
  const fl = FLUX.map(f => { const v = fp[f.k], v0 = fr[f.k], dv = v - v0, net = Math.abs(dv / v0) < 0.02 || Math.abs(dv) < 2;
    return Object.assign({}, f, { v, v0, dv, sens: net ? 0 : dv > 0 ? 1 : -1 }); });
  const ind = { men: { lab: "pouvoir d'achat", dec: V.dec.map(s => s[i]) },
    ent: { lab: 'taux de marge', v: V.margin[i], v0: R0.margin[i] }, apu: { lab: 'solde public', v: -V.def[i], v0: -R0.def[i] },
    mar: { lab: 'taux à 10 ans', v: V.oat[i], v0: R0.oat[i] }, rdm: { lab: 'balance commerciale', v: V.bal[i], v0: R0.bal[i] } };
  return { fl, ind };
}
const fmtD = f => f.sens === 0 ? 'stable' : (f.dv > 0 ? '+' : '−') + F.fmt(Math.abs(f.dv), 0);
const COUL = { 1: '#8FB2FF', '-1': '#FF5A4E', 0: '#E8EEFF' };
const ep = v => Math.max(1.5, Math.min(10, Math.sqrt(v) * 0.26));
window.MM = { F, RES, ACTEURS, FLUX, TEXTES, donnees, fmtD, COUL, ep, CANDIDATS: F.CANDIDATS, QUI: F.QUI };
})();
