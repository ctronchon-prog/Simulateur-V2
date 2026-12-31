/* L'essai du visiteur : crises, programmes de candidats modifiés, programme qu'il compose. Partagé par le labo et par la machine (« Expliquer »).
   Le programme composé reste dans son navigateur jusqu'à ce qu'il l'efface (localStorage). Les crises et les programmes modifiés s'oublient
   quand il ferme l'onglet (sessionStorage), ou quand le modèle a changé entre-temps. Rien n'est envoyé.
   Tout ce qui est relu est vérifié : une valeur inconnue ou hors limites est ignorée.

   Un programme de départ (base) : l'identifiant d'un candidat, 'vide' (le programme du visiteur) ou null (la France sans changement).
   ESSAI.mesures(base), ESSAI.crises()   à donner au moteur
   ESSAI.montant(c, i), ESSAI.changer(c, i, v)   montant d'une mesure d'un candidat : 0 retirée, undefined ou null comme prévu
   ESSAI.changees(base)                  nombre de mesures changées ou ajoutées
   ESSAI.mot()                           « la crise », « les bonnes surprises »… : comment nommer ce qui arrive
   ESSAI.de(c)                           « de Jean-Luc Mélenchon », « d'Édouard Philippe »
   ESSAI.sauver()                        à appeler après chaque changement */
(function () {
'use strict';
const E = window.ENGINE, K = window.CALCUL, F = window.FR; if (!E || !K || !F.QUI) return; // modèle non chargé : la frise le dit
const PROG = Object.create(null); K.programmes().filter(p => F.QUI[p.id]).forEach(p => PROG[p.id] = p);
const SESSION = 'crash-test-labo', MIEN = 'crash-test-programme', VERSION = REGLAGES.version;
const CRISES = E.SHOCKS.filter(s => !s.custom && s.id !== 'tpi'), CR = Object.create(null); CRISES.forEach(s => CR[s.id] = s); // le bouclier de la BCE est une option de l'attaque des marchés
const BONNES = ['paix', 'relance', 'desep', 'qe'];
const ANNEES = [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034], DEPARTS = ANNEES.slice(0, 6);
const X = { cr: {}, chg: {}, aj: {}, b: {}, p: [], l: [], perdues: 0, neuf: true };

/* ---------- Montants ---------- */
const LEV = id => Object.prototype.hasOwnProperty.call(E.LEV, id) ? E.LEV[id] : null;
// plage d'un montant : celle du levier, élargie pour qu'on puisse toujours doubler la mesure d'un candidat
const plage = (l, m) => { const v = m ? [m.value, 2 * m.value] : []; return { min: Math.min(l.min, ...v), max: Math.max(l.max, ...v), step: l.step }; };
const borner = (l, v, m) => { const p = plage(l, m); return Math.max(p.min, Math.min(p.max, v)); };
// montant changé : le coût annoncé par le candidat suit dans la même proportion
const doser = (m, v) => v === undefined ? m : !v ? Object.assign({}, m, { off: true }) : Object.assign({}, m, { value: v }, typeof m.chiffre === 'number' ? { chiffre: m.chiffre * v / m.value } : {});
const montant = (c, i) => X.chg[c] && X.chg[c][i];
function changer(c, i, v) {
  const m = PROG[c].measures[i], D = X.chg[c] || (X.chg[c] = {});
  if (v !== null && v !== undefined && v !== 0) v = m.lever ? borner(LEV(m.lever), v, m) : undefined;
  if (v === null || v === undefined || v === m.value) delete D[i]; else D[i] = v;
  if (!Object.keys(D).length) delete X.chg[c];
}
const fmtV = v => F.fmt(v, Math.abs(v) < 10 && v % 1 ? 2 : (v % 1 ? 1 : 0));
const nomAjout = a => LEV(a.lever).nom + ' : ' + (a.value > 0 ? '+' : '') + fmtV(a.value) + ' ' + LEV(a.lever).unit;
const ajout = a => ({ lever: a.lever, value: a.value, start: a.start, ramp: a.ramp, nom: nomAjout(a) });
const mien = () => Object.keys(X.b).map(l => ajout({ lever: l, value: X.b[l], start: 2028, ramp: 2 })).concat(X.p.map(k => { const [c, i] = k.split(':'); return PROG[c].measures[+i]; }), X.l.map(ajout));
const taille = () => Object.keys(X.b).length + X.p.length + X.l.length;
const mesures = b => b === 'vide' ? mien() : PROG[b] ? PROG[b].measures.map((m, i) => doser(m, montant(b, i))).concat((X.aj[b] || []).map(ajout)) : null;
const crises = () => Object.keys(X.cr).flatMap(id => { const c = X.cr[id], o = { id, on: true, level: c.level, year: c.year, opt: c.opt || 0 }; return c.tpi === undefined ? [o] : [o, { id: 'tpi', on: true, level: c.tpi, year: c.year, opt: 0 }]; });
const changees = b => b === 'vide' ? taille() : PROG[b] ? Object.keys(X.chg[b] || {}).length + (X.aj[b] || []).length : 0;

const mot = () => { const l = Object.keys(X.cr), b = l.filter(i => BONNES.includes(i)).length; return !b ? (l.length > 1 ? 'les crises' : 'la crise') : b === l.length ? (b > 1 ? 'les bonnes surprises' : 'la bonne surprise') : 'ces événements'; };
const de = c => (/^[AEIOUÉÈ]/.test(F.QUI[c].prenom) ? "d'" : 'de ') + F.nomComplet(c);

/* ---------- Garder et relire ---------- */
const nb = v => typeof v === 'number' && Number.isFinite(v), dans = (v, l) => l.includes(v), objet = o => o && typeof o === 'object' ? o : {}, liste = l => Array.isArray(l) ? l.slice(0, 100) : [];
const ajoutSain = a => { a = objet(a); const l = typeof a.lever === 'string' && LEV(a.lever); return l && nb(a.value) && a.value && dans(a.start, DEPARTS) && dans(a.ramp, [1, 2, 3, 4, 5]) ? [{ lever: a.lever, value: borner(l, a.value), start: a.start, ramp: a.ramp }] : []; };
const lire = (ou, cle) => { try { return JSON.parse(window[ou].getItem(cle)); } catch (e) { return null; } };
const ecrire = (ou, cle, o) => { try { if (o) window[ou].setItem(cle, JSON.stringify(o)); else window[ou].removeItem(cle); } catch (e) { /* navigation privée : l'essai dure le temps de la page */ } };
function relire() {
  const s = objet(lire('sessionStorage', SESSION));
  if (s.v === VERSION) { // mêmes programmes et même modèle que lorsqu'il a été gardé
    X.neuf = false; const cr = objet(s.cr), chg = objet(s.chg), aj = objet(s.aj);
    CRISES.forEach(d => { const c = objet(cr[d.id]); if (dans(c.level, [0, 1, 2]) && dans(c.year, ANNEES)) { X.cr[d.id] = { level: c.level, year: c.year }; if (d.opts && c.opt === 1) X.cr[d.id].opt = 1; if (d.id === 'dette' && dans(c.tpi, [0, 1, 2])) X.cr[d.id].tpi = c.tpi; } });
    Object.keys(PROG).forEach(c => { const D = objet(chg[c]); PROG[c].measures.forEach((m, i) => { if (nb(D[i])) changer(c, i, D[i]); }); const l = liste(aj[c]).flatMap(ajoutSain); if (l.length) X.aj[c] = l; });
  }
  // le programme composé : les mesures piochées chez les candidats sont retrouvées par leur nom, car leur place dans la liste peut changer
  const m = objet(lire('localStorage', MIEN)), b = objet(m.b);
  E.LEVERS.forEach(l => { if (nb(b[l.id]) && b[l.id]) X.b[l.id] = borner(l, b[l.id]); });
  liste(m.p).forEach(x => { const [c, nom] = liste(x), i = typeof c === 'string' && PROG[c] ? PROG[c].measures.findIndex(y => y.nom === nom) : -1; if (i < 0) X.perdues++; else if (!X.p.includes(c + ':' + i)) X.p.push(c + ':' + i); });
  X.l = liste(m.l).flatMap(ajoutSain);
}
function sauver() {
  X.neuf = false; ecrire('sessionStorage', SESSION, { v: VERSION, cr: X.cr, chg: X.chg, aj: X.aj });
  ecrire('localStorage', MIEN, taille() ? { b: X.b, p: X.p.map(k => { const [c, i] = k.split(':'); return [c, PROG[c].measures[+i].nom]; }), l: X.l } : null);
}
relire();
window.ESSAI = { etat: X, PROG, CR, ANNEES, DEPARTS, plage, borner, montant, changer, fmtV, nomAjout, mesures, crises, changees, taille, mot, de, BONNES, sauver };
})();
