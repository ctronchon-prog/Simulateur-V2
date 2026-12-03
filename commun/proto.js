/* Bandeau de navigation entre maquettes. Ne fait pas partie des designs proposés. */
(function () {
  const PISTES = [
    ['piste-1-la-france-de/index.html', 'La France de…'],
    ['piste-2-et-vous/index.html', 'Et vous ?'],
    ['piste-3-le-quinquennat/index.html', 'Le quinquennat'],
    ['piste-4-la-machine/index.html', 'La machine'],
    ['piste-5-les-questions/index.html', 'Les questions']
  ];
  const ici = document.body.dataset.piste ? +document.body.dataset.piste : 0;
  const racine = document.body.dataset.racine || '../';
  const b = document.createElement('nav'); b.className = 'proto'; b.setAttribute('aria-label', 'Navigation entre maquettes');
  let h = '<a href="' + racine + 'index.html">Toutes les pistes</a>';
  if (ici) h += '<span>Piste ' + ici + ' sur ' + PISTES.length + ' : ' + PISTES[ici - 1][1] + '</span>';
  else h += '<span>Atelier commun (mode expert)</span>';
  if (ici && ici < PISTES.length) h += '<a href="' + racine + PISTES[ici][0] + '">Piste suivante</a>';
  else if (ici) h += '<a href="' + racine + PISTES[0][0] + '">Première piste</a>';
  else h += '<a href="javascript:history.back()">Revenir</a>';
  b.innerHTML = h;
  const st = document.createElement('style');
  st.textContent = '.proto{position:sticky;top:0;z-index:60;display:flex;gap:16px;align-items:center;justify-content:space-between;padding:6px 14px;background:#22242c;color:#d9dbe3;font:500 12px/1.3 system-ui,-apple-system,sans-serif}.proto a{color:#fff;text-decoration:none;border-bottom:1px solid rgba(255,255,255,.35)}.proto a:hover,.proto a:focus-visible{border-color:#fff}.proto span{opacity:.8;text-align:center}@media (max-width:560px){.proto span{display:none}}';
  document.head.appendChild(st);
  document.body.insertBefore(b, document.body.firstChild);
})();
