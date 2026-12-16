/* El Valle de los Juncos · reglas del juego y jugadores de la computadora.
   Juego original. Funciona en el navegador (window.Valle) y en node (module.exports). */
(function (root) {
'use strict';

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
const PATHS = [[0,1],[1,2],[2,3],[2,6],[3,7],[5,6],[6,7],[6,10],[7,11],[4,8],[8,9],[9,10],[10,11],[1,4]];
const RIVER = [[0,4],[4,5],[5,9]];
const DAMPOS = [[147, 226], [322, 326], [414, 446]];
const FACS = ['dique', 'galeria', 'coro', 'viajera'];
const NAME = {dique: 'Gremio del Dique', galeria: 'Las Galerías', coro: 'El Coro del Juncal', viajera: 'La Viajera'};
const SNAME = {hoja: 'hoja', agua: 'agua', piedra: 'piedra', luz: 'luciérnaga'};
const WIN = 30;

/* ---------- tableros de facción ---------- */
const TRACK = {
  casa:   {pts: [0, 1, 1, 2, 3, 4], cost: [0, 2, 2, 3, 4, 5]},
  taller: {pts: [0, 1, 1, 2, 2, 3], cost: [0, 1, 2, 3, 4, 5]},
  dique:  {pts: [1, 1, 2, 2, 3, 4], cost: [1, 2, 2, 3, 4, 4]},
  tunel:  {pts: [0, 1, 1, 2, 2, 3, 4]},
  canto:  {pts: [0, 1, 1, 2, 2, 3, 3, 4]}
};
const KINDS = {dique: ['casa', 'taller'], galeria: ['tunel'], coro: ['canto']};
const MAXB = {casa: 6, taller: 6, dique: 3, tunel: 7, canto: 8};
const SUPPLY = {dique: 25, galeria: 20, coro: 18};
const ACTIONS = {dique: 3, galeria: 3, coro: 2};
const WORD = {casa: 'una casa', taller: 'un taller', dique: 'un dique', tunel: 'un túnel', canto: 'un canto'};
const WARRIOR = {dique: ['castor', 'castores'], galeria: ['topo', 'topos'], coro: ['rana', 'ranas']};

/* ---------- cartas (54) ---------- */
const CARDS = [];
const add = (s, n, t, x = {}) => CARDS.push(Object.assign({id: CARDS.length, s, n, t}, x));
const I = (s, n, item, cost, pts) => add(s, n, 'item', {item, cost, pts});
const P = (s, n, per, cost) => add(s, n, 'per', {per, cost});
const T = (s, n) => add(s, n, 'trampa');
const F = (s, n) => add(s, n, 'plano');
// hoja
T('hoja', 'Hojarasca traicionera');
I('hoja', 'Botas de musgo', 'bota', ['hoja'], 1); I('hoja', 'Remo de rama', 'remo', ['hoja'], 1);
I('hoja', 'Cuerda de enredadera', 'cuerda', ['hoja', 'hoja'], 2); I('hoja', 'Tetera de bellota', 'tetera', ['hoja', 'hoja'], 2);
I('hoja', 'Farol de hojas', 'linterna', ['hoja', 'any'], 2);
P('hoja', 'Canasta de mimbre', 'canasta', ['hoja', 'hoja']); P('hoja', 'Fogata del claro', 'fogata', ['hoja', 'hoja', 'hoja']);
['Hongos del Sauce', 'Nido de zorzal', 'Trébol de cuatro', 'Miel silvestre', 'Bellotas', 'Helechos', 'Brote nuevo'].forEach(n => F('hoja', n));
// agua
T('agua', 'Trampa de juncos');
I('agua', 'Bote de corteza', 'remo', ['agua', 'piedra'], 2); I('agua', 'Botas de rana', 'bota', ['agua'], 1);
I('agua', 'Linterna de agua', 'linterna', ['agua'], 1); I('agua', 'Cuerda de junco', 'cuerda', ['agua'], 1);
I('agua', 'Tetera de barro', 'tetera', ['agua', 'agua'], 2);
P('agua', 'Tambor de calabaza', 'tambor', ['agua', 'agua']); P('agua', 'Escudo de caparazón', 'escudo', ['agua', 'agua']);
['Caracol del arroyo', 'Nenúfar', 'Lluvia de verano', 'Pez plateado', 'Niebla del río', 'Rocío', 'Libélula'].forEach(n => F('agua', n));
// piedra
T('piedra', 'Lluvia de piedras');
I('piedra', 'Botas herradas', 'bota', ['piedra', 'piedra'], 2); I('piedra', 'Farol de piedra', 'linterna', ['piedra'], 1);
I('piedra', 'Remo tallado', 'remo', ['piedra'], 1); I('piedra', 'Cuerda trenzada', 'cuerda', ['piedra', 'hoja'], 2);
I('piedra', 'Tetera de piedra', 'tetera', ['piedra'], 1);
P('piedra', 'Tambor de tronco', 'tambor', ['piedra', 'piedra']); P('piedra', 'Escudo de pizarra', 'escudo', ['piedra', 'piedra']);
['Piedra lunar', 'Cueva fresca', 'Musgo seco', 'Canto rodado', 'Ladera', 'Cantera', 'Eco de la barranca'].forEach(n => F('piedra', n));
// luciérnaga: vale como cualquier palo
T('luz', 'Luces engañosas'); T('luz', 'Luces engañosas');
I('luz', 'Farol de luciérnagas', 'linterna', ['any', 'any'], 2);
P('luz', 'Fogata dorada', 'fogata', ['any', 'any', 'any']);
['Noche de luciérnagas', 'Canción de la noche', 'Estrella fugaz', 'Luz de luna', 'Baile de luces'].forEach(n => F('luz', n));

const PER = {
  tambor: 'Al atacar hacés un golpe más.',
  escudo: 'Al defender recibís un golpe menos.',
  canasta: 'A la noche robás una carta más.',
  fogata: 'A la noche sumás un punto.'
};
const ITEMS = ['bota', 'linterna', 'remo', 'cuerda', 'tetera'];
const INAME = {bota: 'botas', linterna: 'linterna', remo: 'remo', cuerda: 'cuerda', tetera: 'tetera'};
const QUESTS = [
  {n: 'Llevar miel al panal', s: 'hoja', it: ['bota', 'cuerda']},
  {n: 'Curar un roble viejo', s: 'hoja', it: ['tetera', 'cuerda']},
  {n: 'Guiar a los erizos', s: 'hoja', it: ['linterna', 'bota']},
  {n: 'Buscar el anzuelo', s: 'agua', it: ['remo', 'linterna']},
  {n: 'Cruzar el arroyo', s: 'agua', it: ['remo', 'bota']},
  {n: 'Reparar la balsa', s: 'agua', it: ['cuerda', 'remo']},
  {n: 'Abrir la cueva', s: 'piedra', it: ['linterna', 'cuerda']},
  {n: 'Subir la barranca', s: 'piedra', it: ['bota', 'bota']},
  {n: 'Té con el ermitaño', s: 'piedra', it: ['tetera', 'linterna']}
].map((q, id) => Object.assign({id}, q));

function cardText(c) {
  if (c.t === 'item') return `Fabricar: ${INAME[c.item]}, +${c.pts} ${c.pts > 1 ? 'puntos' : 'punto'}.`;
  if (c.t === 'per') return 'Fabricar: ' + PER[c.per];
  if (c.t === 'trampa') return 'Trampa: al defender en un claro de este palo, dos golpes antes de los dados.';
  return c.s === 'luz' ? 'Vale como cualquier palo.' : 'Sirve para pagar y ayudar.';
}

/* ---------- azar con semilla ---------- */
function rnd(s) {
  s.rs = s.rs + 0x6D2B79F5 | 0;
  let t = Math.imul(s.rs ^ s.rs >>> 15, 1 | s.rs);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const shuffle = (s, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const die = s => Math.floor(rnd(s) * 4); // dados de 0 a 3

/* ---------- partida nueva ---------- */
function nuevo(opts = {}) {
  const s = {
    rs: (opts.seed == null ? Date.now() : opts.seed) | 0,
    facs: FACS.filter(f => !opts.facs || opts.facs.includes(f)),
    people: (opts.people || (opts.human ? [opts.human] : [])).slice(),
    round: 1, cur: 0, phase: 'manana', act: 0, march: 0, used: {}, helped: {}, extra: 0,
    cl: CL.map(() => ({w: {dique: 0, galeria: 0, coro: 0}, b: [], ruin: null, ruinItem: null})),
    dams: RIVER.map(() => false), deck: [], disc: [], qdeck: [], quests: [], log: [], winner: null, last: null,
    f: {}
  };
  FACS.forEach(f => s.f[f] = {hand: [], score: 0, per: [], sup: SUPPLY[f] || 0, built: {}, tr: 0});
  s.human = s.people[0] || null; // quien mira la pantalla; en partidas locales cambia en cada turno
  FACS.forEach(f => { if (!s.facs.includes(f)) s.f[f].out = true; });
  s.f.dique.built = {casa: 0, taller: 0, dique: 0};
  s.f.galeria.built = {tunel: 0};
  s.f.coro.built = {canto: 0};
  Object.assign(s.f.viajera, {at: 8, items: ['bota', 'bota', 'linterna', 'remo', 'cuerda', 'tetera'].map(k => ({k, ex: false})), qdone: {hoja: 0, agua: 0, piedra: 0}});
  // ruinas con un objeto escondido
  const ri = shuffle(s, ['remo', 'linterna', 'bota', 'tetera']);
  CL.forEach((c, i) => { if (c.ruin) { s.cl[i].ruin = true; s.cl[i].ruinItem = ri.pop(); } });
  if (s.f.viajera.out) s.f.viajera.at = -1;
  // Gremio del Dique: casa y taller en el Juncal, un castor en cada claro salvo Piedra Gris y Zarzal
  if (!s.f.dique.out) { putB(s, 0, 'dique', 'casa'); putB(s, 0, 'dique', 'taller');
    CL.forEach((c, i) => { if (i !== 3 && i !== 11) addW(s, 'dique', i, 1); }); }
  // Las Galerías: túnel y cuatro topos en el Zarzal
  if (!s.f.galeria.out) { putB(s, 11, 'galeria', 'tunel'); addW(s, 'galeria', 11, 4); }
  // El Coro: canto y tres ranas en Piedra Gris, una rana en Barranca
  if (!s.f.coro.out) { putB(s, 3, 'coro', 'canto'); addW(s, 'coro', 3, 3); addW(s, 'coro', 7, 1); }
  s.deck = shuffle(s, CARDS.map(c => c.id));
  s.qdeck = shuffle(s, QUESTS.map(q => q.id));
  s.quests = s.qdeck.splice(0, 3);
  s.facs.forEach(f => draw(s, f, 3, true));
  log(s, null, `Empieza la partida. Juega primero ${NAME[s.facs[0]]}.`);
  return s;
}

/* ---------- utilidades ---------- */
function log(s, f, m, extra = {}) { s.log.push(Object.assign({f, m, round: s.round}, extra)); }
const cur = s => s.facs[s.cur];
const isPerson = (s, f) => s.people.includes(f);
const card = id => CARDS[id];
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
function addW(s, f, i, n) { n = Math.min(n, s.f[f].sup); s.f[f].sup -= n; s.cl[i].w[f] += n; return n; }
function putB(s, i, f, k) { s.cl[i].b.push({f, k}); s.f[f].built[k]++; }
function free(s, i) { const c = s.cl[i]; return CL[i].k - c.b.length - (c.ruin ? 1 : 0); }
function draw(s, f, n, quiet) {
  let got = 0;
  for (let k = 0; k < n; k++) {
    if (!s.deck.length) { if (!s.disc.length) break; s.deck = shuffle(s, s.disc); s.disc = []; log(s, null, 'Se mezcla el descarte para formar un mazo nuevo.'); }
    s.f[f].hand.push(s.deck.pop()); got++;
  }
  if (!quiet && got) log(s, f, `${NAME[f]} roba ${plural(got, 'carta', 'cartas')}.`);
  return got;
}
function discardIdx(s, f, idx) { const id = s.f[f].hand.splice(idx, 1)[0]; s.disc.push(id); return id; }
function score(s, f, n, why) {
  if (!n || s.winner) return;
  s.f[f].score += n;
  log(s, f, `${NAME[f]} suma ${plural(n, 'punto', 'puntos')}${why ? ' por ' + why : ''}.`, {pts: n});
  if (s.f[f].score >= WIN) { s.winner = f; s.phase = 'fin'; log(s, f, `${NAME[f]} llega a ${WIN} puntos y gana la partida.`, {win: true}); }
}
const suitOk = (cardSuit, need) => need === 'any' || cardSuit === 'luz' || cardSuit === need;

/* ---------- quién domina un claro ---------- */
function power(s, i, f) { const c = s.cl[i]; return f === 'viajera' ? 0 : c.w[f] + c.b.filter(b => b.f === f).length; }
function ruler(s, i) {
  let best = null, bp = 0, tie = false;
  ['dique', 'galeria', 'coro'].forEach(f => { const p = power(s, i, f); if (p > bp) { best = f; bp = p; tie = false; } else if (p === bp && p > 0) tie = true; });
  return tie ? null : best;
}
const rules = (s, f, i) => ruler(s, i) === f;
const hasB = (s, i, f, k) => s.cl[i].b.some(b => b.f === f && (!k || b.k === k));

/* ---------- vecinos ---------- */
function pathAdj(i) { const a = []; PATHS.forEach(([x, y]) => { if (x === i) a.push(y); if (y === i) a.push(x); }); return a; }
function riverAdj(s, i) { const a = []; RIVER.forEach(([x, y], k) => { if (s.dams[k]) return; if (x === i) a.push(y); if (y === i) a.push(x); }); return a; }
function tunnelAdj(s, i) { if (!hasB(s, i, 'galeria', 'tunel')) return []; return s.cl.map((c, j) => j).filter(j => j !== i && hasB(s, j, 'galeria', 'tunel')); }

// destinos de una marcha: hace falta dominar el origen o el destino, salvo por agua (ranas) o por túnel (topos)
function moveDests(s, f, a) {
  if (f === 'viajera') return pathAdj(a);
  const out = new Set();
  pathAdj(a).forEach(b => { if (rules(s, f, a) || rules(s, f, b)) out.add(b); });
  if (f === 'coro') riverAdj(s, a).forEach(b => out.add(b));
  if (f === 'galeria') tunnelAdj(s, a).forEach(b => out.add(b));
  return [...out];
}
function moveOrigins(s, f) { return s.cl.map((c, i) => i).filter(i => s.cl[i].w[f] > 0 && moveDests(s, f, i).length); }

/* ---------- turno ---------- */
function canAct(s, f) { return !s.winner && cur(s) === f && s.phase === 'tarde'; }
function spendAction(s, f) { if (f === 'viajera') return; s.act--; }

function manana(s) {
  const f = cur(s), F = s.f[f];
  s.used = {}; s.helped = {}; s.march = 0;
  log(s, f, `Ronda ${s.round}: turno de ${NAME[f]}.`, {turn: true});
  if (f === 'dique') {
    let n = 0; s.cl.forEach((c, i) => c.b.forEach(b => { if (b.f === 'dique' && b.k === 'casa') n += addW(s, 'dique', i, 1); }));
    const t = F.built.taller; F.tr += t;
    log(s, f, `Mañana: las casas suman ${plural(n, 'castor', 'castores')} y los talleres dan ${plural(t, 'tronco', 'troncos')}.`);
  } else if (f === 'galeria' || f === 'coro') {
    let n = 0; const k = f === 'galeria' ? 'tunel' : 'canto';
    s.cl.forEach((c, i) => { if (hasB(s, i, f, k)) n += addW(s, f, i, 1); });
    log(s, f, `Mañana: ${f === 'galeria' ? 'salen' : 'croan'} ${plural(n, WARRIOR[f][0], WARRIOR[f][1])} ${f === 'galeria' ? 'de los túneles' : 'en los cantos'}.`);
  } else {
    const n = 3 + F.items.filter(it => it.k === 'tetera').length;
    let r = 0; F.items.forEach(it => { if (it.ex && r < n) { it.ex = false; r++; } });
    log(s, f, `Mañana: la Viajera recupera ${plural(r, 'objeto', 'objetos')}.`);
  }
  s.act = ACTIONS[f] || 0;
  s.phase = 'tarde';
}

function noche(s) {
  const f = cur(s), F = s.f[f];
  s.phase = 'noche'; s.march = 0;
  if (f === 'galeria') {
    const n = s.cl.filter((c, i) => hasB(s, i, 'galeria', 'tunel') && rules(s, 'galeria', i)).length;
    if (n >= 3) score(s, f, Math.floor((n - 1) / 2), 'dominar claros con túnel');
  }
  if (f === 'coro') { const g = coros(s); if (g) score(s, f, g, 'sus coros'); }
  if (F.per.includes('fogata')) score(s, f, F.per.filter(p => p === 'fogata').length, 'la fogata');
  if (s.winner) return 0;
  let n = (f === 'galeria' || f === 'coro' ? 2 : 1) + F.per.filter(p => p === 'canasta').length;
  if (f === 'dique' && F.built.casa >= 3) n++;
  if (f === 'viajera') n += F.items.filter(it => it.k === 'tetera').length > 1 ? 1 : 0;
  draw(s, f, n);
  return Math.max(0, F.hand.length - 5);
}
function endTurn(s) {
  if (s.winner) return;
  s.cur = (s.cur + 1) % s.facs.length;
  if (s.cur === 0) s.round++;
  s.phase = 'manana';
}

// grupos de cantos unidos (por caminos o río): cada grupo de tres o más es un coro
function coros(s) {
  const has = i => hasB(s, i, 'coro', 'canto'), seen = new Set(); let n = 0;
  s.cl.forEach((c, i) => {
    if (!has(i) || seen.has(i)) return;
    let size = 0; const st = [i]; seen.add(i);
    while (st.length) { const x = st.pop(); size++; [...pathAdj(x), ...RIVER.flatMap(([a, b]) => a === x ? [b] : b === x ? [a] : [])].forEach(y => { if (has(y) && !seen.has(y)) { seen.add(y); st.push(y); } }); }
    if (size >= 3) n += size - 2;
  });
  return n;
}

/* ---------- acciones ---------- */
function move(s, f, a, b, n) {
  if (!canAct(s, f) || f === 'viajera') return false;
  if (!(n >= 1 && s.cl[a].w[f] >= n && moveDests(s, f, a).includes(b))) return false;
  if (f === 'dique') { if (s.march) s.march = 0; else { if (s.act < 1) return false; s.act--; s.march = 1; } }
  else { if (s.act < 1) return false; s.act--; }
  s.cl[a].w[f] -= n; s.cl[b].w[f] += n;
  const via = f === 'galeria' && !pathAdj(a).includes(b) ? ' por los túneles' : f === 'coro' && !pathAdj(a).includes(b) ? ' nadando' : '';
  log(s, f, `${NAME[f]} mueve ${plural(n, WARRIOR[f][0], WARRIOR[f][1])} de ${CL[a].n} a ${CL[b].n}${via}.`, {i: b, from: a});
  return true;
}

function buildCost(s, f, k) {
  const n = s.f[f].built[k];
  if (n >= MAXB[k]) return null;
  if (f === 'dique') return TRACK[k].cost[n];
  return 1; // una carta del palo del claro
}
function buildSpots(s, f, k) {
  const out = [];
  if (k === 'dique') { RIVER.forEach(([a, b], seg) => { if (!s.dams[seg] && (rules(s, f, a) || rules(s, f, b))) out.push(seg); }); return out; }
  s.cl.forEach((c, i) => {
    if (free(s, i) < 1) return;
    if (f === 'coro' ? c.w.coro > 0 : rules(s, f, i)) {
      if (f === 'galeria' && hasB(s, i, 'galeria', 'tunel')) return;
      if (f === 'coro' && hasB(s, i, 'coro', 'canto')) return;
      out.push(i);
    }
  });
  return out;
}
function payCards(s, f, suit) { return s.f[f].hand.map((id, idx) => idx).filter(idx => suitOk(card(s.f[f].hand[idx]).s, suit)); }

function build(s, f, i, k, payIdx) {
  if (!canAct(s, f) || s.act < 1 || !(KINDS[f] || []).concat(f === 'dique' ? ['dique'] : []).includes(k)) return false;
  const cost = buildCost(s, f, k);
  if (cost == null || !buildSpots(s, f, k).includes(i)) return false;
  if (f === 'dique') { if (s.f.dique.tr < cost) return false; s.f.dique.tr -= cost; }
  else {
    if (payIdx == null || !payCards(s, f, CL[i].s).includes(payIdx)) return false;
    discardIdx(s, f, payIdx);
  }
  s.act--; s.march = 0;
  const n = s.f[f].built[k];
  if (k === 'dique') { s.dams[i] = true; s.f.dique.built.dique++; log(s, f, `El Gremio cierra el río entre ${CL[RIVER[i][0]].n} y ${CL[RIVER[i][1]].n} con un dique.`, {seg: i}); }
  else { putB(s, i, f, k); log(s, f, `${NAME[f]} ${f === 'galeria' ? 'cava' : f === 'coro' ? 'canta' : 'construye'} ${WORD[k]} en ${CL[i].n}.`, {i}); }
  score(s, f, TRACK[k].pts[n], WORD[k]);
  return true;
}

// fabricar: cada taller, túnel o canto da el palo de su claro, una vez por turno; la Viajera usa sus cuerdas
function craftSources(s, f) {
  const src = [];
  if (f === 'viajera') { const F = s.f.viajera; F.items.forEach((it, k) => { if (it.k === 'cuerda' && !it.ex) src.push({suit: CL[F.at].s, item: k}); }); return src; }
  const k = f === 'dique' ? 'taller' : f === 'galeria' ? 'tunel' : 'canto';
  s.cl.forEach((c, i) => c.b.forEach((b, bi) => { if (b.f === f && b.k === k && !s.used[i + ':' + bi]) src.push({suit: CL[i].s, key: i + ':' + bi}); }));
  return src;
}
function matchCost(cost, src) {
  // asigna fuentes a cada palo pedido (primero los palos concretos)
  const order = cost.map((c, k) => k).sort((a, b) => (cost[a] === 'any') - (cost[b] === 'any'));
  const take = [], used = new Set();
  const go = j => {
    if (j === order.length) return true;
    const need = cost[order[j]];
    for (let k = 0; k < src.length; k++) if (!used.has(k) && (need === 'any' || src[k].suit === need)) { used.add(k); take.push(k); if (go(j + 1)) return true; used.delete(k); take.pop(); }
    return false;
  };
  return go(0) ? take.map(k => src[k]) : null;
}
function canCraft(s, f, id) { const c = card(id); return (c.t === 'item' || c.t === 'per') && !!matchCost(c.cost, craftSources(s, f)); }
function craftable(s, f) { return s.f[f].hand.map((id, idx) => idx).filter(idx => canCraft(s, f, s.f[f].hand[idx])); }
function craft(s, f, idx) {
  if (!canAct(s, f)) return false;
  const id = s.f[f].hand[idx]; if (id == null) return false;
  const c = card(id), take = matchCost(c.cost || [], craftSources(s, f));
  if (!(c.t === 'item' || c.t === 'per') || !take) return false;
  take.forEach(t => { if (t.key) s.used[t.key] = 1; else s.f.viajera.items[t.item].ex = true; });
  s.f[f].hand.splice(idx, 1);
  if (c.t === 'per') { s.f[f].per.push(c.per); log(s, f, `${NAME[f]} fabrica ${c.n}: ${PER[c.per].toLowerCase()}`, {craft: id}); }
  else {
    s.disc.push(id);
    if (f === 'viajera') { s.f.viajera.items.push({k: c.item, ex: false}); log(s, f, `La Viajera fabrica ${c.n} y la guarda en la mochila.`, {craft: id}); }
    else { log(s, f, `${NAME[f]} fabrica ${c.n}.`, {craft: id}); score(s, f, c.pts, 'fabricar'); }
  }
  return true;
}

// el Gremio puede descartar una luciérnaga para ganar una acción más
function extra(s, idx) {
  if (!canAct(s, 'dique')) return false;
  const id = s.f.dique.hand[idx]; if (id == null || card(id).s !== 'luz') return false;
  discardIdx(s, 'dique', idx); s.act++;
  log(s, 'dique', 'El Gremio descarta una luciérnaga y gana una acción más.');
  return true;
}

/* ---------- batalla ---------- */
function present(s, i, f) {
  if (f === 'viajera') return s.f.viajera.at === i;
  const c = s.cl[i]; return c.w[f] > 0 || c.b.some(b => b.f === f);
}
function battleTargets(s, f, i) {
  if (f === 'viajera') { if (s.f.viajera.at !== i || !s.f.viajera.items.some(it => it.k === 'remo' && !it.ex)) return []; }
  else if (s.cl[i].w[f] < 1) return [];
  return FACS.filter(g => g !== f && present(s, i, g));
}
function battleSpots(s, f) { return s.cl.map((c, i) => i).filter(i => battleTargets(s, f, i).length); }
function remos(s) { return s.f.viajera.items.filter(it => it.k === 'remo').length; }
function strength(s, f, i) { return f === 'viajera' ? remos(s) : s.cl[i].w[f]; }
function ambushCards(s, f, i) { return s.f[f].hand.map((id, idx) => idx).filter(idx => { const c = card(s.f[f].hand[idx]); return c.t === 'trampa' && (c.s === 'luz' || c.s === CL[i].s); }); }

function hit(s, f, i, n, by) {
  // golpes: primero guerreros, después construcciones (la Viajera cansa y pierde objetos)
  let removed = 0;
  for (let k = 0; k < n; k++) {
    if (f === 'viajera') {
      const F = s.f.viajera, it = F.items.find(x => !x.ex && x.k !== 'remo') || F.items.find(x => !x.ex);
      if (it) it.ex = true;
      else if (F.items.length > 1) { const j = F.items.findIndex(x => x.k !== 'remo'); F.items.splice(j >= 0 ? j : 0, 1); }
      removed++;
      continue;
    }
    const c = s.cl[i];
    if (c.w[f] > 0) { c.w[f]--; s.f[f].sup++; removed++; continue; }
    const bs = c.b.map((b, bi) => bi).filter(bi => c.b[bi].f === f);
    if (!bs.length) break;
    const bi = bs.sort((x, y) => (c.b[x].k === 'casa') - (c.b[y].k === 'casa'))[0];
    const b = c.b.splice(bi, 1)[0];
    s.f[f].built[b.k]--; removed++;
    log(s, by, `${NAME[by]} rompe ${WORD[b.k]} de ${NAME[f]} en ${CL[i].n}.`, {i});
    score(s, by, 1, 'romper una construcción');
    if (b.k === 'canto' && s.f[by].hand.length) {
      const j = Math.floor(rnd(s) * s.f[by].hand.length); discardIdx(s, by, j);
      log(s, by, `El Coro se enoja: ${NAME[by]} descarta una carta.`);
    }
  }
  return removed;
}

// o.ambush: índice de la trampa que juega el defensor (o null). o.counter: el atacante cancela con su trampa
function battle(s, att, i, def, o = {}) {
  if (!canAct(s, att) || !battleTargets(s, att, i).includes(def)) return null;
  if (att !== 'viajera') { if (s.act < 1) return null; s.act--; s.march = 0; }
  else { s.f.viajera.items.find(it => it.k === 'remo' && !it.ex).ex = true; }
  const r = {i, att, def, amb: false, cancel: false, dice: null, ah: 0, dh: 0};
  log(s, att, `${NAME[att]} ataca a ${NAME[def]} en ${CL[i].n}.`, {i, battle: true});
  if (o.ambush != null && ambushCards(s, def, i).includes(o.ambush)) {
    discardIdx(s, def, o.ambush); r.amb = true;
    const counter = ambushCards(s, att, i);
    if (counter.length && o.counter !== false) {
      discardIdx(s, att, counter[0]); r.cancel = true;
      log(s, att, `${NAME[def]} tiende una trampa, pero ${NAME[att]} la desarma con otra.`, {i});
    } else {
      log(s, def, `${NAME[def]} tiende una trampa: dos golpes antes de los dados.`, {i});
      hit(s, att, i, 2, def);
      if (s.winner || (att !== 'viajera' && s.cl[i].w[att] < 1)) { log(s, att, 'El ataque se deshace antes de tirar los dados.'); return r; }
    }
  }
  const d1 = die(s), d2 = die(s); r.dice = [d1, d2];
  let ah = Math.min(Math.max(d1, d2), strength(s, att, i)), dh = Math.min(Math.min(d1, d2), strength(s, def, i));
  if (strength(s, def, i) === 0) ah++;
  if (att === 'galeria' && hasB(s, i, 'galeria', 'tunel')) ah++;
  if (def === 'galeria' && hasB(s, i, 'galeria', 'tunel')) dh++;
  ah += s.f[att].per.filter(p => p === 'tambor').length;
  if (s.f[def].per.includes('escudo')) ah = Math.max(0, ah - 1);
  if (s.f[att].per.includes('escudo')) dh = Math.max(0, dh - 1);
  r.ah = ah; r.dh = dh;
  log(s, att, `Dados: ${d1} y ${d2}. ${NAME[att]} hace ${plural(ah, 'golpe', 'golpes')} y ${NAME[def]} ${plural(dh, 'golpe', 'golpes')}.`, {i, dice: [d1, d2]});
  hit(s, def, i, ah, att);
  if (!s.winner) hit(s, att, i, dh, def);
  return r;
}

/* ---------- la Viajera ---------- */
const V = s => s.f.viajera;
const freeItem = (s, k) => V(s).items.findIndex(it => it.k === k && !it.ex);
function travel(s, to) {
  if (!canAct(s, 'viajera') || !pathAdj(V(s).at).includes(to)) return false;
  const k = freeItem(s, 'bota'); if (k < 0) return false;
  V(s).items[k].ex = true; const from = V(s).at; V(s).at = to;
  log(s, 'viajera', `La Viajera camina de ${CL[from].n} a ${CL[to].n}.`, {i: to, from});
  return true;
}
function canExplore(s) { return s.cl[V(s).at].ruin && freeItem(s, 'linterna') >= 0; }
function explore(s) {
  if (!canAct(s, 'viajera') || !canExplore(s)) return false;
  const i = V(s).at, c = s.cl[i];
  V(s).items[freeItem(s, 'linterna')].ex = true;
  c.ruin = false; V(s).items.push({k: c.ruinItem, ex: false});
  log(s, 'viajera', `La Viajera explora la ruina de ${CL[i].n} y encuentra ${INAME[c.ruinItem] === 'botas' ? 'unas botas' : 'un' + (c.ruinItem === 'linterna' || c.ruinItem === 'tetera' ? 'a ' : ' ') + INAME[c.ruinItem]}.`, {i});
  c.ruinItem = null;
  score(s, 'viajera', 1, 'explorar');
  return true;
}
function questOk(s, qid) {
  const q = QUESTS[qid]; if (!s.quests.includes(qid) || CL[V(s).at].s !== q.s) return false;
  const used = new Set();
  return q.it.every(k => { const j = V(s).items.findIndex((it, x) => it.k === k && !it.ex && !used.has(x)); if (j < 0) return false; used.add(j); return true; });
}
function quest(s, qid) {
  if (!canAct(s, 'viajera') || !questOk(s, qid)) return false;
  const q = QUESTS[qid], used = new Set();
  q.it.forEach(k => { const j = V(s).items.findIndex((it, x) => it.k === k && !it.ex && !used.has(x)); used.add(j); V(s).items[j].ex = true; });
  s.quests.splice(s.quests.indexOf(qid), 1);
  if (s.qdeck.length) s.quests.push(s.qdeck.shift());
  V(s).qdone[q.s]++;
  log(s, 'viajera', `La Viajera cumple el encargo «${q.n}».`, {i: V(s).at});
  score(s, 'viajera', V(s).qdone[q.s], 'el encargo');
  if (!s.winner) draw(s, 'viajera', 1);
  return true;
}
function helpTargets(s) {
  const i = V(s).at;
  return ['dique', 'galeria', 'coro'].filter(f => !s.helped[f] && present(s, i, f));
}
function helpCards(s) { const su = CL[V(s).at].s; return payCards(s, 'viajera', su); }
function help(s, f, idx) {
  if (!canAct(s, 'viajera') || !helpTargets(s).includes(f) || !helpCards(s).includes(idx)) return false;
  const j = V(s).items.findIndex(it => !it.ex); if (j < 0) return false;
  V(s).items[j].ex = true;
  const id = s.f.viajera.hand.splice(idx, 1)[0]; s.f[f].hand.push(id); s.helped[f] = 1;
  log(s, 'viajera', `La Viajera ayuda a ${NAME[f]} con una carta.`, {i: V(s).at});
  score(s, 'viajera', 1, 'ayudar');
  return true;
}

/* ---------- jugadores de la computadora ---------- */
function cardValue(s, f, id) {
  const c = card(id);
  if (c.t === 'trampa') return 6;
  if (c.t === 'per') return 5;
  if (c.t === 'item') return 3 + c.pts;
  return c.s === 'luz' ? 3 : 1;
}
function cheapest(s, f, list) { return list.slice().sort((a, b) => cardValue(s, f, s.f[f].hand[a]) - cardValue(s, f, s.f[f].hand[b]))[0]; }
const leader = (s, f) => { const m = Math.max(...s.facs.map(g => s.f[g].score)); return s.f[f].score === m; };

function botDiscard(s, f) {
  while (s.f[f].hand.length > 5) {
    const idx = cheapest(s, f, s.f[f].hand.map((x, k) => k));
    discardIdx(s, f, idx);
  }
}

function botStep(s) {
  const f = cur(s);
  if (s.pending) return 'wait';
  if (s.phase === 'manana') { manana(s); return 'manana'; }
  if (s.phase === 'tarde') { if (botTarde(s, f)) return 'act'; const d = noche(s); if (d) botDiscard(s, f); return 'noche'; }
  if (s.phase === 'noche') { endTurn(s); return 'fin'; }
  return null;
}

function botTarde(s, f) {
  if (s.winner) return false;
  // fabricar es gratis: primero las mejoras permanentes, después los objetos que más suman
  const cr = craftable(s, f);
  if (cr.length) {
    const best = cr.sort((a, b) => scoreCraft(s, f, b) - scoreCraft(s, f, a))[0];
    if (scoreCraft(s, f, best) > 0 && craft(s, f, best)) return true;
  }
  if (f === 'viajera') return botViajera(s);
  if (s.march) { const m = bestMove(s, f); if (m && m.v > .5) return move(s, f, m.a, m.b, m.n); s.march = 0; }
  if (s.act < 1) {
    if (f === 'dique') { const l = s.f.dique.hand.findIndex(id => card(id).s === 'luz' && card(id).t === 'plano'); if (l >= 0 && bestBuild(s, f)) return extra(s, l); }
    return false;
  }
  const opts = [];
  const b = bestBuild(s, f); if (b) opts.push(b);
  const t = bestBattle(s, f); if (t) opts.push(t);
  const m = bestMove(s, f); if (m) opts.push(m);
  if (!opts.length) return false;
  opts.sort((x, y) => y.v - x.v);
  const o = opts[0];
  if (o.v <= .2) return false;
  if (o.type === 'build') return build(s, f, o.i, o.k, o.pay);
  if (o.type === 'battle') return botBattle(s, f, o.i, o.def);
  return move(s, f, o.a, o.b, o.n);
}
function scoreCraft(s, f, idx) {
  const c = card(s.f[f].hand[idx]);
  if (c.t === 'per') { if (s.f[f].per.includes(c.per) && c.per !== 'fogata') return 0; return c.per === 'fogata' ? 6 : 4; }
  if (f === 'viajera') return ['remo', 'bota', 'linterna'].includes(c.item) ? 3 : 1;
  return c.pts + 1;
}
// si la persona defiende y tiene una trampa, la partida espera su respuesta
function botBattle(s, f, i, def) {
  if (isPerson(s, def) && ambushCards(s, def, i).length) { s.pending = {att: f, i, def}; return true; }
  return !!battle(s, f, i, def, {ambush: botAmbush(s, def, i, f)});
}
function resolvePending(s, idx) {
  const p = s.pending; if (!p) return null;
  delete s.pending;
  return battle(s, p.att, p.i, p.def, {ambush: idx == null ? null : idx});
}
function botAmbush(s, def, i, att) {
  if (isPerson(s, def)) return null; // la persona decide por su cuenta
  const a = ambushCards(s, def, i); if (!a.length) return null;
  if (att === 'viajera' || s.cl[i].w[att] <= 3 || s.cl[i].b.some(b => b.f === def)) return a[0];
  return null;
}
function bestBuild(s, f) {
  let best = null;
  const kinds = f === 'dique' ? ['casa', 'taller', 'dique'] : KINDS[f];
  kinds.forEach(k => {
    const cost = buildCost(s, f, k); if (cost == null) return;
    if (f === 'dique' && s.f.dique.tr < cost) return;
    const n = s.f[f].built[k], pts = TRACK[k].pts[n];
    buildSpots(s, f, k).forEach(i => {
      let pay = null;
      if (f !== 'dique') { const p = payCards(s, f, CL[i].s); if (!p.length) return; pay = cheapest(s, f, p); }
      let v = 2.5 + pts;
      if (k === 'casa') v += s.f.dique.built.casa < 3 ? 1.5 : .3;
      if (k === 'taller') v += s.f.dique.built.taller < 3 ? 1 : 0;
      if (k === 'dique') v -= .5;
      if (k !== 'dique') {
        const c = s.cl[i], mine = c.w[f], foe = FACS.filter(g => g !== f && g !== 'viajera').reduce((a, g) => a + c.w[g], 0);
        v += Math.min(mine - foe, 2) * .3;
        if (f === 'galeria' || f === 'coro') v += .2 * pathAdj(i).filter(j => hasB(s, j, f)).length;
      }
      if (pay != null) v -= cardValue(s, f, s.f[f].hand[pay]) * .25;
      v += rnd(s) * .3;
      if (!best || v > best.v) best = {type: 'build', k, i, pay, v};
    });
  });
  return best;
}
function bestBattle(s, f) {
  let best = null;
  battleSpots(s, f).forEach(i => battleTargets(s, f, i).forEach(def => {
    const c = s.cl[i], my = strength(s, f, i), their = strength(s, def, i);
    const bld = def === 'viajera' ? 0 : c.b.filter(b => b.f === def).length;
    let v;
    if (def === 'viajera') v = my >= 3 && s.f.viajera.items.filter(it => !it.ex).length <= 2 ? 1.2 : -1;
    else if (their === 0 && bld) v = 3 + bld;
    else if (bld && my >= their + 2) v = 2 + bld * .6;
    else if (my >= their + 3) v = 1;
    else v = -1;
    if (leader(s, def)) v += .8;
    if (f === 'galeria' && hasB(s, i, 'galeria', 'tunel')) v += .5;
    if (def !== 'viajera' && ambushCards(s, def, i).length && !isPerson(s, def)) v -= .3;
    if (!best || v > best.v) best = {type: 'battle', i, def, v};
  }));
  return best;
}
function want(s, f, i) {
  // cuánto le conviene a la facción llevar guerreros a un claro
  const c = s.cl[i]; let v = 0;
  const foes = FACS.filter(g => g !== f && g !== 'viajera');
  const foeW = foes.reduce((a, g) => a + c.w[g], 0), foeB = c.b.filter(b => b.f !== f).length;
  if (free(s, i) > 0 && !(f === 'galeria' && hasB(s, i, 'galeria', 'tunel')) && !(f === 'coro' && hasB(s, i, 'coro', 'canto'))) v += 1.4;
  if (!rules(s, f, i)) v += .5;
  if (foeB) v += foeW === 0 ? 1.6 : .7;
  v -= foeW * .25;
  if (f === 'dique' && c.b.some(b => b.f === 'dique') && c.w.dique < foeW + 1) v += 1.2;
  return v;
}
function bestMove(s, f) {
  let best = null;
  moveOrigins(s, f).forEach(a => {
    const c = s.cl[a], mine = c.b.filter(b => b.f === f).length;
    const foeW = FACS.filter(g => g !== f && g !== 'viajera').reduce((x, g) => x + c.w[g], 0);
    const keep = Math.max(mine ? 1 + Math.min(foeW, 2) : 0, rules(s, f, a) && foeW ? foeW + 1 : 0);
    const spare = c.w[f] - keep; if (spare < 1) return;
    moveDests(s, f, a).forEach(b => {
      const n = Math.min(spare, Math.max(1, 2 + FACS.filter(g => g !== f && g !== 'viajera').reduce((x, g) => x + s.cl[b].w[g], 0)));
      let v = want(s, f, b) - want(s, f, a) * .4 + Math.min(n, 3) * .1 + rnd(s) * .3;
      if (!best || v > best.v) best = {type: 'move', a, b, n, v};
    });
  });
  return best;
}
function dist(s, from, ok) {
  // pasos hasta el claro más cercano que cumple ok, y el primer paso
  const prev = {[from]: -1}, q = [from];
  while (q.length) {
    const x = q.shift();
    if (x !== from && ok(x)) { let y = x; while (prev[y] !== from) y = prev[y]; return {to: x, step: y}; }
    pathAdj(x).forEach(y => { if (!(y in prev)) { prev[y] = x; q.push(y); } });
  }
  return null;
}
function botViajera(s) {
  const F = V(s), i = F.at;
  if (canExplore(s)) return explore(s);
  const qd = s.quests.find(q => questOk(s, q)); if (qd != null) return quest(s, qd);
  // pelear contra construcciones sin defensa
  if (freeItem(s, 'remo') >= 0) {
    const tg = battleTargets(s, 'viajera', i).find(g => g !== 'viajera' && s.cl[i].w[g] === 0 && s.cl[i].b.some(b => b.f === g));
    if (tg) return botBattle(s, 'viajera', i, tg);
  }
  const ht = helpTargets(s), hc = helpCards(s);
  if (ht.length && hc.length && s.f.viajera.hand.length >= 3 && F.items.filter(it => !it.ex).length > 1) {
    const tgt = ht.sort((a, b) => s.f[a].score - s.f[b].score)[0];
    return help(s, tgt, cheapest(s, 'viajera', hc));
  }
  if (freeItem(s, 'bota') >= 0) {
    const free = k => F.items.filter(it => it.k === k && !it.ex).length;
    let goal = null;
    if (free('linterna')) goal = dist(s, i, x => s.cl[x].ruin);
    if (!goal) {
      const okQ = s.quests.filter(q => { const Q = QUESTS[q]; const need = {}; Q.it.forEach(k => need[k] = (need[k] || 0) + 1); return Object.keys(need).every(k => free(k) - (k === 'bota') >= need[k]); });
      if (okQ.length) goal = dist(s, i, x => okQ.some(q => QUESTS[q].s === CL[x].s));
    }
    if (!goal && free('bota') > 1) goal = dist(s, i, x => ['dique', 'galeria', 'coro'].some(g => present(s, x, g) && !s.helped[g]) && x !== i);
    if (goal) return travel(s, goal.step);
  }
  return false;
}

/* ---------- partida entera, para pruebas ---------- */
function simulate(seed, maxRounds = 40, facs) {
  const s = nuevo({seed, facs});
  let guard = 0;
  while (!s.winner && s.round <= maxRounds && guard++ < 20000) botStep(s);
  return s;
}

const API = {CL, PATHS, RIVER, DAMPOS, FACS, NAME, SNAME, WIN, TRACK, KINDS, MAXB, SUPPLY, ACTIONS, WORD, WARRIOR, CARDS, PER, ITEMS, INAME, QUESTS,
  cardText, nuevo, cur, isPerson, card, ruler, rules, hasB, free, pathAdj, riverAdj, moveDests, moveOrigins, manana, noche, endTurn, coros,
  move, buildCost, buildSpots, payCards, build, craftSources, craftable, canCraft, craft, extra, battleTargets, battleSpots, ambushCards, battle,
  travel, canExplore, explore, resolvePending, defAmbush: botAmbush, questOk, quest, helpTargets, helpCards, help, freeItem, botStep, botDiscard, simulate, strength, discardIdx, present};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Valle = API;
})(this);
