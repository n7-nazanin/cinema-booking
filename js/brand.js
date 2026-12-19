/* Brand mark: a gold reel with five ports, a velvet drape with a gold tie-back, and a film-tail swoosh.
 * Add class "rich" for the detailed version (gradients, rim, highlight). Drawn once, reused. */
(function (root) {
  'use strict';
  let uid = 0;
  const ring = (n, radius, fn) => Array.from({ length: n }, (_, i) => {
    const a = (-90 + (360 / n) * i) * Math.PI / 180;
    return fn((70 + radius * Math.cos(a)).toFixed(1), (48 + radius * Math.sin(a)).toFixed(1));
  }).join('');

  const mark = (cls = '', height = 48) => {
    const id = `m${++uid}`;
    const rich = /\brich\b/.test(cls);
    const ports = ring(5, 21, (x, y) => `<circle class="reel-hole" cx="${x}" cy="${y}" r="9.5"/>`);
    const dots = ring(5, 3.4, (x, y) => `<circle class="reel-dot" cx="${x}" cy="${y}" r="1.1"/>`);
    const ticks = rich ? ring(24, 35.6, (x, y) => `<circle class="tick" cx="${x}" cy="${y}" r="1.1"/>`) : '';
    const defs = rich ? `<defs>
      <radialGradient id="${id}d" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#fbe7ae"/><stop offset=".5" stop-color="#e8c474"/><stop offset="1" stop-color="#a87b2c"/></radialGradient>
      <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7dc9c"/><stop offset="1" stop-color="#b8862f"/></linearGradient>
      <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b02c4a"/><stop offset=".55" stop-color="#8b1f38"/><stop offset="1" stop-color="#4b1f44"/></linearGradient>
    </defs>` : '';
    const f = (g) => (rich ? ` style="fill:url(#${id}${g})"` : '');
    const extra = rich ? `
    <circle class="groove" cx="70" cy="48" r="33"/>${ticks}
    <path class="spec" d="M42 33A31 31 0 0 1 64 17"/>` : '';
    const tie = rich ? `<path class="cord" d="M2 70C9 64 15 62 21 62"/><circle class="tassel" cx="3" cy="73" r="2.2"/><path class="cord" d="M3 75L2 83"/><path class="fold" d="M18 2C14 22 16 36 10 54"/>` : '';
    return `<svg class="mark ${cls}" viewBox="0 0 124 100" width="${Math.round(height * 1.24)}" height="${height}" aria-hidden="true" focusable="false">${defs}
    <path class="curtain-shape"${f('c')} d="M0 0H36C27 16 31 38 18 66C12 77 6 84 0 88Z"/>
    <path class="fold" d="M12 0C8 22 12 44 4 74"/><path class="fold" d="M24 0C19 20 23 40 14 62"/><path class="fold lit" d="M30 3C25 18 28 34 22 50"/>${tie}
    <circle class="reel-disc"${f('d')} cx="70" cy="48" r="38"/>${extra}
    <g class="spin">${ports}<circle class="reel-hole" cx="70" cy="48" r="6.5"/>${dots}</g>
    ${rich ? '<circle class="hub-ring" cx="70" cy="48" r="8.6"/>' : ''}
    <circle class="ring" cx="70" cy="48" r="38" pathLength="1"/>
    <circle class="glint" cx="70" cy="48" r="38" pathLength="1"/>
    <path class="tail"${f('t')} d="M96 76C102 88 112 96 123 95C111 100 96 96 90 84Z"/>
  </svg>`;
  };

  root.Cinema = Object.assign(root.Cinema || {}, { mark });
  document.querySelectorAll('[data-mark]').forEach((el) => { el.innerHTML = mark(el.dataset.mark, +el.dataset.h || 48); });
})(window);
