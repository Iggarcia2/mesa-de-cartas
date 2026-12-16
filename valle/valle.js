/* El Valle de los Juncos · prototipo visual
   Juego original: mapa, facciones, nombres y dibujos propios. */
{
const $ = s => document.querySelector(s);
const INK = '#3b2a1a';

/* ---------- utilidades de dibujo a mano ---------- */
function rng(seed) { let n = seed | 0; return () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// contorno cerrado algo irregular, como dibujado a pulso
function wobble(cx, cy, rx, ry, seed, n = 14, amp = .07) {
  const r = rng(seed), pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - .5) * 2 * amp; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${mid(pts[n - 1], pts[0]).map(v => v.toFixed(1)).join(' ')}`;
  pts.forEach((p, i) => { const m = mid(p, pts[(i + 1) % n]); d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; });
  return d + 'Z';
}
// línea con una leve curva, para caminos
function bend(a, b, k) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y; return {x: mx - dy * k, y: my + dx * k}; }

/* ---------- palos ---------- */
const SUIT = {
  hoja:   {n: 'Hoja',   c: '#6f9a3f', d: '#3f6421', ic: '<path d="M0-9C7-6 8 3 0 9C-8 3-7-6 0-9z"/><path class="vein" d="M0-7V8"/>'},
  agua:   {n: 'Agua',   c: '#4f8fb8', d: '#275c7f', ic: '<path d="M0-9C4-3 7 1 7 4a7 7 0 0 1-14 0c0-3 3-7 7-13z"/><path class="vein" d="M-3 4a3 3 0 0 0 3 3"/>'},
  piedra: {n: 'Piedra', c: '#b88a4a', d: '#7a5426', ic: '<path d="M-8 5l2-8 6-4 6 3 2 9-7 3z"/><path class="vein" d="M-2-5l1 5 5 2"/>'},
  luz:    {n: 'Luciérnaga', c: '#e6b93a', d: '#9c7410', ic: '<circle r="4.5"/><path class="vein" d="M0-9v3M0 6v3M-9 0h3M6 0h3M-6-6l2 2M4 4l2 2M6-6l-2 2M-4 4l-2 2"/>'}
};

/* ---------- facciones (propias) ---------- */
const FAC = {
  dique:  {n: 'Gremio del Dique', who: 'castores', c: '#c0702e', l: '#f1c592', d: '#6e3b12'},
  galeria:{n: 'Las Galerías',     who: 'topos',    c: '#7a6aa6', l: '#d3cbe8', d: '#3e3263'},
  coro:   {n: 'El Coro del Juncal', who: 'ranas',  c: '#4f9a54', l: '#c6e5b4', d: '#25562a'},
  viajera:{n: 'La Viajera',       who: 'nutria',   c: '#3f8ea6', l: '#bfe1ea', d: '#1d5263'}
};

/* ---------- cabezas de los animales (dibujo propio) ---------- */
const HEAD = {
  // castor: cara redonda, orejitas, dientes grandes
  dique: c => `<g class="head">
    <circle cx="-9" cy="-11" r="4.5" fill="${c.d}"/><circle cx="9" cy="-11" r="4.5" fill="${c.d}"/>
    <ellipse rx="14" ry="13" fill="${c.c}"/>
    <ellipse cy="5" rx="8.5" ry="6.5" fill="${c.l}"/>
    <ellipse cy="1.5" rx="3.2" ry="2.3" fill="${INK}" stroke="none"/>
    <rect x="-3" y="6" width="6" height="5.5" rx="1" fill="#fffaf0"/><path d="M0 6v5.5" stroke-width=".8"/>
    <circle cx="-5.5" cy="-3" r="1.8" fill="${INK}" stroke="none"/><circle cx="5.5" cy="-3" r="1.8" fill="${INK}" stroke="none"/></g>`,
  // topo: hocico rosado alargado, ojitos chicos, garras
  galeria: c => `<g class="head">
    <ellipse rx="14" ry="12" fill="${c.c}"/>
    <path d="M-6 3C-4 10 4 10 6 3" fill="${c.l}"/>
    <ellipse cy="6.5" rx="4" ry="3" fill="#e79aa6"/>
    <path d="M-4.5-4h3M1.5-4h3" stroke-width="1.6"/>
    <path d="M-13 9l-3 3M-11 11l-2 3.5M13 9l3 3M11 11l2 3.5" stroke-width="1.3"/></g>`,
  // rana: ojos grandes arriba, boca ancha
  coro: c => `<g class="head">
    <circle cx="-7" cy="-9" r="5.5" fill="${c.c}"/><circle cx="7" cy="-9" r="5.5" fill="${c.c}"/>
    <ellipse cy="1" rx="15" ry="11" fill="${c.c}"/>
    <circle cx="-7" cy="-9.5" r="3" fill="#fffaf0"/><circle cx="7" cy="-9.5" r="3" fill="#fffaf0"/>
    <circle cx="-6.5" cy="-9" r="1.5" fill="${INK}" stroke="none"/><circle cx="7.5" cy="-9" r="1.5" fill="${INK}" stroke="none"/>
    <path d="M-9 3Q0 9 9 3" fill="none"/><circle cx="-10" cy="1" r="2" fill="${c.l}" stroke="none"/><circle cx="10" cy="1" r="2" fill="${c.l}" stroke="none"/></g>`,
  // nutria: cara alargada, hocico blanco, bigotes y pañuelo
  viajera: c => `<g class="head">
    <circle cx="-9" cy="-9" r="3" fill="${c.d}"/><circle cx="9" cy="-9" r="3" fill="${c.d}"/>
    <ellipse rx="12.5" ry="13" fill="#9a6b43"/>
    <ellipse cy="5" rx="8" ry="6" fill="#f1e3c8"/>
    <ellipse cy="1.5" rx="2.8" ry="2" fill="${INK}" stroke="none"/>
    <circle cx="-5" cy="-3" r="1.7" fill="${INK}" stroke="none"/><circle cx="5" cy="-3" r="1.7" fill="${INK}" stroke="none"/>
    <path d="M-3 5h-8M-3 7l-7 2M3 5h8M3 7l7 2" stroke-width=".7"/>
    <path d="M-10 11Q0 16 10 11l-1 4Q0 19-9 15z" fill="${c.c}"/></g>`
};
const head = (f, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" class="ink">${HEAD[f](FAC[f])}</g>`;

/* ---------- mapa ---------- */
const CL = [
  {n: 'Juncal',       x: 100, y: 120, s: 'agua',   k: 2},
  {n: 'Molino Viejo', x: 330, y: 92,  s: 'piedra', k: 2, ruin: 1},
  {n: 'Colmena',      x: 620, y: 112, s: 'hoja',   k: 2},
  {n: 'Piedra Gris',  x: 880, y: 100, s: 'piedra', k: 1},
  {n: 'Sauce',        x: 190, y: 330, s: 'hoja',   k: 2},
  {n: 'Remanso',      x: 450, y: 318, s: 'agua',   k: 3},
  {n: 'Cañaveral',    x: 700, y: 330, s: 'agua',   k: 2},
  {n: 'Barranca',     x: 895, y: 345, s: 'piedra', k: 2, ruin: 1},
  {n: 'Las Raíces',   x: 105, y: 560, s: 'piedra', k: 2, ruin: 1},
  {n: 'Vado',         x: 380, y: 572, s: 'agua',   k: 2},
  {n: 'Hondonada',    x: 650, y: 560, s: 'hoja',   k: 2, ruin: 1},
  {n: 'Zarzal',       x: 890, y: 585, s: 'hoja',   k: 1}
];
// caminos de tierra y tramos de río (los tramos de río también son caminos para quien navega)
const PATHS = [[0,1],[1,2],[2,3],[2,6],[3,7],[5,6],[6,7],[6,10],[7,11],[4,8],[8,9],[9,10],[10,11],[1,4]];
const RIVER = [[0,4],[4,5],[5,9]];

function mapSVG() {
  const r = rng(21);
  let s = `<defs>
    <pattern id="paper" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 12L12 0" stroke="#000" stroke-opacity=".025"/></pattern>
    <radialGradient id="meadow" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#e9e2b0"/><stop offset=".7" stop-color="#d9d79a"/><stop offset="1" stop-color="#c6c487"/></radialGradient>
  </defs>
  <rect width="1000" height="700" rx="18" fill="url(#meadow)"/>
  <rect width="1000" height="700" rx="18" fill="url(#paper)"/>`;

  // manchas de pasto más oscuro
  for (let i = 0; i < 26; i++) {
    const x = r() * 1000, y = r() * 700;
    s += `<path class="tint" d="${wobble(x, y, 40 + r() * 70, 25 + r() * 40, i + 300, 10, .2)}"/>`;
  }

  // río principal y afluente, con orillas de tinta
  const riverD = 'M495 -10C520 90 470 150 470 230S455 300 450 318S410 430 395 500S360 640 340 710';
  const tribD = 'M-10 70C40 90 80 100 100 120S150 230 190 330S330 330 450 318';
  [tribD, riverD].forEach((d, i) => {
    s += `<path d="${d}" class="riverbank" stroke-width="${i ? 54 : 40}"/><path d="${d}" class="river" stroke-width="${i ? 44 : 31}"/>` +
      `<path d="${d}" class="ripple" stroke-width="${i ? 44 : 31}"/>`;
  });
  // laguna del Remanso
  s += `<path class="riverbank" fill="currentColor" d="${wobble(450, 318, 96, 72, 5, 16, .09)}" stroke-width="10"/><path class="pond" d="${wobble(450, 318, 92, 68, 5, 16, .09)}"/>`;
  for (let i = 0; i < 5; i++) s += `<path class="lily" d="M${380 + i * 33} ${262 + (i % 2) * 110}m-7 0a7 5 0 1 0 14 0a7 5 0 1 0-14 0"/>`;

  // caminos de tierra: banda clara y huellas de tinta
  PATHS.forEach(([a, b], i) => {
    const A = CL[a], B = CL[b], m = bend(A, B, (i % 2 ? .08 : -.08));
    const d = `M${A.x} ${A.y}Q${m.x.toFixed(0)} ${m.y.toFixed(0)} ${B.x} ${B.y}`;
    s += `<path class="trail" d="${d}"/><path class="trail-dots" d="${d}"/>`;
  });

  // bosque: árboles agrupados lejos de claros, caminos y agua
  const near = (x, y) => CL.some(c => Math.hypot(c.x - x, c.y - y) < 92) ||
    Math.abs(x - (470 - (y - 230) * .25)) < 48 && y > 0 && y < 700 && Math.hypot(450 - x, 318 - y) > 0;
  const trees = [];
  for (let i = 0; i < 900 && trees.length < 170; i++) {
    const x = 20 + r() * 960, y = 20 + r() * 660;
    if (near(x, y) || trees.some(t => Math.hypot(t.x - x, t.y - y) < 21)) continue;
    if (PATHS.some(([a, b]) => distSeg(x, y, CL[a], CL[b]) < 24)) continue;
    if (RIVER.some(([a, b]) => distSeg(x, y, CL[a], CL[b]) < 36)) continue;
    trees.push({x, y, r: 11 + r() * 8, k: r()});
  }
  trees.sort((a, b) => a.y - b.y).forEach((t, i) => {
    const pine = t.k > .72;
    s += `<ellipse class="tshadow" cx="${(t.x + 5).toFixed(1)}" cy="${(t.y + t.r * .8).toFixed(1)}" rx="${(t.r * .9).toFixed(1)}" ry="${(t.r * .35).toFixed(1)}"/>`;
    s += pine
      ? `<path class="pine" d="M${t.x.toFixed(1)} ${(t.y - t.r * 1.3).toFixed(1)}l${(t.r * .8).toFixed(1)} ${(t.r * 1.9).toFixed(1)}h${(-t.r * 1.6).toFixed(1)}z"/>`
      : `<path class="crown c${i % 3}" d="${wobble(t.x, t.y, t.r, t.r * .92, i + 900, 9, .12)}"/><path class="crown-hi" d="${wobble(t.x - t.r * .3, t.y - t.r * .3, t.r * .42, t.r * .34, i + 1900, 7, .1)}"/>`;
  });
  // pastitos y flores
  for (let i = 0; i < 70; i++) {
    const x = r() * 1000, y = r() * 700; if (near(x, y)) continue;
    s += r() > .5 ? `<path class="tuft" d="M${x.toFixed(0)} ${y.toFixed(0)}l-3-7M${x.toFixed(0)} ${y.toFixed(0)}l1-8M${x.toFixed(0)} ${y.toFixed(0)}l4-6"/>`
      : `<circle class="flower f${i % 3}" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6"/>`;
  }

  // claros
  CL.forEach((c, i) => {
    const su = SUIT[c.s];
    s += `<g class="clear" data-i="${i}">
      <path class="cl-shadow" d="${wobble(c.x + 4, c.y + 6, 64, 54, i + 40)}"/>
      <path class="cl-ground" d="${wobble(c.x, c.y, 64, 54, i + 40)}"/>
      <path class="cl-ring" d="${wobble(c.x, c.y, 56, 46, i + 80, 12, .05)}" style="stroke:${su.c}"/>
      <g class="badge" transform="translate(${c.x - 50} ${c.y - 36})"><circle r="13" fill="${su.c}"/><g class="sicon" transform="scale(.95)">${su.ic}</g></g>`;
    for (let k = 0; k < c.k; k++) {
      const sx = c.x - (c.k * 24 - 4) / 2 + k * 24;
      const ruin = c.ruin && k === c.k - 1;
      s += ruin ? ruinSVG(sx + 10, c.y - 22) : `<rect class="slot" x="${sx}" y="${c.y - 32}" width="20" height="20" rx="4"/>`;
    }
    const w = c.n.length * 8.2 + 26;
    s += `<g class="ribbon" transform="translate(${c.x} ${c.y + 50})"><path d="M${-w / 2 - 9} 3l9-11h${w}l9 11-9 11h${-w}z"/><text y="7">${c.n}</text></g></g>`;
  });

  // marco con la pista de puntos 0 a 30
  s += `<rect class="rim" x="3" y="3" width="994" height="694" rx="16"/>`;
  s += `<g class="key" transform="translate(744 14)"><rect width="242" height="30" rx="8"/>
    <path class="trail" d="M16 15h28"/><path class="trail-dots" d="M16 15h28"/><text x="54" y="20">camino</text>
    <path class="riverbank" d="M136 15h28" stroke-width="12"/><path class="river" d="M136 15h28" stroke-width="9"/><text x="174" y="20">río</text></g>`;
  return s;
}
function distSeg(x, y, A, B) {
  const dx = B.x - A.x, dy = B.y - A.y, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (y - A.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (A.x + t * dx), y - (A.y + t * dy));
}
const ruinSVG = (x, y) => `<g class="ruin" transform="translate(${x} ${y})"><path d="M-12 9h24l-3-9-4 1-2-8-6 1-2 6-5-1z"/><path class="ruin-l" d="M-6 9v-9M3 9v-6M-12 3h7M5 2h6"/></g>`;

/* ---------- piezas ---------- */
const meeple = (f, x, y, s = 1) => {
  const c = FAC[f];
  return `<g class="pc" transform="translate(${x} ${y}) scale(${s})">
    <ellipse class="pshadow" cx="3" cy="15" rx="11" ry="3.5"/>
    <path d="M-9 15c0-8 2-13 9-13s9 5 9 13z" fill="${c.c}"/>
    <g transform="translate(0 -6) scale(.55)">${HEAD[f](c)}</g></g>`;
};
const BLD = {
  casa: '<path d="M-6 4V-1l6-6 6 6v5z" fill="#fffaf0"/><rect x="-2" y="0" width="4" height="4" fill="#3b2a1a" stroke="none"/>',
  taller: '<path d="M-6 5l7-7M0-6l6 6-3 3-6-6z" fill="#fffaf0"/>',
  dique: '<rect x="-7" y="-5" width="14" height="4" rx="2" fill="#fffaf0"/><rect x="-7" y="1" width="14" height="4" rx="2" fill="#fffaf0"/>',
  tunel: '<ellipse rx="6.5" ry="4.5" fill="#2a2036"/><path d="M-7 1q7-9 14 0" fill="none" stroke="#fffaf0" stroke-width="1.4"/>',
  canto: '<path d="M-2 4V-6l7-2v9" fill="none" stroke="#fffaf0" stroke-width="1.6"/><circle cx="-4" cy="4" r="2.6" fill="#fffaf0"/><circle cx="3" cy="2" r="2.6" fill="#fffaf0"/>'
};
const tile = (f, kind, x, y, round) => `<g class="tile" transform="translate(${x} ${y})">
  <${round ? 'circle r="12"' : 'rect x="-12" y="-12" width="24" height="24" rx="4"'} class="tile-edge" fill="${FAC[f].d}" transform="translate(1.5 2.5)"/>
  <${round ? 'circle r="12"' : 'rect x="-12" y="-12" width="24" height="24" rx="4"'} fill="${FAC[f].c}"/><g class="ticon">${BLD[kind]}</g></g>`;
const ottersPawn = (x, y) => `<g class="pc pawn" transform="translate(${x} ${y})">
  <ellipse class="pshadow" cx="4" cy="20" rx="13" ry="4"/>
  <path d="M-11 20c0-11 3-18 11-18s11 7 11 18z" fill="${FAC.viajera.c}"/><path d="M8 4l10-14" stroke-width="2"/><circle cx="18" cy="-11" r="3" fill="#e6b93a"/>
  <g transform="translate(0 -8) scale(.7)">${HEAD.viajera(FAC.viajera)}</g></g>`;

function piecesSVG() {
  const at = i => CL[i];
  let s = '';
  // Gremio del Dique: Juncal es su casa
  s += tile('dique', 'casa', at(0).x - 12 + 0, at(0).y - 22) + tile('dique', 'taller', at(0).x + 12, at(0).y - 22);
  [-22, -6, 10, 26].forEach((dx, k) => s += meeple('dique', at(0).x + dx, at(0).y + 8 + (k % 2) * 4, .95));
  s += meeple('dique', at(4).x - 8, at(4).y + 8) + meeple('dique', at(4).x + 10, at(4).y + 10) + tile('dique', 'casa', at(4).x - 12, at(4).y - 22);
  s += meeple('dique', at(1).x + 18, at(1).y + 8);
  // diques sobre el afluente
  s += tile('dique', 'dique', 150, 228, true);
  // Las Galerías: Zarzal y Barranca
  s += tile('galeria', 'tunel', at(11).x + 30, at(11).y - 8, true);
  [-18, -2, 14].forEach((dx, k) => s += meeple('galeria', at(11).x + dx - 10, at(11).y + 10 + (k % 2) * 4));
  s += tile('galeria', 'tunel', at(7).x + 32, at(7).y - 6, true) + meeple('galeria', at(7).x - 10, at(7).y + 10);
  s += meeple('galeria', at(10).x + 20, at(10).y + 10);
  // El Coro del Juncal: Remanso y Cañaveral
  s += tile('coro', 'canto', at(5).x + 34, at(5).y - 4, true) + tile('coro', 'canto', at(6).x + 30, at(6).y - 4, true);
  [-18, 0].forEach(dx => s += meeple('coro', at(5).x + dx - 6, at(5).y + 12));
  s += meeple('coro', at(6).x - 12, at(6).y + 10) + meeple('coro', at(9).x - 10, at(9).y + 10);
  s += tile('coro', 'canto', at(9).x + 28, at(9).y - 4, true);
  // La Viajera en la Colmena
  s += ottersPawn(at(2).x + 4, at(2).y + 2);
  // combate en el Vado: dados de ejemplo
  s += `<g class="dice" transform="translate(${at(9).x - 62} ${at(9).y - 4})"><rect class="die" x="-9" y="-9" width="18" height="18" rx="4" transform="rotate(-12)"/><circle r="2"/><g transform="translate(16 6) rotate(9)"><rect class="die" x="-9" y="-9" width="18" height="18" rx="4"/><circle cx="-4" cy="-4" r="2"/><circle cx="4" cy="4" r="2"/></g></g>`;
  return s;
}

// pista de puntos: hojitas en el borde inferior
function trackSVG() {
  let s = '<g class="track">';
  const pos = k => [42 + k * 30.5, 672];
  for (let k = 0; k <= 30; k++) {
    const [x, y] = pos(k);
    s += `<g transform="translate(${x} ${y})" class="${k % 5 ? '' : 'five'}"><path class="leaf" d="${wobble(0, 0, 13, 11, k + 500, 8, .06)}"/><text y="4">${k}</text></g>`;
  }
  [['dique', 12], ['galeria', 9], ['coro', 7], ['viajera', 5]].forEach(([f, k], j) => {
    const [x, y] = pos(k);
    s += `<circle class="score" cx="${x + (j % 2 ? 9 : -9)}" cy="${y - 14 - (j > 1) * 7}" r="6" fill="${FAC[f].c}"/>`;
  });
  return s + '</g>';
}

$('#map').innerHTML = mapSVG() + piecesSVG() + trackSVG();

/* ---------- tableros de facción ---------- */
const portrait = f => `<svg class="portrait" viewBox="-24 -24 48 48"><circle r="22" fill="${FAC[f].l}" stroke="${INK}" stroke-width="2"/>${head(f, 0, 2, 1.1)}</svg>`;
const icon = (f, kind, round) => `<svg class="mini" viewBox="-16 -16 32 32">${tile(f, kind, 0, 0, round)}</svg>`;
const mini = f => `<svg class="mini" viewBox="-14 -14 28 32">${meeple(f, 0, -2, .9)}</svg>`;

function trackRow(f, kind, pts, done, round) {
  return `<div class="trk">${pts.map((p, i) => `<span class="${i < done ? 'used' : ''}">${i < done ? '' : icon(f, kind, round)}<b>+${p}</b></span>`).join('')}</div>`;
}
const BOARDS = {
  dique: () => `
    <p class="lead">Castores constructores. Levantan casas y talleres, y cierran el río con diques.</p>
    <h4>Casas <small>suman al construir</small></h4>${trackRow('dique', 'casa', [0, 1, 2, 2, 3, 4], 2)}
    <h4>Talleres <small>fabrican objetos</small></h4>${trackRow('dique', 'taller', [0, 1, 1, 2, 3, 3], 1)}
    <h4>Diques <small>cortan el paso por el río</small></h4>${trackRow('dique', 'dique', [1, 1, 1, 2], 1, true)}
    <div class="phases"><p><b>Mañana</b> Cada casa recluta un castor.</p><p><b>Tarde</b> Tres acciones: marchar, construir, poner un dique, batallar o fabricar.</p><p><b>Noche</b> Robás una carta, y otra más con tres casas.</p></div>
    <div class="reserve">${mini('dique')}<b>13</b><span>castores en reserva</span></div>`,
  galeria: () => `
    <p class="lead">Topos que viven bajo tierra. Entre dos túneles se pasa como si fueran vecinos.</p>
    <h4>Túneles <small>suman al cavar</small></h4>${trackRow('galeria', 'tunel', [1, 1, 2, 2, 3, 3, 4], 2, true)}
    <div class="note">Desde un túnel, el topo embosca: en esa batalla hace un golpe más.</div>
    <div class="phases"><p><b>Mañana</b> En cada túnel sale un topo.</p><p><b>Tarde</b> Tres acciones: moverse, cavar, emboscar o fabricar.</p><p><b>Noche</b> Si dominás tres claros con túnel, sumás uno.</p></div>
    <div class="reserve">${mini('galeria')}<b>10</b><span>topos en reserva</span></div>`,
  coro: () => `
    <p class="lead">Ranas cantoras. Llenan los claros de cantos y se mueven por el agua sin pedir permiso.</p>
    <h4>Cantos <small>suman al cantar</small></h4>${trackRow('coro', 'canto', [0, 1, 1, 2, 2, 3, 3, 4], 3, true)}
    <div class="note">Tres cantos unidos forman un coro: cada coro da un punto a la noche. Quien rompe un canto descarta una carta.</div>
    <div class="phases"><p><b>Mañana</b> Croar: una rana nueva en un claro con canto.</p><p><b>Tarde</b> Dos acciones: nadar, cantar, batallar o fabricar.</p><p><b>Noche</b> Cada coro suma un punto.</p></div>
    <div class="reserve">${mini('coro')}<b>11</b><span>ranas en reserva</span></div>`,
  viajera: () => `
    <p class="lead">Una nutria sola, con una mochila. Explora ruinas, hace encargos y comercia con todos.</p>
    <h4>Mochila</h4><div class="bag">${['bota', 'bota', 'linterna', 'remo', 'cuerda', 'tetera'].map((it, i) => `<span class="item ${i === 1 ? 'spent' : ''}">${ITEM[it]}<small>${it}</small></span>`).join('')}</div>
    <h4>Encargos</h4><div class="quests"><span style="--q:${SUIT.hoja.c}">Llevar miel <small>bota + cuerda</small></span><span style="--q:${SUIT.agua.c}">Buscar el anzuelo <small>remo + linterna</small></span></div>
    <div class="phases"><p><b>Mañana</b> Recupera tres objetos.</p><p><b>Tarde</b> Gasta objetos: viajar, explorar, encargos, ayudar o pelear.</p><p><b>Noche</b> Roba una carta.</p></div>`
};
const ITEM = {
  bota: '<svg viewBox="-12 -12 24 24"><path d="M-5-9h6v9l6 2v4h-12z" fill="#9a6b43"/></svg>',
  linterna: '<svg viewBox="-12 -12 24 24"><path d="M-5-4h10v11h-10z" fill="#e6b93a"/><path d="M-3-4v-3h6v3M0-7v-3" fill="none"/></svg>',
  remo: '<svg viewBox="-12 -12 24 24"><path d="M-8 9L5-4" stroke-width="2"/><path d="M3-2l3-8 4 2-4 7z" fill="#c09a5c"/></svg>',
  cuerda: '<svg viewBox="-12 -12 24 24"><circle r="7" fill="none" stroke-width="2.4" stroke="#b88a4a"/><circle r="3.5" fill="none" stroke-width="2" stroke="#b88a4a"/></svg>',
  tetera: '<svg viewBox="-12 -12 24 24"><path d="M-7-2h12v6a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z" fill="#4f8fb8"/><path d="M5 0q5 0 4 5M-3-2v-3h4v3" fill="none"/></svg>'
};
function boardHTML(f, active) {
  const c = FAC[f];
  return `<article class="fboard ${active ? 'active' : ''}" style="--fc:${c.c};--fl:${c.l};--fd:${c.d}">
    <header>${portrait(f)}<div><h3>${c.n}</h3><span class="who">los ${c.who}</span></div><span class="pts">${{dique: 12, galeria: 9, coro: 7, viajera: 5}[f]}<small>puntos</small></span></header>
    ${BOARDS[f]()}</article>`;
}
$('#colL').innerHTML = boardHTML('dique', true) + boardHTML('galeria');
$('#colR').innerHTML = boardHTML('coro') + boardHTML('viajera');

/* ---------- cartas ---------- */
const ART = {
  canasta: '<path d="M-16-2h32l-4 16h-24z" fill="#c09a5c"/><path d="M-12-2q12-16 24 0" fill="none" stroke-width="2"/><path d="M-10 4h20M-8 9h16" stroke-width="1"/>',
  luna: '<circle r="14" fill="#f3e2a7"/><circle cx="6" cy="-4" r="12" fill="var(--sc)" stroke="none"/>',
  bote: '<path d="M-17 4h34l-6 8h-22z" fill="#9a6b43"/><path d="M0 4V-15l11 15z" fill="#fffaf0"/>',
  martillo: '<path d="M-10 13L6-3" stroke-width="3"/><path d="M2-10l10 4-4 9-9-4z" fill="#8d8a80"/>',
  hongo: '<path d="M-15 0a15 11 0 0 1 30 0z" fill="#c0503a"/><rect x="-5" y="0" width="10" height="12" rx="3" fill="#f4ead3"/><circle cx="-6" cy="-5" r="2" fill="#fffaf0" stroke="none"/><circle cx="5" cy="-7" r="2.5" fill="#fffaf0" stroke="none"/>',
  farol: '<path d="M-7-6h14v16h-14z" fill="#f2d36b"/><path d="M-4-6v-4h8v4M0-10v-4" fill="none"/><path d="M-9 10h18" stroke-width="2"/>'
};
const HAND = [
  {n: 'Canasta de mimbre', s: 'hoja', a: 'canasta', t: 'Fabricar: dos hojas', p: 2, item: 1},
  {n: 'Noche de luciérnagas', s: 'luz', a: 'farol', t: 'Vale como cualquier palo.'},
  {n: 'Bote de corteza', s: 'agua', a: 'bote', t: 'Fabricar: agua y piedra', p: 2, item: 1},
  {n: 'Martillo del molino', s: 'piedra', a: 'martillo', t: 'Fabricar: una piedra', p: 1, item: 1},
  {n: 'Hongos del Sauce', s: 'hoja', a: 'hongo', t: 'Robás una carta extra esta noche.'}
];
$('#hand').innerHTML = HAND.map((c, i) => {
  const su = SUIT[c.s], o = i - (HAND.length - 1) / 2;
  return `<button class="card" style="--sc:${su.c};--sd:${su.d};--o:${o};--o2:${(o * o).toFixed(2)}">
    <span class="cbar"><svg viewBox="-12 -12 24 24" class="csuit">${su.ic}</svg>${su.n}</span>
    <span class="cname">${c.n}</span>
    <svg class="cart" viewBox="-24 -20 48 40">${ART[c.a]}</svg>
    <span class="ctext">${c.t}</span>
    ${c.p ? `<span class="cpts">+${c.p}</span>` : ''}</button>`;
}).join('');

$('#turn').innerHTML = `<span class="phase">Ronda 4</span><span class="ph on">Mañana</span><span class="ph cur">Tarde</span><span class="ph">Noche</span><span class="phase">2 de 3 acciones</span>`;
}
