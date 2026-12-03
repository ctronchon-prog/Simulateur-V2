/* Portraits dessinés des candidats : buste sans visage, couleur chair, et deux ou trois traits
   reconnaissables (cheveux, lunettes, barbe, tenue). Même gabarit et même traitement pour tous.
   FR.portrait(id, fond) renvoie une chaîne SVG (viewBox 200 × 240). */
(function () {
'use strict';
const PEAU = '#EFC6A4', PEAU2 = '#DDAA86';
const tete = (oreilles) => (oreilles ? `<ellipse cx="66" cy="104" rx="6.5" ry="10" fill="${PEAU}"/><ellipse cx="134" cy="104" rx="6.5" ry="10" fill="${PEAU}"/>` : '') +
  `<rect x="86" y="128" width="28" height="40" rx="6" fill="${PEAU2}"/><ellipse cx="100" cy="100" rx="34" ry="42" fill="${PEAU}"/>`;
const buste = (veste, revers) => `<path d="M16 240 C18 196 52 170 100 170 C148 170 182 196 184 240 Z" fill="${veste}"/>` +
  (revers ? `<path d="M80 172 L100 214 L88 240 L66 240 Z" fill="${revers}"/><path d="M120 172 L100 214 L112 240 L134 240 Z" fill="${revers}"/>` : '');
const chemise = '<path d="M82 170 L100 208 L118 170 Z" fill="#F7F8FB"/>';
const cravate = c => `<path d="M95.5 176 L104.5 176 L107 212 L100 224 L93 212 Z" fill="${c}"/><path d="M95.5 176 L104.5 176 L102.5 184 L97.5 184 Z" fill="${c}" opacity=".75"/>`;

const DESSINS = {
  // Marine Le Pen : cheveux blonds mi-longs, veste sombre
  rn: () => `<path d="M56 98 C48 46 152 46 144 98 C150 132 154 164 142 188 L58 188 C46 164 50 132 56 98 Z" fill="#CFA64E"/>` +
    buste('#262B4F', '#1E2244') + '<path d="M84 170 L100 200 L116 170 Z" fill="#E9EAF0"/>' + tete(false) +
    `<path d="M64 100 C58 58 92 46 114 52 C138 58 144 80 138 102 C128 82 108 72 90 76 C78 80 68 90 64 100 Z" fill="#E2BD62"/>` +
    `<path d="M66 98 C64 120 64 140 60 156 C56 140 56 116 60 100 Z" fill="#E2BD62"/><path d="M134 98 C138 120 138 140 142 156 C146 140 146 116 140 100 Z" fill="#E2BD62"/>`,
  // David Lisnard : cheveux courts bruns grisonnants, costume bleu, col ouvert
  lisnard: () => buste('#283A6E', '#22325F') +
    '<path d="M84 170 L100 196 L116 170 L111 166 L100 184 L89 166 Z" fill="#F7F8FB"/><path d="M92 170 L100 186 L108 170 Z" fill="' + PEAU2 + '"/>' + tete(true) +
    `<path d="M66 92 C62 58 90 50 106 52 C126 54 140 66 134 92 C128 76 116 68 100 68 C86 68 74 76 66 92 Z" fill="#5C4838"/>` +
    `<path d="M66 90 C65 98 66 106 68 110 L72 94 Z" fill="#A09A94"/><path d="M134 90 C135 98 134 106 132 110 L128 94 Z" fill="#A09A94"/>`,
  // Jean-Luc Mélenchon : cheveux gris, lunettes carrées, veste à col officier
  lfi: () => buste('#3A4256') +
    `<path d="M82 166 Q100 174 118 166 L120 182 Q100 190 80 182 Z" fill="#4C5671"/>` +
    `<circle cx="100" cy="200" r="2.6" fill="#252B3B"/><circle cx="100" cy="218" r="2.6" fill="#252B3B"/><circle cx="100" cy="236" r="2.6" fill="#252B3B"/>` + tete(true) +
    `<path d="M66 94 C62 60 86 50 102 52 C124 52 140 66 134 94 C130 80 122 70 108 68 C94 66 78 74 66 94 Z" fill="#B9BDC6"/>` +
    `<path d="M66 92 C64 100 66 108 68 112 L73 96 Z" fill="#B9BDC6"/><path d="M134 92 C136 100 134 108 132 112 L127 96 Z" fill="#B9BDC6"/>` +
    `<g fill="rgba(255,255,255,.28)" stroke="#23252E" stroke-width="3"><rect x="71" y="94" width="25" height="19" rx="3"/><rect x="104" y="94" width="25" height="19" rx="3"/></g>` +
    `<path d="M96 101 L104 101 M71 99 L64 96 M129 99 L136 96" stroke="#23252E" stroke-width="3" stroke-linecap="round"/>`,
  // Édouard Philippe : crâne rasé, barbe courte blanche, costume, cravate
  philippe: () => buste('#2D3340', '#262B37') + chemise + cravate('#1E2E6E') + tete(true) +
    `<path d="M68 86 C68 62 88 58 100 58 C114 58 132 62 132 86 C124 74 110 70 100 70 C88 70 76 74 68 86 Z" fill="#E2B593"/>` +
    `<path d="M67 104 C68 138 86 148 100 148 C114 148 132 138 133 104 C127 120 116 127 100 127 C84 127 73 120 67 104 Z" fill="#EDEDEF"/>` +
    `<path d="M86 120 C92 116 108 116 114 120 C108 122 92 122 86 120 Z" fill="#EDEDEF"/>`,
  // Dominique de Villepin : chevelure argentée abondante, coiffée en arrière
  villepin: () => `<path d="M60 104 C52 58 90 28 116 32 C150 38 156 80 142 108 C140 118 136 124 131 127 L69 127 C63 121 60 113 60 104 Z" fill="#C6CAD3"/>` +
    buste('#1F2A52', '#1A2448') + chemise + cravate('#8193C4') + tete(true) +
    `<path d="M60 96 C52 46 98 24 124 34 C148 44 152 74 142 98 C134 70 112 60 94 62 C78 64 66 78 60 96 Z" fill="#E3E5EA"/>` +
    `<path d="M74 52 C92 38 118 38 134 52 M68 66 C88 50 116 48 140 64" fill="none" stroke="#C3C7D0" stroke-width="2" stroke-linecap="round"/>`
};
function portrait(id, fond) {
  const d = DESSINS[id]; if (!d) return '';
  return `<svg viewBox="0 0 200 240" aria-hidden="true" focusable="false"><rect width="200" height="240" fill="${fond || '#E3E8F5'}"/>${d()}</svg>`;
}
window.FR = window.FR || {}; window.FR.portrait = portrait;
})();
