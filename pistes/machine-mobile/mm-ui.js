/* En-tête (candidat, année) et feuille de détail, communs aux pistes */
(function () {
const { F, ACTEURS, TEXTES, FLUX, fmtD } = MM;
MM.etat = { id: 'lfi', an: 2032 };
MM.entete = (titre, rendre) => {
  const h = document.createElement('header'); h.className = 'barre';
  h.innerHTML = `<h1>${titre}</h1><div class="choix" role="group" aria-label="Candidat">${MM.CANDIDATS.map(c => `<button data-id="${c.id}">${MM.QUI[c.id].nom}</button>`).join('')}</div>
    <div class="ans" role="group" aria-label="Année">${[2028, 2030, 2032].map(a => `<button data-an="${a}">${a}</button>`).join('')}</div>`;
  document.body.prepend(h);
  const maj = () => { h.querySelectorAll('[data-id]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === MM.etat.id)); h.querySelectorAll('[data-an]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.an === MM.etat.an)); };
  h.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) MM.etat.id = b.dataset.id; if (b.dataset.an) MM.etat.an = +b.dataset.an; maj(); rendre(); };
  maj();
};
const fe = document.createElement('div'); fe.className = 'feuille'; fe.setAttribute('role', 'dialog'); fe.setAttribute('aria-modal', 'false');
document.addEventListener('DOMContentLoaded', () => document.body.appendChild(fe));
MM.fermer = () => fe.classList.remove('ouverte');
MM.detail = k => {
  const D = MM.donnees(MM.etat.id, MM.etat.an), nom = MM.QUI[MM.etat.id].nom, T = TEXTES[k];
  let h;
  if (ACTEURS[k]) { const x = D.ind[k];
    h = `<h2>${ACTEURS[k].t}</h2><p>${T[0]}</p>` + (k === 'men' ? `<p>${T[1]}</p><div class="chiffres">${[[0, 'les 10 % les plus modestes'], [9, 'les 10 % les plus aisés']].map(([d, l]) => `<div><b class="${x.dec[d] >= 0 ? 'up' : 'down'}">${F.spct(x.dec[d])}</b><span>${l}</span></div>`).join('')}</div>`
      : `<div class="chiffres"><div><b>${F.pct(x.v)}</b><span>${x.lab}, ${nom}</span></div><div><b style="color:#4A4F6A">${F.pct(x.v0)}</b><span>sans programme</span></div></div><p>${T[1]}</p>`); }
  else { const f = D.fl.find(x => x.k === k);
    h = `<h2>${f.nom}</h2><p>${ACTEURS[f.de].c} → ${ACTEURS[f.a].c}. ${T[0]}</p><div class="chiffres"><div><b>${F.fmt(f.v, 0)}</b><span>Md€ en ${MM.etat.an}, ${nom}</span></div><div><b style="color:#4A4F6A">${F.fmt(f.v0, 0)}</b><span>Md€ sans programme</span></div></div>
      <p class="${f.sens > 0 ? 'up' : f.sens < 0 ? 'down' : ''}"><b>${f.sens === 0 ? 'Presque pas de différence' : (f.dv > 0 ? 'Plus gros de ' : 'Plus petit de ') + F.fmt(Math.abs(f.dv), 0) + ' Md€'}</b></p><p>${T[1]}</p>`; }
  fe.innerHTML = '<button class="x" aria-label="Fermer">×</button>' + h; fe.classList.add('ouverte'); fe.querySelector('.x').onclick = MM.fermer; fe.querySelector('.x').focus();
};
})();
