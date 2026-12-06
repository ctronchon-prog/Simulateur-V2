/* Propositions de design (temporaire) : chargé dans le <head>, avant l'affichage, pour éviter tout flash
   et pour que les graphiques lisent tout de suite les bonnes couleurs. Choix : ?design=… ou bouton en bas d'écran. */
(function () {
  var POLICES = {
    riso: ['Big+Shoulders+Display:wght@700;800;900', 'Inter:wght@400;500;600;700'],
    nuit: ['Unbounded:wght@500;700;800', 'Inter:wght@400;500;600;700'],
    pastel: ['Fraunces:opsz,wght,SOFT,WONK@9..144,400..800,100,1', 'DM+Sans:opsz,wght@9..40,400..700'],
    aurore: ['Instrument+Serif:ital@0;1', 'Inter:wght@400;500;600;700'],
    bd: ['Lilita+One', 'Inter:wght@400;500;600;700']
  };
  var q = null;
  try { q = new URLSearchParams(location.search).get('design'); if (q) localStorage.setItem('design', q); q = q || localStorage.getItem('design'); } catch (e) {}
  if (!POLICES[q]) q = 'actuel';
  window.DESIGN = q;
  if (q === 'actuel') return;
  var base = document.currentScript.src.replace(/design\.js.*$/, '');
  document.documentElement.classList.add('t-neuf', 't-' + q);
  document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=' + POLICES[q].join('&family=') + '&display=swap">' +
    '<link rel="stylesheet" href="' + base + 'theme-base.css"><link rel="stylesheet" href="' + base + 'theme-' + q + '.css">');
})();
