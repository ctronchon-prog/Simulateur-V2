/* Le moteur du site, réglable selon les six écoles d'économistes du conseil (page « Expliquer », onglet du conseil).
   Quelques idées d'école n'existent pas dans commun/moteur.js : par exemple « un impôt sur le travail fait moins travailler ».
   Plutôt que d'alourdir le moteur du site, ce fichier en fabrique une copie en mémoire et y greffe ces idées, chacune derrière
   un interrupteur. Tous les interrupteurs éteints, la copie redonne exactement les résultats du site : c'est contrôlé à chaque
   calcul par outils/precalculer-ecoles.js, qui l'utilise. Le visiteur ne télécharge que les résultats (commun/ecoles.js).

   Si commun/moteur.js change à un endroit greffé, le calcul s'arrête avec le morceau de texte introuvable : il faut alors
   adapter la greffe ci-dessous, sans toucher au moteur du site.

   Trois sortes de greffes, chacune sur un texte présent une seule fois dans le moteur :
     { avant: texte, ajoute: … }    ajoute juste avant le texte
     { apres: texte, ajoute: … }    ajoute juste après
     { remplace: texte, par: … }    remplace */
'use strict';
const fs = require('fs'), path = require('path');
const MOTEUR = path.join(__dirname, '..', 'commun', 'moteur.js');

const GREFFES = [
  /* Les interrupteurs des écoles, ajoutés à la liste des réglages du moteur (tous neutres au départ) */
  { avant: `['defEU', 'Guerre en Europe : part du réarmement payée par des dons européens (%)'`,
    ajoute: `['elTrav', "École néoclassique : élasticité du travail à ce que garde le salarié (moitié heures, moitié emploi)", 0, 0, 1, 0.05, 'Écoles', 0, ''],
  ['elVit', 'École néoclassique : part de cet ajustement faite chaque année', 0.35, 0.05, 1, 0.05, 'Écoles', 0, ''],
  ['ricard', "École néoclassique : part du déficit du programme que les ménages épargnent en attendant l'impôt futur", 0, 0, 1, 0.05, 'Écoles', 0, ''],
  ['retour', "École néoclassique : part de l'écart entre l'activité et le potentiel qui se referme seule chaque année", 0, 0, 1, 0.05, 'Écoles', 0, ''],
  ['refPrime', 'École ordolibérale : la référence paie la même prime de risque que les programmes', 0, 0, 1, 1, 'Écoles', 0, ''],
  ['engage', "École ordolibérale : une promesse « sans mécanisme » ou qui dépend d'autrui rapporte moins", 0, 0, 1, 1, 'Écoles', 0, ''],
  ['engTotal', "École ordolibérale : part obtenue d'une promesse sans mécanisme", 0.66, 0, 1, 0.01, 'Écoles', 0, ''],
  ['engAutrui', "École ordolibérale : part obtenue quand la recette dépend d'une fraude à retrouver, d'un traité ou d'un autre pays", 0.5, 0, 1, 0.01, 'Écoles', 0, ''],
  ['subvInv', "École ordolibérale : effet direct des aides aux entreprises sur l'investissement (% par Md€)", 0.15, 0, 0.3, 0.01, 'Écoles', 0, ''],
  ['coinE', 'École néo-keynésienne : chômage structurel par Md€ de cotisations patronales (pt)', 0, 0, 0.08, 0.005, 'Écoles', 0, ''],
  ['coinS', 'École néo-keynésienne : même chose pour les cotisations salariales', 0, 0, 0.08, 0.001, 'Écoles', 0, ''],
  ['retI', "École néo-keynésienne : inertie de l'effet direct des impôts et des aides sur l'investissement", 0, 0, 0.9, 0.05, 'Écoles', 0, ''],
  ['ieffFisc', "École post-keynésienne : part de l'effet direct des impôts et aides sur l'investissement remplacée par le canal des profits", 0, 0, 1, 0.05, 'Écoles', 0, ''],
  ['mxAcc', "École marxiste : euros d'investissement perdus par euro de profit après impôt perdu", 0, 0, 1, 0.01, 'Écoles', 0, ''],
  ['mxUp', 'École marxiste : part de cet effet qui subsiste quand le profit monte', 0.4, 0, 1, 0.05, 'Écoles', 0, ''],
  ['mxPan', 'École marxiste : niveaux de réaction des marchés par tranche de 10 % de profit après impôt perdue, même règle pour tous', 0, 0, 3, 0.1, 'Écoles', 0, ''],
  ['mxTrav', "École marxiste : part de la production d'un emploi qui disparaît avec lui quand le coût du travail le détruit", 0, 0, 1, 0.05, 'Écoles', 0, ''],
  ` },

  /* École des règles : la France sans changement paie la même prime de risque que les programmes */
  { avant: `/* ---------- Trajectoire de référence ---------- */`,
    ajoute: `// prime de risque en niveau, mesurée depuis 2026 : la formule des programmes, appliquée aussi à la référence (refPrime)
const primeNiv = (P, B, d, df) => (P.sDebt * (d - B.D[0] / B.Yn[0] * 100) + P.sDef * (df - B.def[0] / B.Yn[0] * 100)) * Math.exp(P.mktConv * Math.max(0, d - P.mktBase));
` },
  { remplace: `const B = {}; ['gpot',`,
    par: `const B = {}; ['prime', 'gpot',` },
  { avant: `    const rmkt = (P.shortShare * (B.ecb[t] + 0.2)`,
    ajoute: `    if (P.refPrime) { B.prime[t] = primeNiv(P, B, B.D[t - 1] / B.Yn[t - 1] * 100, B.def[t - 1] / B.Yn[t - 1] * 100); B.oat[t] += B.prime[t]; }
` },
  { remplace: `const sBase = (P.sDebt * S.debtR + P.sDef * S.defR) * amp;`,
    par: `const sBase = P.refPrime ? primeNiv(P, B, S.debtLvl, S.defLvl) - B.prime[t] : (P.sDebt * S.debtR + P.sDef * S.defR) * amp;` },
  { remplace: `R.spread[t] = P.spreadBase + spreadDev;`,
    par: `R.spread[t] = P.spreadBase + B.prime[t] + spreadDev;` },
  { remplace: `debtLvl: B.D[0] / B.Yn[0] * 100, prevDef: null`,
    par: `debtLvl: B.D[0] / B.Yn[0] * 100, defLvl: B.def[0] / B.Yn[0] * 100, pan: 0, loss: 0, lossMax: 0, eC: 0, ieE: 0, rat: 0, prevDef: null` },
  { apres: `S.debtLvl = R.debt[t];`,
    ajoute: ` S.defLvl = R.def[t];` },

  /* Canaux : par où passent les effets ajoutés */
  { remplace: `'natD', 'keepJ', 'isMul'];`,
    par: `'natD', 'keepJ', 'isMul', 'coinH', 'coinN', 'hOff', 'ieffT'];` },
  { avant: `/* Durée du travail : ce que u % d'heures en plus ou en moins changent`,
    ajoute: `// École néoclassique : coin fiscal sur le travail. mg : part prise sur l'heure de plus (taux marginal) ; my : part prise sur le choix de travailler (taux moyen)
const COIN = 0.113, coin = (A, m, mg, my, c) => { A.add('coinH', COIN * m * mg * (c.sup === undefined ? 1 : c.sup) * (c.mg === undefined ? 1 : c.mg)); A.add('coinN', COIN * m * my * (c.sup === undefined ? 1 : c.sup)); };
` },

  /* Mesures simples (leviers) : effet sur l'envie de travailler, sur l'investissement et sur le chômage structurel */
  { remplace: `A.add('pInd', P.passTVA * m / (1650 * c.idx) * 100); A.add('firmMargin', -(1 - P.passTVA) * m); } },`,
    par: `A.add('pInd', P.passTVA * m / (1650 * c.idx) * 100); A.add('firmMargin', -(1 - P.passTVA) * m); coin(A, m / c.idx, 0.55, 0.55, c); } },` },
  { remplace: `A.hh(dc.low, -0.15 * m, .8); A.hh(dc.cap, 0.15 * m, .6); } },`,
    par: `A.hh(dc.low, -0.15 * m, .8); A.hh(dc.cap, 0.15 * m, .6); coin(A, m / c.idx, 0.55, 0.55, c); } },` },
  { remplace: `A.rev('ir', m); A.hh(dc.ir, -m, .78); } },`,
    par: `A.rev('ir', m); A.hh(dc.ir, -m, .78); coin(A, m / c.idx, 0.78 * P.elasIR, 0.5, c); } },` },
  { remplace: `A.rev('ir', m); A.hh(dc.irtop, -m, .8); } },`,
    par: `A.rev('ir', m); A.hh(dc.irtop, -m, .8); coin(A, m / c.idx, 0.8 * P.elasIR, 0.1, c); } },` },
  { remplace: `A.hh(dc.csg, -m, .76); } },`,
    par: `A.hh(dc.csg, -m, .76); coin(A, m / c.idx, 0.76, 0.76, c); } },` },
  { remplace: `A.add('attr', -0.15 * u); A.add('ieff', -0.03 * u); } },`,
    par: `A.add('attr', -0.15 * u); A.add('ieff', -0.03 * u * (1 - P.ieffFisc)); } },` },
  { remplace: `A.hh(dc.cap, -m, .55); A.add('ieff', -0.04 * u); } },`,
    par: `A.hh(dc.cap, -m, .55); A.add('ieff', -0.04 * u * (1 - P.ieffFisc)); } },` },
  { remplace: `A.add('pE', 0.8 * m / (1650 * c.idx) * 100); A.add('firmMargin', -0.2 * m); } },`,
    par: `A.add('pE', 0.8 * m / (1650 * c.idx) * 100); A.add('firmMargin', -0.2 * m); coin(A, m / c.idx, 0.55, 0.55, c); } },` },
  { remplace: `A.add('ieff', -0.4 * u); A.add('attr', -1.0 * u);`,
    par: `A.add('ieff', -0.4 * u * (1 - P.ieffFisc)); A.add('ieffT', -0.4 * u); A.add('attr', -1.0 * u);` },
  { remplace: `A.add('ieff', -0.4 * s); A.add('attr', -1.0 * s);`,
    par: `A.add('ieff', -0.4 * s * (1 - P.ieffFisc)); A.add('ieffT', -0.4 * s); A.add('attr', -1.0 * s);` },
  { remplace: `A.add('ieff', -0.10 * u); A.add('attr', -0.3 * u);`,
    par: `A.add('ieff', -0.10 * u * (1 - P.ieffFisc)); A.add('ieffT', -0.10 * u); A.add('attr', -0.3 * u);` },
  { remplace: `A.add('ieff', -0.18 * u); A.add('attr', -0.4 * u);`,
    par: `A.add('ieff', -0.18 * u * (1 - P.ieffFisc)); A.add('ieffT', -0.18 * u); A.add('attr', -0.4 * u);` },
  { remplace: `A.add('jobs', -P.jobsLow * u * c.sup); A.add('nairu', 0.02 * u * c.sup); } },`,
    par: `A.add('jobs', -P.jobsLow * u * c.sup); A.add('nairu', Math.max(0.02, P.coinE) * u * c.sup); coin(A, u, 1, 1, c); } },` },
  { remplace: `A.add('jobs', -P.jobsAll * u * c.sup); A.add('attr', -0.2 * u); } },`,
    par: `A.add('jobs', -P.jobsAll * u * c.sup); A.add('attr', -0.2 * u); if (P.coinE) A.add('nairu', P.coinE * u * c.sup); coin(A, u, 1, 1, c); } },` },
  { remplace: `A.add('ieff', 0.15 * u); A.add('attr', 0.2 * u); } },`,
    par: `A.add('ieff', P.subvInv * u * (1 - P.ieffFisc)); A.add('ieffT', 0.15 * u); A.add('attr', 0.2 * u); } },` },
  { remplace: `{ vie: .6, mal: .2, une: .2 }); A.hh(dc.wages, -m, 1); } },`,
    par: `{ vie: .6, mal: .2, une: .2 }); A.hh(dc.wages, -m, 1); if (P.coinS) A.add('nairu', P.coinS * u * c.sup); coin(A, m / c.idx, 1, 1, c); } },` },
  { remplace: `A.rev('tva', -0.167 * m, TVA_SPLIT, { mal: .25 }); A.add('ieff', -0.05 * a); } },`,
    par: `A.rev('tva', -0.167 * m, TVA_SPLIT, { mal: .25 }); A.add('ieff', -0.05 * a); A.add('ieffT', -0.05 * a); } },` },

  /* Barèmes et assiettes : les mêmes effets, pour les impôts décrits en détail */
  { avant: `    const cas = [1478, 2000,`,
    ajoute: `    // École néoclassique : baisse (%) de ce qui reste d'un euro brut de plus (taux marginal) et du revenu moyen (taux moyen), après cotisations salariales
    let sY = 0, sP = 0, sH = 0, sN = 0; W.forEach(c => { const y = c.y, a = one('W', y, false), z = one('W', y * 1.01, false), g = y * GROSS, k = 1 / GROSS + 0.097, w = c.w * y, ln = (v0, v1) => -Math.log(Math.max(0.05, k - v1) / Math.max(0.05, k - v0));
      sY += w; sP += c.w; sH += w * ln((z[0] + z[2] - a[0] - a[2]) / (0.01 * g), (z[1] + z[3] - a[1] - a[3]) / (0.01 * g)); sN += c.w * ln((a[0] + a[2]) / g, (a[1] + a[3]) / g); });
    const coinH = sH / sY * 100, coinN = sN / sP * 100;
` },
  { remplace: `lose: lose / n * 100, cross, cas };`,
    par: `lose: lose / n * 100, cross, cas, coinH, coinN };` },
  { remplace: `A.rev('ir', md); A.hhv(x.dec, -md, -md * x.act, -md * (1 - x.act)); } },`,
    par: `A.rev('ir', md); A.hhv(x.dec, -md, -md * x.act, -md * (1 - x.act)); coin(A, md / c.idx, x.act, x.act, c); } },` },
  { remplace: `aut: .12, une: .11 }); A.hhv(x.dec, -md, -md, 0); } },`,
    par: `aut: .12, une: .11 }); A.hhv(x.dec, -md, -md, 0); if (P.coinS) A.add('nairu', P.coinS * md / c.idx * c.sup); coin(A, md / c.idx, 1, 1, c); } },` },
  { remplace: `A.add('ieff', -0.04 * md / c.idx); } },`,
    par: `A.add('ieff', -0.04 * md / c.idx * (1 - P.ieffFisc)); } },` },
  { remplace: `A.add('ieff', -0.03 * u); } },`,
    par: `A.add('ieff', -0.03 * u * (1 - P.ieffFisc)); } },` },
  { remplace: `A.add('ieff', -0.4 * pt * (x.ge ? 0.6 : 1));`,
    par: `A.add('ieff', -0.4 * pt * (x.ge ? 0.6 : 1) * (1 - P.ieffFisc)); A.add('ieffT', -0.4 * pt * (x.ge ? 0.6 : 1));` },
  { remplace: `if (x.band === 0) { A.add('cotLowAmt', md); A.add('nairu', 0.02 * u * c.sup); }`,
    par: `if (x.band === 0) { A.add('cotLowAmt', md); A.add('nairu', Math.max(0.02, P.coinE) * u * c.sup); } else if (P.coinE) A.add('nairu', P.coinE * u * c.sup); coin(A, u, 1, 1, c);` },
  { remplace: `const SUP_BAD = { nairu: 1 };`,
    par: `const SUP_BAD = { nairu: 1, coinH: 1, coinN: 1 };` },

  /* École des règles : une promesse sans mécanisme, ou qui dépend d'un autre pays, rapporte moins */
  { avant: `function buildImpulses(P, B, prog, shocks, pilot, scen) {`,
    ajoute: `const AUTRUI = ["Taxe universelle sur les multinationales", "Lutte contre la fraude fiscale", "Priorité nationale", "Union européenne : baisse", "Fraude : TVA prélevée", "Multinationales qui échappent", "Prélèvement à la source sur les bénéfices des multinationales", "Fraude fiscale pénalisée", "Dividendes de TotalEnergies", "Pétrole (TotalEnergies"];
const promesses = (P, ms) => ms.map(m => {
  const total = Math.abs(+m.chiffre || +m.value || +m.montant || 0), autrui = AUTRUI.some(x => (m.nom || '').startsWith(x));
  const k = m.flou && total ? 1 - (1 - P.engTotal) * Math.min(1, m.flou / total) - (autrui ? (1 - P.engAutrui) * Math.max(0, 1 - m.flou / total) : 0) : autrui ? P.engAutrui : 1;
  if (k === 1) return m; const o = Object.assign({}, m); ['value', 'chiffre', 'montant'].forEach(q => { if (typeof o[q] === 'number') o[q] *= k; }); if (m.ass && m.chiffre === undefined) o.taux *= k; return o; });
const classer = m => m.flou ? 'sans mécanisme' : AUTRUI.some(x => (m.nom || '').startsWith(x)) ? "dépend d'autrui" : '';
` },
  { apres: `  if (prog === '__glob') prog = null;
`,
    ajoute: `  if (prog && prog.measures && P.engage) prog = Object.assign({}, prog, { measures: promesses(P, prog.measures) });
` },

  /* Passage des mesures aux effets */
  { avant: `        A.rev('ir', sIR); A.rev('csg', sCS,`,
    ajoute: `        A.add('coinH', f * info.coinH); A.add('coinN', f * info.coinN);
` },
  { remplace: `info.x, P, { idx, sup }));`,
    par: `info.x, P, { idx, sup, mg: m.marge }));` },
  { remplace: `info.x, P, { idx, sup: F.sup }); }`,
    par: `info.x, P, { idx, sup: F.sup, mg: m.marge }); }` },
  { remplace: `    if (lev.once) { if (s0 < N) lev.shk(I, s0, val, P); return; }`,
    par: `    if (lev.once) { if (s0 < N && !(P.mxPan > 0)) lev.shk(I, s0, val, P); return; } // mxPan : une même règle pour tous remplace la réaction des marchés saisie` },
  { remplace: `r: r * ratio, sup, cap: capL ? capL[t] : undefined }));`,
    par: `r: r * ratio, sup, mg: m.marge, cap: capL ? capL[t] : undefined }));` },
  { remplace: `sup: sup * r0c, cap: capL ? capL[t] : undefined }));`,
    par: `sup: sup * r0c, mg: m.marge, cap: capL ? capL[t] : undefined }));` },
  { remplace: `sup: r0 !== null ? r0 : F.sup, cap: capL ? capL[t] : undefined });`,
    par: `sup: r0 !== null ? r0 : F.sup, mg: m.marge, cap: capL ? capL[t] : undefined });` },
  { avant: `  I.mkt = F.mkt; I.mktAsym = F.cpt;
`,
    ajoute: `  // École néoclassique : chacun travaille un peu plus ou un peu moins (heures, avec la règle du site sur la productivité), et le chômage structurel bouge
  if (P.elTrav) { let h = 0, n = 0; for (let t = 1; t < N; t++) { h += P.elVit * (I.coinH[t] - h); n += P.elVit * (I.coinN[t] - n); const d = heuresUtiles(-P.elTrav / 2 * h, P); I.hOff[t] = d; I.hrs[t] += d; I.wshock[t] += d; I.nairu[t] += P.elTrav / 2 * n; } }
` },

  /* Le calcul année par année */
  { avant: `    const amp = Math.exp(P.mktConv`,
    ajoute: `    // École marxiste : toute nouvelle perte de profit après impôt, constatée l'année d'avant, fait réagir les marchés ; l'effet s'efface de moitié chaque année
    const pan = 0.5 * S.pan + P.mxPan * Math.max(0, S.loss - S.lossMax) / 10; S.lossMax = Math.max(S.lossMax, S.loss); S.pan = pan;
` },
  { remplace: `+ I.spread[t] + sancSpread + lam * P.extSpread`,
    par: `+ I.spread[t] + 0.25 * pan + sancSpread + lam * P.extSpread` },
  { remplace: `const lend = 0.5 * rs + 0.5 * rl + I.cspread[t];`,
    par: `const lend = 0.5 * rs + 0.5 * rl + I.cspread[t] + 1.1 * pan;` },
  { avant: `    const jdTarget = I.jobs[t];`,
    ajoute: `    const pn0 = D.margin0 - D.R0.is / D.VAsnf * 100, taxPt = I.isAmt[t] / (D.VAsnf * nom) * 100, ieffN = j => I.ieff[j] - (P.mxAcc > 0 ? I.ieffT[j] : 0); let pro = 0, eC = 0;
    const ieE = P.retI * S.ieE + (1 - P.retI) * ieffN(t); // retI : l'effet direct des impôts et des aides arrive peu à peu
    const rat = S.rat - P.retour * (S.y - S.ystar), ratC = 2 / 3 * rat / 100 * Yb, ratI = 1 / 3 * rat / 100 * Yb; // retour : la demande privée comble seule une part de l'écart au potentiel
` },
  { remplace: `Math.max(0, hrs) - S.hOut);`,
    par: `Math.max(0, hrs - I.hOff[t]) - S.hOut);` },
  { remplace: `P.offV * (offre * 0.8 + (1 - lam)`,
    par: `P.offV * (offre * 0.8 + P.supplyDirect * (1 + P.supplyOff * Math.max(0, 1 - 2 * lam)) * 0.67 * I.hOff[t] * 0.8 + (1 - lam)` },
  { apres: `      e = S.e + P.lamE * (eStar - S.e);`,
    ajoute: `
      eC = S.eC + P.lamE * (-P.sigL * (1 - P.demSigL * lam) * (w - pht - tfpJ - hrs) - S.eC); // part de l'emploi privé détruite ou créée par le coût du travail` },
  { remplace: `const cOtg = I.csave[t] / nom + Cb * (-P.sigC * rr - P.precaution * du - I.conf[t] * 1.2 + I.cshock[t]) / 100`,
    par: `const cOtg = I.csave[t] / nom - (P.ricard ? P.ricard * (sum(Object.keys(I.spend).map(q => I.spend[q][t])) - sum(Object.keys(I.rev).map(q => I.rev[q][t]))) / nom : 0) + Cb * (-P.sigC * rr - P.precaution * du - (I.conf[t] + 0.6 * pan) * 1.2 + I.cshock[t]) / 100` },
  { remplace: `c = cInc + cOth + crC - 0.5 * evA;`,
    par: `c = cInc + cOth + crC - 0.5 * evA + ratC;` },
  { remplace: `- P.aR * rr + P.aProf * (1 - P.demProf * lam) * margin * (1 - P.rhoI) + (I.ieff[t] - P.rhoI * I.ieff[t - 1]) + I.ieshock[t];`,
    par: `- P.aR * rr + accP * (1 - P.rhoI) + (ieE - P.rhoI * S.ieE) + I.ieshock[t] - 2.2 * pan;` },
  { avant: `      ie = P.rhoI * S.ie + kap`,
    ajoute: `      pro = (margin * (1 - P.elasIS * D.R0.is / (D.margin0 / 100 * D.VAsnf)) - taxPt) / pn0 * 100; // profit après impôt, écart en %
      const accP = P.mxAcc > 0 ? P.mxAcc * (pn0 / 100 * D.VAsnf) / (D.sh.Ie * D.Y0) * pro * (pro > 0 ? P.mxUp : 1) : P.aProf * (1 - P.demProf * lam) * (margin - P.ieffFisc * taxPt);
` },
  { remplace: `dIe = ie / 100 * B.Ie[t] + crIe - 0.5 * evA;`,
    par: `dIe = ie / 100 * B.Ie[t] + crIe - 0.5 * evA + ratI;` },
  { remplace: `lost = unf * Yb / B.E[t], gT`,
    par: `lost = unf * Yb / B.E[t] - P.mxTrav * (eC / 100 * Epriv0 + jd) * Yb / B.E[t], gT` },
  { remplace: `const k = S.k * 0.93 + 0.07 * (ie + crIe / B.Ie[t] * 100) - I.kdes[t];`,
    par: `const k = S.k * 0.93 + 0.07 * (ie + (crIe + ratI) / B.Ie[t] * 100) - I.kdes[t];` },
  { remplace: `    S.y = y; S.ym = ym;`,
    par: `    S.rat = rat; S.ieE = ieE; S.eC = eC; S.loss = Math.max(0, -(pro + ym)); S.y = y; S.ym = ym;` },
  { apres: `R.wageG[t] = B.wg[t] + dw;`,
    ajoute: ` R.pro[t] = pro; R.pan[t] = pan;` },
  { remplace: `'tpi', 'prets', 'nat'];`,
    par: `'tpi', 'prets', 'nat', 'pro', 'pan'];` },
  { remplace: `defaultParams, baseline, buildImpulses,`,
    par: `defaultParams, classer, baseline, buildImpulses,` }
];

function construire() {
  let code = fs.readFileSync(MOTEUR, 'utf8').replace(/\r\n/g, '\n');
  GREFFES.forEach(g => {
    const cible = g.avant || g.apres || g.remplace, morceaux = code.split(cible);
    if (morceaux.length !== 2) throw new Error('outils/moteur-ecoles.js : ce texte devrait être une seule fois dans commun/moteur.js, il y est ' + (morceaux.length - 1) + ' fois :\n  ' + cible + '\nLe moteur a changé : adapter cette greffe.');
    code = morceaux.join(g.avant ? g.ajoute + cible : g.apres ? cible + g.ajoute : g.par);
  });
  const module = { exports: {} };
  new Function('module', code)(module);
  return module.exports;
}
module.exports = { construire };
