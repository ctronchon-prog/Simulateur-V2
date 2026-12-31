/* Frise des candidats : présente sous les onglets sur toutes les pages sauf la page de garde.
   Un seul candidat choisi à la fois, partagé par toutes les pages (gardé pour l'onglet du navigateur, et dans l'adresse
   pour qu'un lien partagé ouvre le même candidat). Aucun candidat choisi : les pages montrent la France sans changement.
   L'en-tête (onglets + frise) se cache quand on descend dans la page et revient dès qu'on remonte.

   FRISE.choisi            id du candidat choisi, ou null
   FRISE.choisir(id)       choisit un candidat (null : aucun) ; prévient les pages par FRISE.quandChange(fn)
   FRISE.marquer(id, oui)  petite marque « modifié » sur un portrait (programme dont on a changé des mesures)
   FRISE.neutre(oui)       aucun bouton allumé, pas même « Sans changement » (le programme composé par le visiteur, dans le labo)
   FRISE.montrer(oui)      affiche ou retire la frise (la page de garde n'en a pas)
   FRISE.slug(id), FRISE.lien(page, id) : adresses lisibles (#melenchon, ?c=le-pen) */
(function () {
'use strict';
const F = window.FR;
// sans prototype : une adresse comme #constructor ou ?c=__proto__ ne doit désigner aucun candidat
const SLUG = { __proto__: null, arthaud: 'arthaud', glucksmann: 'glucksmann', rn: 'le-pen', lisnard: 'lisnard', lfi: 'melenchon', philippe: 'philippe', roussel: 'roussel', villepin: 'villepin' };
const DE_SLUG = Object.create(null); Object.keys(SLUG).forEach(k => DE_SLUG[SLUG[k]] = k);
const CLE = 'crash-test-candidat';
const page = document.body.dataset.page || 'accueil', accueil = page === 'accueil';
const valide = id => !!(id && F.QUI[id] && SLUG[id]);
const lire = () => { try { return sessionStorage.getItem(CLE); } catch (e) { return null; } };
const garder = id => { try { if (id) sessionStorage.setItem(CLE, id); else sessionStorage.removeItem(CLE); } catch (e) { /* navigation privée : tant pis */ } };

// Choix de départ : l'adresse d'abord (lien partagé), puis ce qu'on avait choisi sur une autre page
function depart() {
  if (accueil) return DE_SLUG[location.hash.slice(1)] || null; // sur l'accueil, l'adresse seule décide (#melenchon)
  const q = new URLSearchParams(location.search), c = q.get('c'), p = q.get('p');
  if (c !== null) return DE_SLUG[c] || (valide(c) ? c : null);
  if (p !== null) return valide(p) ? p : null; // anciens liens ?p=lfi ; ?p=vide : page blanche, aucun candidat
  const g = lire(); return valide(g) ? g : null;
}

const ecouteurs = [], marques = {};
let choisi = depart(), visible = !accueil;
// ?p=vide : le programme composé par le visiteur (« Le labo », et la machine quand elle le montre) ; aucun bouton allumé dans la frise
let neutre = (page === 'expliquer' || page === 'labo') && new URLSearchParams(location.search).get('p') === 'vide';
if (neutre) choisi = null;
garder(choisi);

/* ---------- Construction ---------- */
const entete = document.querySelector('header.site');
const fr = document.createElement('div'); fr.className = 'frise'; fr.hidden = !visible;
fr.innerHTML = '<div class="wrap"><div class="frise-rang" role="group" aria-label="Choisir un candidat">' +
  '<button type="button" class="frise-ref" data-id="" title="France sans changement"><i aria-hidden="true"></i><span>Sans changement</span></button>' +
  '<span class="frise-sep" aria-hidden="true"></span>' +
  F.CANDIDATS.map((c, i) => `<button type="button" class="frise-c${i < 2 ? ' g' : i > F.CANDIDATS.length - 3 ? ' d' : ''}" data-id="${c.id}" aria-label="${c.prenom} ${c.nom}" title="${c.prenom} ${c.nom}"><span class="frise-p">${F.portrait(c.id)}</span><span class="frise-m" aria-hidden="true"></span><span class="frise-n" aria-hidden="true">${c.nom}</span></button>`).join('') +
  '</div><p class="frise-aide" aria-live="polite"></p></div>';
entete.appendChild(fr);

// Rappel des réglages gardés depuis « Comparer » : toujours dire que les chiffres ne sont pas ceux du milieu
const G = window.REGLAGES, rp = document.createElement('div'); rp.className = 'frise-regl'; rp.hidden = true;
if (G && page !== 'comparer') fr.appendChild(rp);
function panne(texte) {
  rp.innerHTML = `<div class="wrap"><p>${texte}</p><span><button type="button" data-recharger>Réessayer</button></span></div>`;
  rp.querySelector('button').onclick = ev => { ev.stopPropagation(); location.reload(); };
}
function rappel() {
  if (!G || page === 'comparer') return;
  if (page === 'labo' && !window.CALCUL || page === 'expliquer' && !(window.CALCUL && window.MULTIPLICATEUR && window.MACHINE_MOBILE)) { rp.hidden = false; panne('<b>Calcul impossible</b> : le modèle ne s\'est pas chargé.'); return; } // sans modèle, ces pages n'ont rien à montrer
  rp.hidden = !G.actif; if (rp.hidden) { rp.innerHTML = ''; return; }
  // modèle non chargé (réseau coupé) : france.js montre alors les résultats du milieu, il faut le dire
  if (!window.CALCUL) { panne('<b>Calcul impossible avec vos réglages</b> : le modèle ne s\'est pas chargé. Les chiffres affichés sont ceux du milieu.'); return; }
  rp.innerHTML = `<div class="wrap"><p>Vos réglages : l'économie réagit <b>${G.motL(G.l)}</b>, les mesures marchent <b>${G.motE(G.e)}</b>.</p><span><a href="${choisi && !neutre ? 'comparer.html?c=' + SLUG[choisi] : 'comparer.html'}">Changer</a><button type="button">Revenir au milieu</button></span></div>`;
  rp.querySelector('button').onclick = ev => { ev.stopPropagation(); G.oublier(); const b = fr.querySelector('.frise-rang [aria-pressed=true]') || fr.querySelector('.frise-rang button'); b.focus({ preventScroll: true }); }; // la frise écoute aussi les clics : ce bouton n'est pas un candidat
}
if (G) G.quandChange(() => { rappel(); if (window.SITE && SITE.hauteur) SITE.hauteur(); });

function peindre() {
  fr.querySelectorAll('.frise-rang button').forEach(b => {
    const id = b.dataset.id || null, on = !neutre && id === choisi;
    b.setAttribute('aria-pressed', on);
    b.classList.toggle('modifie', !!(id && marques[id]));
  });
  fr.classList.toggle('avec-choix', !!choisi && !neutre);
  const c = choisi && F.QUI[choisi];
  rappel();
  fr.querySelector('.frise-aide').innerHTML = neutre ? 'Votre programme'
    : c ? `La France de <b>${c.prenom} ${c.nom}</b>${marques[choisi] ? ', programme modifié' : ''}` : 'Choisissez un candidat';
}

/* ---------- Choisir ---------- */
function adresse() {
  if (accueil) return; // l'accueil garde sa propre adresse (#melenchon), gérée par la page
  const u = new URL(location.href);
  if (neutre) u.searchParams.set('p', 'vide'); else u.searchParams.delete('p');
  if (choisi && !neutre) u.searchParams.set('c', SLUG[choisi]); else u.searchParams.delete('c');
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
}
function choisir(id, opt) {
  id = valide(id) ? id : null; opt = opt || {};
  const change = id !== choisi || neutre;
  choisi = id; neutre = false; garder(id); peindre(); adresse(); liens();
  if (change && !opt.silence) ecouteurs.forEach(f => f(choisi));
}
fr.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const id = b.dataset.id || null;
  if (accueil) { // sur l'accueil, l'adresse mène : #candidat ouvre sa fiche, sans candidat on revient aux portraits
    if (id && id !== choisi) location.hash = SLUG[id];
    else { history.pushState(null, '', location.pathname); choisir(null); }
    return;
  }
  choisir(id === choisi && !neutre ? null : id); // toucher de nouveau le candidat choisi le retire
});
if (accueil) window.addEventListener('hashchange', () => choisir(DE_SLUG[location.hash.slice(1)] || null));

// Les onglets emportent le candidat choisi dans leur adresse, pour qu'un lien copié ailleurs l'ouvre aussi
function liens() {
  entete.querySelectorAll('.onglets-site a').forEach(a => {
    const base = a.getAttribute('href').split(/[?#]/)[0];
    a.setAttribute('href', choisi && !neutre ? (base === 'index.html' ? base + '#' + SLUG[choisi] : base + '?c=' + SLUG[choisi]) : base);
  });
}

/* ---------- L'en-tête se cache quand on descend, revient quand on remonte ---------- */
const racine = document.documentElement;
let dernier = window.scrollY, cache = false, prevu = false;
function cacher(oui) {
  if (oui === cache) return; cache = oui;
  racine.classList.toggle('entete-cachee', oui);
}
function defile() {
  prevu = false;
  const y = window.scrollY, d = y - dernier;
  if (!visible || y < entete.offsetHeight + 20) { cacher(false); dernier = y; return; }
  if (entete.contains(document.activeElement) && document.activeElement !== document.body) { cacher(false); dernier = y; return; }
  if (d > 8) { cacher(true); dernier = y; } else if (d < -8) { cacher(false); dernier = y; }
}
window.addEventListener('scroll', () => { if (!prevu) { prevu = true; requestAnimationFrame(defile); } }, { passive: true });
entete.addEventListener('focusin', () => cacher(false));

/* ---------- Interface pour les pages ---------- */
window.FRISE = {
  get choisi() { return choisi; },
  get blanche() { return neutre; },
  choisir,
  quandChange: f => ecouteurs.push(f),
  marquer(id, oui) { if (!SLUG[id] || !!marques[id] === !!oui) return; marques[id] = !!oui; peindre(); },
  neutre(oui) { neutre = !!oui; if (oui) { choisi = null; garder(null); } peindre(); adresse(); liens(); },
  montrer(oui) { visible = !!oui; fr.hidden = !oui; if (!oui) cacher(false); if (window.SITE && SITE.hauteur) SITE.hauteur(); },
  slug: id => SLUG[id],
  idDe: s => DE_SLUG[s] || null,
  lien: (fichier, id) => id && SLUG[id] ? (fichier === 'index.html' ? fichier + '#' + SLUG[id] : fichier + '?c=' + SLUG[id]) : fichier
};
peindre(); adresse(); liens();
if (window.SITE && SITE.hauteur) SITE.hauteur();
})();
