/* Portraits dessinés des candidats, à la manière d'un caricaturiste : grosse tête qui touche presque
   les bords du cadre, petit buste, attributs exagérés (coiffure, lunettes, barbe, tenue).
   Pas d'yeux, de nez ni de bouche : seulement la forme du visage, les oreilles et quelques rides.
   Même gabarit et même traitement pour tous. FR.portrait(id, fond) renvoie une chaîne SVG (200 × 240).
   Chaque appel reçoit un suffixe unique pour ses identifiants (un portrait peut apparaître plusieurs fois dans une page). */
(function () {
'use strict';
const PEAU = '#EFC6A4', OMBRE = '#DCA582', RIDE = '#B57E5C';
let compteur = 0;

// Contour du visage : largeur aux tempes (wt), à la mâchoire (wj), hauteur (h), haut (ty), menton (mc)
function contour(wt, wj, h, ty, mc) {
  const c = 100, y = f => (ty + h * f).toFixed(1);
  return `M${c} ${ty} C${c + wt * .62} ${ty} ${c + wt} ${y(.12)} ${c + wt} ${y(.34)} C${c + wt} ${y(.56)} ${c + wj} ${y(.62)} ${c + wj * .9} ${y(.8)} ` +
    `C${c + wj * .72} ${y(.95)} ${c + mc} ${y(1)} ${c} ${y(1)} C${c - mc} ${y(1)} ${c - wj * .72} ${y(.95)} ${c - wj * .9} ${y(.8)} ` +
    `C${c - wj} ${y(.62)} ${c - wt} ${y(.56)} ${c - wt} ${y(.34)} C${c - wt} ${y(.12)} ${c - wt * .62} ${ty} ${c} ${ty} Z`;
}
// visage + groupe découpé sur sa forme (pour la barbe, le crâne rasé, les rides)
const visage = (u, d, dedans) => `<clipPath id="v${u}"><path d="${d}"/></clipPath><path d="${d}" fill="${PEAU}"/><g clip-path="url(#v${u})">${dedans || ''}</g>`;
const oreilles = (x, y, rx, ry) => [-1, 1].map(s => { const cx = 100 + s * x;
  return `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="${PEAU}"/><path d="M${cx + s * rx * .1} ${y - ry * .55} C${cx + s * rx * .65} ${y - ry * .3} ${cx + s * rx * .6} ${y + ry * .3} ${cx + s * rx * .05} ${y + ry * .55}" fill="none" stroke="${OMBRE}" stroke-width="2.6" stroke-linecap="round"/>`; }).join('');
const cou = (w, y) => `<path d="M${100 - w} ${y} L${100 - w} 226 L${100 + w} 226 L${100 + w} ${y} Z" fill="${OMBRE}"/>`;
const CORPS = 'M-4 240 C2 224 42 212 100 212 C158 212 198 224 204 240 Z';
const corps = veste => `<path d="${CORPS}" fill="${veste}"/>`;
const chemise = '<path d="M82 213 L100 240 L118 213 Z" fill="#F7F8FB"/>';
const cravate = c => `<path d="M95.5 218 L104.5 218 L106.5 240 L93.5 240 Z" fill="${c}"/>`;
const revers = c => `<path d="M80 214 L98 240 L60 240 L64 220 Z" fill="${c}"/><path d="M120 214 L102 240 L140 240 L136 220 Z" fill="${c}"/>`;
const ride = (d, w) => `<path d="${d}" fill="none" stroke="${RIDE}" stroke-width="${w || 2.2}" stroke-linecap="round" opacity=".55"/>`;
const front = (y, w, n) => Array.from({ length: n }, (_, i) => ride(`M${100 - w + i * 5} ${y + i * 9} Q100 ${y - 7 + i * 9} ${100 + w - i * 5} ${y + i * 9}`, 2)).join('');
const plis = (y, dx) => ride(`M${100 - dx} ${y} C${100 - dx - 8} ${y + 16} ${100 - dx - 3} ${y + 30} ${100 - dx + 8} ${y + 36}`) + ride(`M${100 + dx} ${y} C${100 + dx + 8} ${y + 16} ${100 + dx + 3} ${y + 30} ${100 + dx - 8} ${y + 36}`);

const DESSINS = {
  // Nathalie Arthaud : visage ovale et fin, cheveux châtains lisses jusqu'aux épaules, raie sur le côté et mèche qui balaie le front ; veste sombre sur un haut bordeaux, sans col
  arthaud: u => {
    const d = contour(70, 62, 168, 38, 30);
    return `<path d="M100 4 C34 4 10 54 14 118 C16 160 12 196 22 228 L62 228 C54 192 50 160 52 132 L148 132 C150 160 146 192 138 228 L178 228 C188 196 184 160 186 118 C190 54 166 4 100 4 Z" fill="#5A3A26"/>` +
      corps('#262B3B') + '<path d="M70 213 Q100 232 130 213 L136 240 L64 240 Z" fill="#7E2236"/>' + revers('#1E2230') + cou(18, 186) +
      visage(u, d, plis(150, 38) + front(112, 20, 1)) +
      `<path d="M72 26 C112 14 170 30 177 94 C181 124 177 148 173 170 L157 170 C160 136 158 112 150 96 C128 88 100 68 77 48 C64 62 51 80 46 102 C43 124 43 148 44 170 L28 170 C21 126 23 74 44 44 C52 34 62 28 72 26 Z" fill="#6E4830"/>` +
      `<path d="M77 48 C100 70 126 86 150 96 M88 34 C116 44 146 60 164 84 M72 26 C66 40 56 60 50 84 M36 120 C33 140 33 156 35 168 M166 118 C169 138 168 154 165 168" fill="none" stroke="#4A2F1F" stroke-width="2.4" stroke-linecap="round"/>`;
  },
  // Raphaël Glucksmann : visage long et étroit, cheveux bruns courts plaqués en arrière, golfes dégarnis aux tempes, grand front, barbe de trois jours, chemise blanche ouverte sans cravate
  glucksmann: u => {
    const d = contour(70, 60, 178, 34, 24);
    const barbe = `<linearGradient id="b${u}" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="196"><stop offset="0" stop-color="#5E4C48" stop-opacity="0"/><stop offset="1" stop-color="#5E4C48" stop-opacity=".34"/></linearGradient>` +
      `<path d="M-10 130 C30 138 62 156 100 160 C138 156 170 138 210 130 L210 240 L-10 240 Z" fill="url(#b${u})"/>`;
    const joues = ride('M42 146 C45 160 51 170 60 177') + ride('M158 146 C155 160 149 170 140 177');
    const cheveux = `<path d="M30 112 C20 62 54 20 102 18 C150 16 184 58 172 110 C170 90 164 70 154 54 C142 60 128 64 112 64 C92 64 72 58 52 52 C40 66 32 88 30 112 Z" fill="#2B221E"/>` +
      `<path d="M30 104 C27 116 28 128 32 136 L36 110 Z" fill="#2B221E"/><path d="M172 102 C175 114 174 126 170 134 L166 108 Z" fill="#2B221E"/>` +
      `<path d="M60 40 C80 30 106 28 128 32 M70 52 C92 44 120 44 140 48" fill="none" stroke="#56463D" stroke-width="2.4" stroke-linecap="round"/>`;
    return corps('#1D2742') + '<path d="M74 213 L100 240 L126 213 Z" fill="#F7F8FB"/>' + revers('#172036') + cou(19, 188) +
      '<path d="M86 212 L100 234 L114 212 Z" fill="#DCA582"/>' +
      '<path d="M76 208 L95 236 L100 223 L86 200 Z" fill="#FFFFFF"/><path d="M124 208 L105 236 L100 223 L114 200 Z" fill="#FFFFFF"/>' +
      oreilles(72, 128, 12, 22) + visage(u, d, joues + front(80, 32, 3) + barbe) + cheveux;
  },
  // Marine Le Pen : grande chevelure blonde à mèche de côté qui tombe sur les épaules, mâchoire carrée, veste marine
  rn: u => {
    const d = contour(78, 82, 166, 36, 38);
    return `<path d="M100 -4 C18 -4 -8 50 -2 122 C2 172 -6 212 4 244 L196 244 C206 212 198 172 202 122 C208 50 182 -4 100 -4 Z" fill="#C79A3E"/>` +
      corps('#232A55') + '<path d="M80 213 L100 236 L120 213 Z" fill="#ECEDF3"/>' + revers('#1A2046') + cou(22, 186) +
      visage(u, d, plis(142, 46)) +
      `<path d="M16 124 C4 50 58 6 118 8 C180 10 206 62 188 122 C178 82 152 62 120 60 C102 88 68 106 16 124 Z" fill="#E4BE5E"/>` +
      `<path d="M20 116 C10 166 16 210 32 244 L-4 244 L-4 130 Z" fill="#E4BE5E"/><path d="M184 112 C194 162 188 210 172 244 L204 244 L204 128 Z" fill="#E4BE5E"/>` +
      `<path d="M40 92 C70 56 106 42 148 40 M62 70 C94 44 128 34 170 46 M8 160 C10 190 16 214 24 236 M192 156 C190 188 184 214 176 236" fill="none" stroke="#B4852E" stroke-width="2.6" stroke-linecap="round"/>`;
  },
  // David Lisnard : cheveux courts bruns à raie, tempes grises, costume et cravate, écharpe tricolore de maire
  lisnard: u => {
    const d = contour(80, 74, 170, 32, 32);
    return corps('#25366B') + chemise + cravate('#1C2550') + revers('#1E2C5A') +
      `<clipPath id="c${u}"><path d="${CORPS}"/></clipPath><g clip-path="url(#c${u})">` +
      `<path d="M10 214 L30 208 L150 252 L122 252 Z" fill="#1F3FA8"/><path d="M30 208 L50 203 L178 252 L150 252 Z" fill="#F7F8FB"/><path d="M50 203 L70 198 L206 252 L178 252 Z" fill="#D12F23"/></g>` +
      cou(21, 186) + oreilles(82, 120, 13, 23) + visage(u, d, plis(146, 42) + front(82, 34, 2)) +
      `<path d="M18 118 C6 44 60 8 108 10 C160 12 196 48 182 114 C174 84 156 66 126 62 L80 66 C52 72 30 90 18 118 Z" fill="#584333"/>` +
      `<path d="M80 66 C94 46 122 36 156 42" fill="none" stroke="#3B2C21" stroke-width="3.5" stroke-linecap="round"/>` +
      `<path d="M66 40 C84 30 104 26 124 28" fill="none" stroke="#6E5644" stroke-width="2.5" stroke-linecap="round"/>` +
      `<path d="M19 110 C17 124 19 138 24 148 L30 114 Z" fill="#A59D95"/><path d="M181 106 C183 122 181 138 176 148 L170 112 Z" fill="#A59D95"/>`;
  },
  // Jean-Luc Mélenchon : cheveux gris rejetés en arrière, front dégarni, grosses lunettes carrées, visage rond, col officier
  lfi: u => {
    const d = contour(84, 86, 164, 34, 46);
    return corps('#384055') + `<path d="M70 210 Q100 222 130 210 L132 228 Q100 240 68 228 Z" fill="#4C5671"/><circle cx="100" cy="236" r="3" fill="#232838"/>` +
      cou(24, 186) + oreilles(86, 122, 13, 24) +
      visage(u, d, plis(150, 50) + ride('M34 168 C42 190 62 204 82 208') + ride('M166 168 C158 190 138 204 118 208') + front(84, 32, 3)) +
      `<path d="M18 116 C10 50 54 14 100 14 C146 14 190 50 182 116 C174 86 162 66 146 56 C132 72 116 76 100 76 C84 76 68 72 54 56 C38 66 26 86 18 116 Z" fill="#C6C9D1"/>` +
      `<path d="M50 40 C74 26 126 26 150 40 M36 62 C60 40 140 40 164 62" fill="none" stroke="#9DA2AD" stroke-width="2.4" stroke-linecap="round"/>` +
      `<g fill="rgba(255,255,255,.32)" stroke="#1D1F27" stroke-width="6.5" stroke-linejoin="round"><rect x="26" y="106" width="64" height="44" rx="6"/><rect x="110" y="106" width="64" height="44" rx="6"/></g>` +
      `<path d="M90 120 L110 120 M26 114 L14 110 M174 114 L186 110" stroke="#1D1F27" stroke-width="6" stroke-linecap="round"/>`;
  },
  // Édouard Philippe : crâne rasé, visage long, grandes oreilles, barbe blanche courte qui suit la mâchoire, costume sombre
  philippe: u => {
    const d = contour(76, 70, 186, 12, 30);
    const barbe = `<path d="M-10 104 C18 108 34 134 56 150 C72 160 88 162 100 162 C112 162 128 160 144 150 C166 134 182 108 210 104 L210 240 L-10 240 Z" fill="#ECECEF"/>` +
      `<path d="M70 156 C84 146 116 146 130 156 C116 164 84 164 70 156 Z" fill="#ECECEF"/>` +
      `<path d="M22 130 l5 4 M30 150 l5 3 M40 170 l5 4 M56 184 l5 3 M74 194 l4 4 M126 194 l-4 4 M144 184 l-5 3 M160 170 l-5 4 M170 150 l-5 3 M178 130 l-5 4 M100 190 l0 6 M88 176 l2 5 M112 176 l-2 5" stroke="#C6C8D0" stroke-width="2.2" stroke-linecap="round"/>`;
    const crane = `<path d="M10 64 C20 22 60 6 100 6 C140 6 180 22 190 64 C164 42 134 34 100 34 C66 34 36 42 10 64 Z" fill="#E2B391" opacity=".75"/>`;
    return corps('#252C3D') + chemise + cravate('#1B2A6E') + revers('#1E2433') + cou(20, 190) + oreilles(80, 118, 15, 28) +
      visage(u, d, crane + front(66, 34, 3) + barbe);
  },
  // Fabien Roussel : visage droit, presque rectangulaire, mâchoire large et carrée ; cheveux blancs coupés court en brosse, dessus plat et dru ; costume sombre, chemise blanche au col ouvert
  roussel: u => {
    const d = contour(80, 80, 172, 30, 46);
    // bord du dessus : petites touffes irrégulières, dessus presque plat
    const h = [3, 5, 2, 4, 6, 3, 5, 2, 4, 5, 3, 6, 2, 4];
    const dessus = h.map((k, i) => { const x0 = 46 + i * 7.7, x1 = x0 + 7.7; return `Q${(x0 + 3.85).toFixed(1)} ${24 - k} ${x1.toFixed(1)} 24`; }).join(' ');
    const brosse = `<path d="M18 114 C14 80 20 44 46 26 L46 24 ${dessus} L154 26 C180 44 186 80 182 114 C178 98 172 86 162 78 C142 66 122 62 100 62 C78 62 58 66 38 78 C28 86 22 98 18 114 Z" fill="#EEEFF2"/>` +
      `<path d="M18 114 C14 80 20 44 46 26 C34 46 30 74 30 98 C26 102 22 108 18 114 Z M182 114 C186 80 180 44 154 26 C166 46 170 74 170 98 C174 102 178 108 182 114 Z" fill="#DDE0E6"/>` +
      `<path d="${[[56, 30], [66, 34], [77, 29], [88, 33], [99, 30], [110, 34], [121, 29], [132, 33], [143, 30], [61, 44], [83, 42], [105, 45], [127, 42], [72, 54], [116, 54]].map(([x, y]) => `M${x} ${y} l1.5 6`).join(' ')}" stroke="#C4C9D1" stroke-width="1.8" stroke-linecap="round"/>`;
    return corps('#272E44') + '<path d="M72 213 L100 240 L128 213 Z" fill="#F7F8FB"/>' + revers('#1F2538') + cou(25, 186) +
      '<path d="M84 211 L100 232 L116 211 Z" fill="#DCA582"/>' +
      '<path d="M72 206 L94 236 L100 222 L84 198 Z" fill="#FFFFFF"/><path d="M128 206 L106 236 L100 222 L116 198 Z" fill="#FFFFFF"/>' +
      oreilles(82, 124, 13, 24) +
      visage(u, d, plis(148, 44) + front(84, 30, 2) + ride('M56 190 C70 198 86 201 100 201 C114 201 130 198 144 190', 2)) + brosse;
  },
  // Dominique de Villepin : immense crinière argentée rejetée en arrière jusqu'à la nuque, visage long, rides du front, pochette blanche
  villepin: u => {
    const d = contour(74, 68, 178, 34, 30);
    return `<path d="M100 -6 C20 -6 -10 42 -4 104 C0 144 10 170 26 188 C36 166 30 136 34 120 L166 120 C170 136 164 166 174 188 C190 170 200 144 204 104 C210 42 180 -6 100 -6 Z" fill="#BCC1CC"/>` +
      `<path d="M8 150 C12 168 18 180 26 188 M192 150 C188 168 182 180 174 188" fill="none" stroke="#9EA4B1" stroke-width="2.4" stroke-linecap="round"/>` +
      corps('#1E2440') + chemise + cravate('#7E8FBF') + revers('#181D36') + '<path d="M26 236 L44 222 L52 238 Z" fill="#FFFFFF"/>' +
      cou(20, 190) + oreilles(76, 126, 12, 22) + visage(u, d, plis(160, 40) + front(80, 34, 3)) +
      `<path d="M20 118 C2 36 70 -4 122 2 C182 10 206 62 182 118 C174 80 148 58 108 56 C70 56 38 78 20 118 Z" fill="#E5E7EC"/>` +
      `<path d="M52 28 C86 10 128 10 160 28 M34 56 C74 26 136 22 176 52 M28 84 C62 50 138 46 180 80" fill="none" stroke="#AFB4C1" stroke-width="2.8" stroke-linecap="round"/>`;
  }
};
function portrait(id, fond) {
  const d = DESSINS[id]; if (!d) return '';
  const u = 'p' + (++compteur);
  return `<svg viewBox="0 0 200 240" aria-hidden="true" focusable="false"><rect width="200" height="240" fill="${fond || '#E3E8F5'}"/>${d(u)}</svg>`;
}
window.FR = window.FR || {}; window.FR.portrait = portrait;
})();
