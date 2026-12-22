/* Script de la page pour-vous.html (« Pour vous »), à part pour que la page refuse tout code écrit dans le HTML (Content-Security-Policy). */
{
const F = FR, $ = s => document.querySelector(s), a = 2032;
const PERSONAS = [
  { nom: 'Aide-soignante, seule avec un enfant', rev: 1900, adultes: 1, ados: 0, enfants: 1 },
  { nom: 'Couple sans enfant', rev: 4000, adultes: 2, ados: 0, enfants: 0 },
  { nom: 'Couple de retraités', rev: 3300, adultes: 2, ados: 0, enfants: 0 },
  { nom: 'Couple, deux enfants, un salaire et demi', rev: 3400, adultes: 2, ados: 0, enfants: 2 },
  { nom: 'Étudiant', rev: 950, adultes: 1, ados: 0, enfants: 0 },
  { nom: 'Couple de cadres, deux enfants', rev: 8200, adultes: 2, ados: 1, enfants: 1 }
];
const st = Object.assign({}, PERSONAS[1]); let persona = 1, ouvert = FRISE.choisi; // ticket mis en avant : le candidat choisi dans la frise, sinon aucun
const pluriel = (n, s, p) => n + ' ' + (n > 1 ? p : s);

$('#personas').innerHTML = PERSONAS.map((p, i) => `<button data-i="${i}" aria-pressed="${i === persona}">${p.nom}<small>${F.fmt(p.rev, 0)} € par mois</small></button>`).join('');
$('#personas').onclick = e => { const b = e.target.closest('button'); if (!b) return; persona = +b.dataset.i; Object.assign(st, PERSONAS[persona]); maj(); };
document.querySelectorAll('.compteur').forEach(c => { const k = c.dataset.k; c.innerHTML = '<button aria-label="Moins">−</button><output></output><button aria-label="Plus">+</button>';
  c.onclick = e => { const b = e.target.closest('button'); if (!b) return; const min = k === 'adultes' ? 1 : 0; st[k] = Math.max(min, Math.min(6, st[k] + (b.textContent === '+' ? 1 : -1))); persona = -1; maj(); }; });
$('#rev').oninput = e => { st.rev = Math.max(0, +e.target.value || 0); persona = -1; maj(true); };
$('#rev-r').oninput = e => { st.rev = +e.target.value; persona = -1; maj(); };

/* Niveau de vie au sens de l'Insee : revenu du foyer divisé par le nombre d'unités de consommation */
const parts = () => F.uc(st.adultes, st.ados, st.enfants);
const equivalent = () => st.rev / parts(); // revenu mensuel d'une personne seule qui vivrait aussi bien
const dixieme = () => F.dixiemeDe(equivalent() * 12);

function maj(saisie) {
  document.querySelectorAll('#personas button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === persona));
  if (!saisie) $('#rev').value = st.rev; $('#rev-r').value = Math.min(15000, st.rev);
  document.querySelectorAll('.compteur').forEach(c => c.querySelector('output').textContent = st[c.dataset.k]);
  const d = dixieme(), n = st.adultes + st.ados + st.enfants, eq = Math.round(equivalent() / 10) * 10, pt = parts();
  $('#echelle').innerHTML = Array.from({ length: 10 }, (_, i) => `<span class="${i === d ? 'vous' : ''}"></span>`).join('');
  $('#place-txt').innerHTML = n === 1
    ? `Vous vivez seul avec ${F.fmt(st.rev, 0)} € par mois. Vous êtes dans le <b>${d + 1}${d ? 'e' : 'er'} dixième</b> : ${phrase(d)}.`
    : `Votre foyer de ${n} personnes vit avec ${F.fmt(st.rev, 0)} € par mois. C'est le même niveau de vie qu'<b>une personne seule qui gagnerait ${F.fmt(eq, 0)} € par mois</b>. Vous êtes dans le <b>${d + 1}${d ? 'e' : 'er'} dixième</b> : ${phrase(d)}.`;
  $('#parts').innerHTML = n === 1 ? "Pour comparer des foyers de tailles différentes, l'Insee compte 1 part pour le premier adulte, 0,5 pour chaque autre personne de 14 ans ou plus, 0,3 par enfant plus jeune."
    : `Pourquoi pas ${F.fmt(st.rev / n, 0)} € par personne ? À plusieurs, on partage le loyer, l'énergie, la voiture : il ne faut pas ${n} fois le revenu d'une personne seule pour vivre aussi bien. L'Insee compte 1 part pour le premier adulte, 0,5 pour chaque autre personne de 14 ans ou plus, 0,3 par enfant plus jeune. Votre foyer compte ${F.fmt(pt, pt % 1 ? 1 : 0)} parts : ${F.fmt(st.rev, 0)} € divisés par ${F.fmt(pt, pt % 1 ? 1 : 0)}, cela fait ${F.fmt(eq, 0)} €.`;
  tickets();
}
const phrase = d => d === 0 ? 'parmi les 10 % des Français les plus modestes' : d === 9 ? 'parmi les 10 % les plus aisés' : (d * 10) + ' % des Français vivent avec moins que vous';

function ticket(id) {
  const d = dixieme(), k = 'd' + (d + 1), an = st.rev * 12, c = F.QUI[id];
  const tot = F.val(id, 'dec.' + d, a), b = F.bande(id, k, a);
  const pret = F.pret(id), r = F.raisons(id, k, a, 30).toutes, montrees = r.slice(0, 6), reste = r.slice(6);
  const eur = v => an * v / 100, arr = v => Math.round(eur(v) / 10) * 10;
  const ligne = (nom, v, cls) => `<li class="${cls || ''}${arr(v) < 0 ? ' moins' : ''}"><span>${nom}</span><span class="m">${F.seuros(eur(v))}</span></li>`;
  let h = `<div class="en-tete"><div class="mini">${F.portrait(id)}</div><small>La France de</small><b>${(c.prenom + ' ' + c.nom).toUpperCase()}</b><small>Ticket 2032 · votre foyer · ${d + 1}${d ? 'e' : 'er'} dixième</small></div><ul>`;
  montrees.forEach(m => h += ligne(F.court(m.nom, 48), m.v));
  if (!pret) h += '<li class="autre"><span>Détail par mesure : calcul en cours avec vos réglages…</span></li>';
  const vReste = pret ? reste.reduce((s, m) => s + m.v, 0) + F.prog(id).interactions[a][F.R.cles.indexOf(k)] : 0;
  if (Math.abs(arr(vReste)) >= 10) h += ligne(pluriel(reste.length, 'autre mesure', 'autres mesures') + " et effets d'ensemble", vReste, 'autre');
  h += `</ul><div class="total"><b>TOTAL PAR AN</b><span class="m${arr(tot) < 0 ? ' moins' : ''}">${F.seuros(eur(tot))}</span></div>
    <div class="mois">soit ${F.seuros(eur(tot) / 12)} par mois</div>
    <div class="fin">Fourchette : de ${F.seuros(eur(b[0]))} à ${F.seuros(eur(b[1]))} par an, cas extrêmes compris.</div>
    <button class="plus" type="button">Voir le pays de ce ticket</button>`;
  return h;
}
function tickets() {
  $('#tickets').innerHTML = F.CANDIDATS.map(c => `<article class="ticket${c.id === ouvert ? ' ouvert' : ''}" data-id="${c.id}" tabindex="0" aria-label="Ticket : ${c.prenom} ${c.nom}">${ticket(c.id)}</article>`).join('');
  ouvrir();
}
// Le ticket du candidat choisi passe devant, les autres s'effacent ; sans candidat, tous au même niveau
function ouvrir(defiler) {
  const z = $('#tickets'); z.classList.toggle('avec-choix', !!ouvert);
  z.querySelectorAll('.ticket').forEach(x => x.classList.toggle('ouvert', x.dataset.id === ouvert));
  $('#chapeau-choix').innerHTML = ouvert ? 'Le ticket de <b>' + F.nomComplet(ouvert) + '</b> est mis en avant. Touchez un autre ticket, ou un autre portrait en haut de page, pour changer.' : '<b>Choisissez un candidat</b> en haut de page, ou touchez un ticket, pour voir le pays qui va avec.';
  const t = ouvert && z.querySelector('.ticket[data-id="' + ouvert + '"]');
  if (t && defiler !== false) z.scrollTo({ left: t.offsetLeft - z.offsetLeft - 4, behavior: defiler ? 'smooth' : 'auto' });
  pays();
}
$('#tickets').addEventListener('click', e => { const t = e.target.closest('.ticket'); if (!t) return; if (t.dataset.id !== ouvert) { ouvert = t.dataset.id; FRISE.choisir(ouvert, { silence: true }); ouvrir(false); } if (e.target.closest('.plus')) $('#pays').scrollIntoView({ behavior: 'smooth' }); });
FRISE.quandChange(id => { ouvert = id; ouvrir(true); });
$('#tickets').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.ticket')) e.target.closest('.ticket').click(); });

// Réglages gardés : les tickets s'affichent avec leur total, puis le détail arrive candidat par candidat (celui qu'on regarde d'abord)
let tour = 0;
async function details() {
  const n = ++tour, file = F.CANDIDATS.map(c => c.id).sort((x, y) => (y === ouvert) - (x === ouvert));
  for (const id of file) { if (F.pret(id)) continue; if (!await F.preparer(id) || n !== tour) return;
    const t = $('#tickets .ticket[data-id="' + id + '"]'); if (t) t.innerHTML = ticket(id); if (id === ouvert) pays(); }
}
REGLAGES.quandChange(() => { F.regler(REGLAGES.l, REGLAGES.e); tickets(); details(); });
function pays() {
  const id = ouvert, d = dixieme(), k = 'd' + (d + 1), vr = kk => F.val('ref', kk, a);
  $('#l-fiche').hidden = !id;
  if (!id) { // aucun candidat choisi : la France sans changement, point de comparaison de tous les tickets
    $('#pays-titre').textContent = 'La France sans changement, en 2032';
    $('#pays-grille').innerHTML = [[F.pct(vr('u')), 'de chômage'], [F.pct(vr('infl')), "d'inflation en 2032"], [F.pct(vr('def')), 'de déficit public, en % du PIB'], [F.pct(vr('debt'), 0), 'de dette publique, en % du PIB']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
    $('#pays-pourquoi').innerHTML = `<div><h3>Le point de comparaison</h3><p>Une France où rien ne change : le budget 2027 prolongé à politique inchangée. Chaque ticket mesure ce que votre foyer gagnerait ou perdrait par rapport à elle.</p></div>
      <div><h3>Et avec un candidat ?</h3><p>Choisissez un candidat en haut de page, ou touchez son ticket : vous verrez ici le pays que dessinerait son programme, et pourquoi votre ticket ressemble à ça.</p></div>`;
    $('#l-prog').href = 'expliquer.html#programme'; $('#l-prog').textContent = 'Changer un programme';
    return;
  }
  const c = F.QUI[id];
  $('#pays-titre').textContent = 'Le pays de ' + c.prenom + ' ' + c.nom + ', en 2032';
  const v = kk => F.val(id, kk, a);
  const cases = [[F.spct(v('y')), "de richesse produite par rapport à une France sans changement"], [F.pct(v('u')), 'de chômage (' + F.pct(vr('u')) + ' sans changement)'],
    [F.pct(v('infl')), "d'inflation en 2032 (" + F.pct(vr('infl')) + ')'], [F.pct(v('debt'), 0), 'de dette publique (' + F.pct(vr('debt'), 0) + ')']];
  $('#pays-grille').innerHTML = cases.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
  const r = F.raisons(id, k, a, 2), P = F.POURQUOI[k], att = !F.pret(id);
  const lst = l => l.map(m => '<b>' + F.court(m.nom, 70) + '</b> (' + F.fmtApport(k, m.v) + ')').join(', ');
  $('#pays-pourquoi').innerHTML = `<div><h3>Pourquoi votre ticket ressemble à ça</h3>${att ? '<p>Calcul en cours avec vos réglages…</p>' : ''}
    ${r.hausse.length ? '<p>' + P.haut + ' : ' + lst(r.hausse) + '.</p>' : ''}${r.baisse.length ? '<p>' + P.bas + ' : ' + lst(r.baisse) + '.</p>' : ''}</div>
    <div><h3>Et pour tout le monde</h3><p>${F.resume(id, a).slice(1).map(p => p.t).join(' ')}</p></div>`;
  $('#l-fiche').href = FRISE.lien('index.html', id);
  $('#l-prog').href = FRISE.lien('expliquer.html', id) + '#programme'; $('#l-prog').textContent = 'Changer ce programme';
}
maj(); details();
}
