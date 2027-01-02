/* Script de la page ecole-hopital.html : la classe, le salaire d'un professeur, les soignants, les promesses. Données : commun/services.js. */
{
const F = FR, D = SERVICES, $ = s => document.querySelector(s), IDS = F.CANDIDATS.map(c => c.id), NB = F.NB;
const mille = x => F.fmt(Math.abs(x), 0), eur = x => F.fmt(x, 0) + NB + '€', milliards = x => F.fmt(x, x < 2 ? 1 : 0) + (x >= 2 ? ' milliards' : ' milliard') + ' d\'euros', lien = u => `<a href="${u[1]}" rel="noopener">${u[0]}</a>`;
const S = { postes: 0, k: 'mi', hop: null }, MOTS = ['Aucun', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix'];

$('#etat').innerHTML = D.etat.map(e => `<div><b>${e.n}</b><span>${e.t}</span><p>${e.x} Source : ${lien(e.s)}.</p></div>`).join('');

/* ---------- La classe ---------- */
// Élèves de 2032 partagés entre les enseignants de 2032, ramenés à une classe de 25 d'aujourd'hui
const taille = n => D.classe * (D.eleves.an2032 * 1e6 / (D.profs + n)) / (D.eleves.an2025 * 1e6 / D.profs), STABLE = Math.round((D.profs * D.eleves.an2032 / D.eleves.an2025 - D.profs) / 1000) * 1000; // postes qui suivraient la baisse du nombre d'élèves
$('#salle').innerHTML = '<rect class="tab" x="110" y="8" width="180" height="44" rx="6"/><text class="tab-t" x="200" y="35" text-anchor="middle" id="tab-t"></text>' + Array.from({ length: 25 }, (_, i) => { const x = 40 + (i % 5) * 80, y = 92 + Math.floor(i / 5) * 58; return `<g class="el"><rect class="corps" x="${x - 11}" y="${y + 1}" width="22" height="18" rx="8"/><circle class="tete" cx="${x}" cy="${y - 8}" r="9"/><rect class="bur" x="${x - 25}" y="${y + 15}" width="50" height="13" rx="4"/></g>`; }).join('');
// Les places se vident du fond vers le tableau
const PROFS = IDS.filter(i => D.c[i].prof);
$('#annonces').innerHTML = `<button type="button" class="seul" data-n="0">Aucun recrutement</button>` + PROFS.map(i => `<button type="button" data-n="${D.c[i].prof}"><span class="p">${F.portrait(i)}</span>${F.QUI[i].nom}, ${mille(D.c[i].prof)} de plus</button>`).join('') + `<button type="button" class="seul" data-n="${STABLE}">Les postes baissent avec les élèves</button>`;
function classe() {
  const t = taille(S.postes), r = Math.round(t), n = S.postes, c = FRISE.choisi;
  $('#classe-n').textContent = F.fmt(t, 0); $('#tab-t').textContent = r + ' élèves'; document.querySelectorAll('#salle .el').forEach((g, i) => g.classList.toggle('parti', i >= Math.min(25, r)));
  const cout = Math.abs(n) * D.poste / 1e9;
  $('#classe-dit').textContent = n === 0 ? 'Avec autant de professeurs qu\'aujourd\'hui, la classe passerait de 25 à ' + r + ' élèves, parce que les naissances ont baissé.'
    : n > 0 ? 'Avec ' + mille(n) + ' professeurs de plus, la classe passerait de 25 à ' + r + ' élèves. Coût : environ ' + milliards(cout) + ' par an.'
    : 'Avec ' + mille(n) + ' professeurs de moins, la classe ' + (r >= 25 ? 'garderait ' + r + ' élèves' : 'passerait de 25 à ' + r + ' élèves') + '. Économie : environ ' + milliards(cout) + ' par an.';
  $('#postes').value = n; $('#postes-v').textContent = n === 0 ? 'aucun' : (n > 0 ? '+' : '−') + mille(n);
  document.querySelectorAll('#annonces button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n));
  $('#classe-note').textContent = c && !D.c[c].prof ? F.nomComplet(c) + ' n\'annonce pas de nombre de professeurs : le calcul garde le nombre actuel.' : MOTS[IDS.length - PROFS.length] + ' candidats sur ' + MOTS[IDS.length].toLowerCase() + ' n\'annoncent pas de nombre de professeurs.';
}
$('#postes').oninput = e => { S.postes = +e.target.value; classe(); };
$('#annonces').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.postes = +b.dataset.n; classe(); };

/* ---------- Le salaire d'un professeur ---------- */
function salaire() {
  const k = S.k, base = D.sal[k], haut = Math.max(...IDS.map(i => D.c[i][k][1])), pc = x => (x - base) / (haut - base) * 100;
  document.querySelectorAll('#sal-k button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  $('#sal').innerHTML = IDS.map(i => { const c = D.c[i], [a, b] = c[k]; return `<li${i === FRISE.choisi ? ' class="choisi"' : ''}><span class="p">${F.portrait(i)}</span><span class="nom">${F.nomComplet(i)}</span><span class="piste" aria-hidden="true"><i class="sur" style="left:0;width:${pc(a)}%"></i>${b > a ? `<i class="max" style="left:${pc(a)}%;width:${pc(b) - pc(a)}%"></i>` : ''}</span><span class="v">${b > a ? F.fmt(a, 0) + ' à ' + eur(b) : (c.env ? 'environ ' : '') + eur(a)}<small>${c.vieux ? 'texte de 2022' : b <= base ? 'rien d\'annoncé' : '+' + eur(a - base) + (b > a ? ' au moins' : '')}</small></span></li>`; }).join('');
  $('#sal-note').textContent = 'Aujourd\'hui : ' + eur(base) + (k === 'deb' ? ' après un an de métier.' : ' après quinze ans de métier.') + ' Partie hachurée : entre le minimum et le maximum annoncés. La hausse des prix n\'est pas déduite : 20 % de plus en cinq ans, c\'est environ 10 % de pouvoir d\'achat. Les baisses de CSG promises à tous les salariés ne sont pas comptées ici : voyez « Pour vous ».';
}
$('#sal-k').onclick = e => { const b = e.target.closest('button'); if (b) { S.k = b.dataset.k; salaire(); } };

/* ---------- Les soignants ---------- */
const SOINS = IDS.filter(i => D.c[i].soin), bonhomme = (c, d) => `<svg class="${c}" viewBox="0 0 20 30"${d ? ` style="animation-delay:${d}ms"` : ''}><use href="#pers"/></svg>`;
$('#hop-choix').innerHTML = `<button type="button" class="seul" data-h="">Aujourd'hui</button>` + SOINS.map(i => `<button type="button" data-h="${i}"><span class="p">${F.portrait(i)}</span>${F.QUI[i].nom}</button>`).join('');
function hopital() {
  const c = S.hop && D.c[S.hop], dans = c ? c.hopital / 1e4 : 0, ail = c ? (c.soin - c.hopital) / 1e4 : 0;
  document.querySelectorAll('#hop-choix button').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === (S.hop || '')));
  $('#gens').innerHTML = bonhomme('').repeat(64) + Array.from({ length: dans }, (_, i) => bonhomme('plus', i * 25)).join('') + Array.from({ length: ail }, (_, i) => bonhomme('ail', (dans + i) * 25)).join('');
  const sans = FRISE.choisi && !D.c[FRISE.choisi].soin ? F.nomComplet(FRISE.choisi) + ' n\'annonce pas de nombre de soignants. ' : '';
  $('#hop-dit').textContent = !c ? sans + MOTS[SOINS.length] + ' candidats donnent un nombre : ' + SOINS.map(i => F.nomComplet(i)).join(', ').replace(/, ([^,]*)$/, ' et $1') + '. Touchez un nom.'
    : F.nomComplet(S.hop) + ' : ' + c.sante + ' Coût de ces postes : environ ' + milliards(c.soin * D.poste / 1e9) + ' par an.' + (c.hopital ? ' S\'ils servaient tous à ouvrir des lits, ' + mille(c.hopital) + ' soignants en feraient tourner environ ' + mille(Math.round(c.hopital * D.lits.parSoignant / 1000) * 1000) + ' ; 47 700 ont fermé depuis 2013.' : '');
}
$('#hop-choix').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.hop = b.dataset.h || null; hopital(); };

/* ---------- Les promesses ----------
   Dépliées sur grand écran ; au téléphone, une ligne par candidat, et celle du candidat choisi dépliée. */
const grand = matchMedia('(min-width:761px)');
function promesses() {
  const l = (t, x) => `<div><dt>${t}</dt><dd${x ? '' : ' class="rien"'}>${x || 'Rien trouvé'}</dd></div>`;
  $('#promesses').innerHTML = IDS.map(i => { const c = D.c[i]; return `<article class="promesse${i === FRISE.choisi ? ' choisi' : ''}"><details${grand.matches || i === FRISE.choisi ? ' open' : ''}><summary><span class="p">${F.portrait(i)}</span><h3>${F.nomComplet(i)}</h3></summary><dl>${l('Les classes', (c.prof ? mille(c.prof) + ' professeurs recrutés. ' : '') + c.classe + (c.vieux ? ' Texte de 2022.' : ''))}${l('Le salaire des professeurs', c.sal + (c.vieux ? ' Texte de 2022.' : ''))}${l('Les soignants', c.sante)}${l('Ce que vous payez pour vos soins', c.reste)}${l('L\'installation des médecins', c.med)}</dl><p class="src">Sources : ${c.u.map(lien).join(', ')}.</p></details></article>`; }).join('');
}

// Le candidat choisi dans la frise règle la classe et l'hôpital
function candidat() { const c = FRISE.choisi, d = c && D.c[c]; S.postes = d && d.prof || 0; S.hop = d && d.soin ? c : null; classe(); salaire(); hopital(); promesses(); }
FRISE.quandChange(candidat); candidat();
}
