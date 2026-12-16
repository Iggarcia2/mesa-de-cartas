{
/* =========================================================
   Mesa de pruebas: cartas animadas con GSAP + CSS 3D
   Coordenadas de la mesa: 1000 × 640 px (lógicos).
   .card  -> x, y, z, rotationX, scale   (posición y "pararse")
   .inner -> rotationZ (giro sobre la mesa), rotationY (dar vuelta)
   ========================================================= */
const $ = s => document.querySelector(s);
const body = document.body;
const stage = $('#stage'), fit = $('#fit'), table = $('#table');
const cardsEl = $('#cards'), shadowsEl = $('#shadows'), piecesEl = $('#pieces');
const rand = (a, b) => a + Math.random() * (b - a);
const wait = s => new Promise(r => gsap.delayedCall(s, r));
const isBV = () => body.classList.contains('boardview'); // vista Tablero o Partida: el tablero solo, grande

/* ---------- Ambientaciones ---------- */
const AMBS = [
  {id: 'clasico',   name: 'Paño clásico', sw: 'radial-gradient(circle,#2f8a52,#134a29)'},
  {id: 'taberna',   name: 'Taberna',      sw: 'repeating-linear-gradient(90deg,#7a4a22 0 6px,#6b3d1a 6px 9px)'},
  {id: 'moderno',   name: 'Moderno',      sw: 'linear-gradient(135deg,#23272e 58%,#40e0d0 58% 66%,#23272e 66%)'},
  {id: 'pergamino', name: 'Pergamino',    sw: 'radial-gradient(circle,#e8d7ae,#b89a5e)'},
  {id: 'nocturno',  name: 'Nocturno',     sw: 'radial-gradient(circle at 30% 35%,#fff 0 1px,transparent 2px),radial-gradient(circle at 70% 60%,#fff 0 1px,transparent 2px),radial-gradient(circle,#2c2a6e,#100f30)'}
];
$('#ambs').innerHTML = AMBS.map(a =>
  `<button class="amb${a.id === 'clasico' ? ' on' : ''}" data-amb="${a.id}"><span style="background:${a.sw}"></span>${a.name}</button>`
).join('');

/* ---------- Barajas ---------- */
const SVG = {
  o: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#e0a82e" stroke="#8a5a00" stroke-width="2"/><circle cx="20" cy="20" r="9" fill="none" stroke="#8a5a00" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="#8a5a00"/></svg>',
  c: '<svg viewBox="0 0 40 40"><path d="M9 5h22c0 11-5 16-11 17C14 21 9 16 9 5z" fill="#c0392b" stroke="#6e1a12" stroke-width="1.5"/><rect x="18" y="21" width="4" height="9" fill="#a5301f"/><ellipse cx="20" cy="33" rx="9" ry="3.5" fill="#c0392b" stroke="#6e1a12" stroke-width="1.5"/></svg>',
  e: '<svg viewBox="0 0 40 40"><path d="M20 2l3.5 6v19h-7V8z" fill="#b8c9d9" stroke="#2c4f73" stroke-width="1.5"/><rect x="10" y="26" width="20" height="4" rx="2" fill="#2c6fbb"/><rect x="18" y="30" width="4" height="7" rx="1" fill="#2c6fbb"/></svg>',
  b: '<svg viewBox="0 0 40 40"><path d="M15 37L17.5 10Q17.5 3 22 3Q27.5 3 26 10L23.5 37Z" fill="#4a9a52" stroke="#1d4d24" stroke-width="1.5"/><circle cx="19.5" cy="15" r="2" fill="#1d4d24"/><circle cx="23.5" cy="24" r="2" fill="#1d4d24"/><circle cx="20.5" cy="31" r="1.6" fill="#1d4d24"/></svg>'
};
const SUITS = [['sol', '#c98a12'], ['luna', '#2a5597'], ['brasa', '#b8382c'], ['musgo', '#3f7d45']];
const TITLES = ['Farol del muelle', 'Mapa roto', 'Llave antigua', 'Cuerda larga', 'Brújula', 'Pan de viaje', 'Campana', 'Escudo de roble',
  'Carta sellada', 'Atajo', 'Emboscada', 'Mercado', 'Refugio', 'Tormenta', 'Puente', 'Hoguera', 'Torre vigía', 'Alianza secreta', 'Botín', 'Hierbas'];
const TEXTS = ['Al jugarla, robá una carta.', 'Mové una ficha a un lugar vecino.', 'Ganás 1 punto por cada lugar que controles.',
  'Descartala para cancelar un ataque.', 'Objeto, 2 puntos.', 'Objeto, 1 punto.', 'Mirá la mano de un rival.', 'Tu próximo movimiento es gratis.'];
const DECKS = {
  propia: {
    suits: SUITS,
    ranks: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
    face(r, s) {
      const i = SUITS.indexOf(s) * 10 + +r, cost = i % 5 === 0 ? '?' : s[0][0].toUpperCase();
      return `<div class="face fc" style="--k:${s[1]}">
        <div class="band">${s[0]}</div>
        <div class="ttl">${TITLES[i % TITLES.length]}</div>
        <div class="txt">${TEXTS[(i * 3) % TEXTS.length]}</div>
        <div class="cost">${cost}</div></div>`;
    }
  },
  francesa: {
    suits: [['s', '♠', 0], ['h', '♥', 1], ['d', '♦', 1], ['c', '♣', 0]],
    ranks: ['A', '2', '3', '4', '5', '6', '7', 'J', 'Q', 'K'],
    face(r, s) {
      const g = s[1] + '︎', fig = 'JQK'.includes(r);
      return `<div class="face${s[2] ? ' red' : ''}">
        <div class="corner tl">${r}<i>${g}</i></div>
        <div class="center${fig ? ' figure' : ''}">${fig ? `<b>${r}</b>` : `<span class="glyph">${g}</span>`}</div>
        <div class="corner br">${r}<i>${g}</i></div></div>`;
    }
  },
  espanola: {
    suits: [['o'], ['c'], ['e'], ['b']],
    ranks: ['1', '2', '3', '4', '5', '6', '7', '10', '11', '12'],
    face(r, s) {
      const fig = {10: 'S', 11: 'C', 12: 'R'}[r], ic = SVG[s[0]];
      return `<div class="face">
        <div class="corner tl">${r}${ic}</div>
        <div class="center${fig ? ' figure' : ''}">${fig ? `<b>${fig}</b>` : ic}</div>
        <div class="corner br">${r}${ic}</div></div>`;
    }
  }
};

/* ---------- Estilos de animación ---------- */
const STY = {
  rebote: {move: 'power2.inOut', lift: 'power2.out', land: 'bounce.out', squash: 1.07},
  suave:  {move: 'sine.inOut',   lift: 'sine.out',   land: 'power2.out', squash: 1},
  arcade: {move: 'back.inOut(1.5)', lift: 'back.out(2)', land: 'elastic.out(1,0.4)', squash: 1.14},
  seca:   {move: 'power3.inOut', lift: 'power1.out', land: 'power4.in',  squash: 1}
};
let style = 'rebote';

/* ---------- Cámara ---------- */
const cam = {tilt: 0};
const camK = () => cam.tilt / 64;
function applyCam() {
  const k = camK();
  gsap.set(table, {rotationX: cam.tilt, z: k * 130, y: -k * 10});
  body.style.setProperty('--tilt', cam.tilt.toFixed(1));
  $('#tilt').value = Math.round(cam.tilt);
  $('#tiltOut').textContent = Math.round(cam.tilt) + '°';
  if (isBV()) fitStage();
  // las cartas en mano se "paran" hacia la cámara a medida que se inclina la mesa
  hand.forEach((c, i) => { if (!gsap.isTweening(c.el)) setCard(c, c.home = handSlot(i, hand.length)); });
  opp.forEach((c, i) => { if (!gsap.isTweening(c.el)) setCard(c, c.home = oppSlot(i, opp.length)); });
}
function goCam(tilt) {
  gsap.to(cam, {tilt, duration: 1, ease: 'power2.inOut', overwrite: true, onUpdate: applyCam,
    onComplete: () => { layoutHand(.3); layoutOpp(.3); }});
  document.querySelectorAll('#cams button').forEach(b =>
    b.classList.toggle('on', +{cenital: 0, tres: 38, primera: 64}[b.dataset.cam] === tilt));
}

/* ---------- Ajuste al tamaño de pantalla ---------- */
// En la vista Tablero la escena se acerca al tablero (540 × 340, centro en 500, 310) y se puede arrastrar
const view = {zoom: 1, x: 0, y: 0};
const canPan = () => body.dataset.vista === 'tablero';
// en la Partida, si la pantalla es ancha, el mazo y el descarte van a los costados del tablero
const sideRoom = () => 0;
function fitStage() {
  if (isBV()) {
    // en la Partida el tablero queda fijo: siempre entero y centrado, sin zoom ni arrastre
    const v = canPan() ? view : {zoom: .93, x: 0, y: 0};
    const side = sideRoom();
    const s = Math.min((stage.clientWidth - 2 * side) / 556, stage.clientHeight / 356) * v.zoom;
    stage.style.setProperty('--side', side + 'px');
    // transformación plana (2D): el navegador dibuja el tablero a la resolución real y queda nítido
    fit.style.transform = `translate(${v.x}px,${v.y + 10 * s}px) scale(${s})`;
    stage.style.perspective = 'none';
    return;
  }
  const s = Math.min(stage.clientWidth / 1100, stage.clientHeight / 760);
  fit.style.transform = `scale3d(${s},${s},${s})`;
  stage.style.perspective = (1100 * s) + 'px';
}
const ro = new ResizeObserver(fitStage);
ro.observe(stage);

/* ---------- Posiciones ---------- */
function deckSlot(i)  { return {x: 120 + i * .12, y: 310 - i * .22, z: 2 + i * .7, rx: 0, rz: 0, s: 1}; }
const boardOn = () => body.dataset.board === 'on';
function doneSlot(i)  { return {x: 880 + i * .12, y: (boardOn() ? 425 : 310) - i * .22, z: 2 + i * .7, rx: 0, rz: rand(-5, 5), s: 1}; }
function handSlot(i, n) {
  const k = camK(), off = i - (n - 1) / 2, sp = Math.min(80, 440 / Math.max(n, 1));
  return {x: 500 + off * sp * (1 - .12 * k), y: 562 + off * off * 3 + k * 8, z: 14 + i * .6 + k * 64,
          rx: -cam.tilt * .82, rz: off * 5, s: 1 + k * .12};
}
function oppSlot(i, n) {
  const k = camK(), off = i - (n - 1) / 2, sp = Math.min(52, 300 / Math.max(n, 1));
  return {x: 500 + off * sp, y: 78 - off * off * 2, z: 4 + i * .5 + k * 56,
          rx: -cam.tilt * .75, rz: 180 - off * 4, s: .9};
}
function pileSlot(i) {
  if (boardOn()) return {x: 880 + rand(-18, 18), y: 205 + rand(-14, 14), z: 3 + i * 1.3, rx: 0, rz: rand(-20, 20), s: 1};
  return {x: 500 + rand(-45, 45), y: 300 + rand(-28, 28), z: 3 + i * 1.3, rx: 0, rz: rand(-32, 32), s: 1};
}

/* ---------- Estado ---------- */
let cards = [], deck = [], hand = [], opp = [], pile = [], done = [], crafted = [];

function setZone(c, z) {
  for (const a of [deck, hand, opp, pile, done, crafted]) { const i = a.indexOf(c); if (i > -1) a.splice(i, 1); }
  ({deck, hand, opp, pile, done, crafted})[z].push(c);
  c.zone = z;
  c.el.classList.toggle('mine', z === 'hand');
  if (z !== 'hand') c.el.classList.remove('glow');
}
function setCard(c, t) {
  gsap.set(c.el, {x: t.x, y: t.y, z: t.z, rotationX: t.rx, scale: t.s});
  gsap.set(c.inner, {rotationZ: t.rz, rotationY: c.up ? 0 : 180});
}

function build() {
  gsap.killTweensOf('*');
  big = Promise.resolve();
  cardsEl.innerHTML = shadowsEl.innerHTML = '';
  cards = []; deck = []; hand = []; opp = []; pile = []; done = []; crafted = [];
  const d = DECKS[body.dataset.baraja];
  for (const s of d.suits) for (const r of d.ranks) {
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `<div class="inner">${d.face(r, s)}<div class="back"></div></div>`;
    const sh = document.createElement('div');
    sh.className = 'shadow';
    cardsEl.append(el); shadowsEl.append(sh);
    const c = {el, sh, inner: el.firstElementChild, up: false, zone: 'deck', flying: false, home: null};
    el.addEventListener('click', () => { if (c.zone === 'hand') { audio(); playCard(c); } });
    el.addEventListener('pointerenter', () => {
      if (c.zone !== 'hand' || c.flying || !c.home) return;
      c.el.classList.add('glow');
      gsap.to(c.el, {z: c.home.z + 30, y: c.home.y - 24, scale: c.home.s * 1.06, duration: .2, ease: 'power2.out', overwrite: 'auto'});
      snd('flick', .4);
    });
    el.addEventListener('pointerleave', () => {
      c.el.classList.remove('glow');
      if (c.zone !== 'hand' || c.flying || !c.home) return;
      gsap.to(c.el, {z: c.home.z, y: c.home.y, scale: c.home.s, duration: .25, ease: 'power2.out', overwrite: 'auto'});
    });
    cards.push(c); deck.push(c);
  }
  shuffleData();
}

function shuffleData() {
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  deck.forEach((c, i) => { c.up = false; setCard(c, deckSlot(i)); });
}

/* ---------- La animación base: una carta vuela a un lugar ---------- */
function fly(c, t, {dur = .6, arc = 140, flip = null, thump = true, swish = true} = {}) {
  const s = STY[style];
  gsap.killTweensOf([c.el, c.inner]);
  const id = c.fid = (c.fid || 0) + 1;
  c.flying = true;
  c.home = t;
  const tl = gsap.timeline({onComplete: () => { if (c.fid === id) c.flying = false; }});
  const top = Math.max(t.z, gsap.getProperty(c.el, 'z')) + arc;
  tl.to(c.el, {x: t.x, y: t.y, rotationX: t.rx, duration: dur, ease: s.move}, 0)
    .to(c.inner, {rotationZ: t.rz, duration: dur, ease: s.move}, 0)
    .to(c.el, {z: top, duration: dur * .42, ease: s.lift}, 0)
    .to(c.el, {z: t.z, duration: dur * .58, ease: s.land}, dur * .42)
    .to(c.el, {scale: t.s * s.squash, duration: dur * .3, ease: 'power1.out'}, dur * .3)
    .to(c.el, {scale: t.s, duration: dur * .3, ease: 'power2.out'}, dur * .75);
  if (flip !== null) {
    c.up = flip;
    tl.to(c.inner, {rotationY: flip ? 0 : 180, duration: dur * .55, ease: 'power2.inOut'}, dur * .12);
  }
  if (swish) tl.call(snd, ['swish'], 0);
  if (thump) tl.call(snd, ['thump'], dur * .9);
  return tl;
}

function layoutHand(dur = .35) {
  hand.forEach((c, i) => {
    const t = c.home = handSlot(i, hand.length);
    if (c.flying) return;
    gsap.to(c.el, {x: t.x, y: t.y, z: t.z, rotationX: t.rx, scale: t.s, duration: dur, ease: 'power2.out', overwrite: 'auto'});
    gsap.to(c.inner, {rotationZ: t.rz, duration: dur, ease: 'power2.out', overwrite: 'auto'});
  });
}
function layoutOpp(dur = .35) {
  opp.forEach((c, i) => {
    const t = c.home = oppSlot(i, opp.length);
    if (c.flying) return;
    gsap.to(c.el, {x: t.x, y: t.y, z: t.z, rotationX: t.rx, scale: t.s, duration: dur, ease: 'power2.out', overwrite: 'auto'});
    gsap.to(c.inner, {rotationZ: t.rz, duration: dur, ease: 'power2.out', overwrite: 'auto'});
  });
}

/* ---------- Acciones ----------
   Repartir y barajar juntan todas las cartas, así que van en fila:
   si se pide uno mientras corre el otro, espera a que termine. */
let big = Promise.resolve();
const serial = fn => (big = big.then(fn, fn));

function gatherAll() {
  const out = cards.filter(c => c.zone !== 'deck');
  if (!out.length) return Promise.resolve();
  const tl = gsap.timeline();
  out.forEach((c, k) => {
    setZone(c, 'deck');
    tl.add(fly(c, deckSlot(deck.length - 1), {dur: .45, arc: 50, flip: false, thump: false, swish: k % 4 === 0}), k * .025);
  });
  return tl.then(() => shuffleData());
}

const deal = () => serial(dealNow);
function dealNow() {
  return gatherAll().then(() => {
    const tl = gsap.timeline();
    const order = [];
    for (let k = 0; k < 5; k++) { order.push([deck[deck.length - 1], 'opp']); setZone(deck[deck.length - 1], 'opp');
                                  order.push([deck[deck.length - 1], 'hand']); setZone(deck[deck.length - 1], 'hand'); }
    order.forEach(([c, z], k) => {
      const mine = z === 'hand', arr = mine ? hand : opp, i = arr.indexOf(c);
      const t = mine ? handSlot(i, arr.length) : oppSlot(i, arr.length);
      tl.add(fly(c, t, {dur: .5, arc: 90, flip: mine, thump: false}), k * .11);
    });
    return tl;
  });
}

function playCard(c) {
  if (!hand.length) return deal().then(() => wait(.3)).then(() => playCard());
  c = c || hand[Math.floor(Math.random() * hand.length)];
  setZone(c, 'pile');
  hideHint();
  const tl = fly(c, pileSlot(pile.length - 1), {dur: .62, arc: 170, flip: true});
  layoutHand(.4);
  return tl;
}

function oppPlay() {
  if (!opp.length) return Promise.resolve();
  const c = opp[Math.floor(Math.random() * opp.length)];
  setZone(c, 'pile');
  const tl = fly(c, pileSlot(pile.length - 1), {dur: .7, arc: 190, flip: true});
  layoutOpp(.4);
  return tl;
}

function collect() {
  if (!pile.length) return Promise.resolve();
  const tl = gsap.timeline();
  [...pile].forEach((c, k) => {
    setZone(c, 'done');
    tl.add(fly(c, doneSlot(done.length - 1), {dur: .5, arc: 60, flip: false, thump: k === 0, swish: k === 0}), k * .07);
  });
  return tl;
}

/* ---------- Movimientos de cartas que usa el juego ----------
   Cada jugador empieza con 3. Al final del turno roba 1 más los extras de sus edificios,
   con un máximo de 5 en mano. Las cartas se gastan al descarte, se fabrican (quedan junto
   al tablero de facción) o se usan como emboscada en un combate. */
const HAND_MAX = 5;
function craftSlot(i) { return {x: 62 + (i % 4) * 50, y: 438 - Math.floor(i / 4) * 10, z: 2 + i * .6, rx: 0, rz: rand(-3, 3), s: .6}; }
function tableLabel(x, y, text, cls = 'info') { float(null, text, cls, {x, y}); }
const startGame = () => serial(() => gatherAll().then(() => {
  const tl = gsap.timeline();
  for (let k = 0; k < 3; k++) {
    const a = deck[deck.length - 1]; setZone(a, 'opp');
    const b = deck[deck.length - 1]; setZone(b, 'hand');
  }
  [...opp, ...hand].forEach((c, k) => {
    const mine = c.zone === 'hand', arr = mine ? hand : opp, i = arr.indexOf(c);
    tl.add(fly(c, mine ? handSlot(i, arr.length) : oppSlot(i, arr.length), {dur: .5, arc: 90, flip: mine, thump: false}), k * .12);
  });
  return tl;
}));
function myBuildings() { return pieces.filter(p => p.fi === GUILD && p.kind === 'bld').length; }
// Robar al final del turno: 1 + extras, y descartar lo que pase de 5
function drawEnd() {
  const extra = Math.min(2, Math.floor(myBuildings() / 2)), n = 1 + extra;
  if (deck.length < n) return Promise.resolve(tableLabel(120, 250, 'El mazo está vacío'));
  tableLabel(120, 250, extra ? `Robás 1 + ${extra} por tus edificios` : 'Robás 1');
  const tl = gsap.timeline();
  for (let k = 0; k < n; k++) {
    const c = deck[deck.length - 1];
    setZone(c, 'hand');
    tl.add(fly(c, handSlot(hand.length - 1, hand.length), {dur: .55, arc: 110, flip: true, thump: false}), .25 + k * .22);
  }
  return tl.then(() => { layoutHand(.35); return wait(.35); }).then(() => over5());
}
function over5() {
  const extra = hand.length - HAND_MAX;
  if (extra <= 0) return Promise.resolve();
  tableLabel(500, 470, `Máximo ${HAND_MAX} en mano: descartás ${extra}`, 'no');
  const out = hand.slice(-extra), tl = gsap.timeline();
  out.forEach((c, k) => {
    tl.call(() => c.el.classList.add('warn'), [], .5 + k * .15)
      .to(c.el, {z: '+=40', y: '-=26', duration: .25, ease: 'power2.out'}, .5 + k * .15);
  });
  tl.call(() => {
    out.forEach((c, k) => { c.el.classList.remove('warn'); setZone(c, 'done'); fly(c, doneSlot(done.length - 1), {dur: .55, arc: 80, flip: false, thump: k === 0}).delay(k * .1); });
    layoutHand(.4);
  }, [], '+=0.45');
  return tl.then(() => wait(.7));
}
function pickHand(c) { if (!hand.length) { tableLabel(500, 470, 'No tenés cartas en mano', 'no'); return null; } return c || hand[Math.floor(Math.random() * hand.length)]; }
// Gastar: la carta se muestra un momento y se va al descarte
function spend(c) {
  c = pickHand(c); if (!c) return Promise.resolve();
  setZone(c, 'done'); hideHint();
  const tl = gsap.timeline();
  tl.to(c.el, {y: 430, z: 120, rotationX: -cam.tilt * .6, scale: 1.15, duration: .35, ease: 'power2.out'})
    .to(c.inner, {rotationZ: 0, duration: .35}, 0)
    .call(() => tableLabel(500, 380, 'Carta gastada'), [], .3)
    .add(fly(c, doneSlot(done.length - 1), {dur: .6, arc: 60, flip: false}), '+=0.35');
  layoutHand(.4);
  return tl;
}
// Fabricar: la carta queda boca arriba al lado del tablero de facción, con su objeto
function craft(c) {
  c = pickHand(c); if (!c) return Promise.resolve();
  setZone(c, 'crafted'); hideHint();
  const it = ITEMS[crafted.length % ITEMS.length][0];
  const t = craftSlot(crafted.length - 1);
  const tl = fly(c, t, {dur: .75, arc: 130, flip: true});
  tl.call(() => { tableLabel(t.x, t.y - 40, `Fabricaste: ${it}`, 'coin'); c.el.classList.add('made'); }, [], '>-0.05');
  layoutHand(.4);
  return tl;
}
// Emboscada: en una isla con piezas de dos facciones, la carta aparece sobre la isla y saca un guerrero rival
function battleIsle() {
  for (let i = 0; i < ISL.length; i++) {
    const here = occupants(i);
    if (here.some(p => p.fi === GUILD && p.kind === 'war') && here.some(p => p.fi !== GUILD && p.kind === 'war')) return i;
  }
  const foe = pieces.find(p => p.fi !== GUILD && p.kind === 'war' && p.isle < 100);
  if (!foe) return -1;
  makePiece(GUILD, foe.isle, 'war'); placePieces();
  return foe.isle;
}
function ambush(c) {
  if (!boardOn()) { $('#boardOn').checked = true; setBoard(true); }
  c = pickHand(c); if (!c) return Promise.resolve();
  const i = battleIsle(); if (i < 0) return Promise.resolve(tableLabel(500, 300, 'No hay rivales en el tablero', 'no'));
  const I = ISL[i], x = BX + I.x, y = BY + I.y;
  setZone(c, 'done'); hideHint();
  const ring = document.createElement('div');
  ring.className = 'battle';
  piecesEl.append(ring);
  gsap.set(ring, {x, y, z: 1, scale: .4, opacity: 0});
  const tl = gsap.timeline();
  tl.to(ring, {scale: 1, opacity: 1, duration: .35, ease: 'back.out(2)'})
    .call(() => tableLabel(x, y - 30, 'Combate en ' + I.n), [], 0)
    .add(fly(c, {x, y: y - 10, z: 150, rx: -cam.tilt * .9, rz: 0, s: 1.25}, {dur: .7, arc: 60, flip: true, thump: false}), .3)
    .call(() => { c.el.classList.add('ambush'); tableLabel(x, y - 60, '¡Emboscada!', 'no'); snd('thump', .7); }, [], 1.05)
    .call(() => { const foe = occupants(i).find(p => p.fi !== GUILD && p.kind === 'war'); if (foe) removePiece(foe); }, [], 1.5)
    .call(() => c.el.classList.remove('ambush'), [], 2.1)
    .add(fly(c, doneSlot(done.length - 1), {dur: .6, arc: 80, flip: false}), 2.1)
    .to(ring, {opacity: 0, scale: 1.3, duration: .4, onComplete: () => ring.remove()}, 2.1);
  layoutHand(.4);
  return tl;
}
// Un turno de punta a punta: fabricar, mover, emboscar, gastar y robar
const fullTurn = () => serial(async () => {
  if (hand.length < 3) await startGame().then(() => wait(.4));
  await craft(); await wait(.4);
  if (boardOn()) { await movePiece(); await wait(.3); }
  await ambush(); await wait(.4);
  await spend(); await wait(.3);
  await drawEnd();
});

const shuffleAnim = () => serial(shuffleNow);
function shuffleNow() {
  return gatherAll().then(() => {
    const tl = gsap.timeline();
    for (let r = 0; r < 2; r++) {
      const t0 = r * .8;
      deck.forEach((c, i) => {
        const side = i % 2 ? 1 : -1;
        tl.to(c.el, {x: 120 + side * 60, z: 6 + i * .5, duration: .22, ease: 'power2.out'}, t0 + i * .004);
        tl.to(c.inner, {rotationZ: side * 10, duration: .22, ease: 'power2.out'}, t0 + i * .004);
      });
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      deck.forEach((c, i) => {
        const t = deckSlot(i);
        tl.to(c.el, {x: t.x, y: t.y, z: t.z, duration: .3, ease: 'power3.inOut'}, t0 + .32 + i * .007);
        tl.to(c.inner, {rotationZ: 0, duration: .3, ease: 'power3.inOut'}, t0 + .32 + i * .007);
      });
      for (let j = 0; j < 12; j++) tl.call(snd, ['flick', .7], t0 + .32 + j * .024);
    }
    return tl;
  });
}

/* ---------- Demo automática ---------- */
let demoOn = false, demoId = 0;
async function demoLoop(id) {
  const alive = () => demoOn && id === demoId;
  while (alive()) {
    await deal(); await wait(.5);
    while (alive() && hand.length && opp.length) {
      await playCard(); await wait(.35);
      if (!alive()) break;
      await oppPlay(); await wait(.5);
      if (boardOn()) { await movePiece(); await wait(.3); }
      if (!alive()) break;
      await collect(); await wait(.4);
    }
    if (!alive()) break;
    await shuffleAnim(); await wait(.4);
  }
}

/* ---------- Sonidos sintetizados (sin archivos) ---------- */
let ac = null;
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}
function noise(len) {
  const b = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * len)), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource(); s.buffer = b; return s;
}
function snd(kind, vol = 1) {
  if (!ac || ac.state !== 'running' || !$('#sound').checked) return;
  const t = ac.currentTime, g = ac.createGain(), f = ac.createBiquadFilter();
  g.connect(ac.destination);
  if (kind === 'thump') {
    const n = noise(.12); f.type = 'lowpass'; f.frequency.value = 900;
    n.connect(f).connect(g);
    g.gain.setValueAtTime(.45 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); n.start(t);
    const o = ac.createOscillator(), g2 = ac.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + .1);
    g2.gain.setValueAtTime(.3 * vol, t); g2.gain.exponentialRampToValueAtTime(.001, t + .12);
    o.connect(g2).connect(ac.destination); o.start(t); o.stop(t + .13);
  } else if (kind === 'swish') {
    const n = noise(.2); f.type = 'bandpass'; f.Q.value = .8;
    f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(3500, t + .18);
    n.connect(f).connect(g);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16 * vol, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .2); n.start(t);
  } else {
    const n = noise(.035); f.type = 'highpass'; f.frequency.value = 2200;
    n.connect(f).connect(g);
    g.gain.setValueAtTime(.2 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .035); n.start(t);
  }
}

/* ---------- Sombras que siguen a cada carta ---------- */
gsap.ticker.add(() => {
  for (const c of cards) {
    const x = gsap.getProperty(c.el, 'x'), y = gsap.getProperty(c.el, 'y'), z = gsap.getProperty(c.el, 'z');
    const rx = gsap.getProperty(c.el, 'rotationX'), rz = gsap.getProperty(c.inner, 'rotationZ');
    const h = Math.max(0, z), k = Math.max(.15, Math.cos(rx * Math.PI / 180)), sc = 1 + h / 500;
    c.sh.style.transform = `translate(${x + h * .18}px,${y + h * .28}px) rotate(${rz}deg) scale(${sc},${sc * k})`;
    const stacked = (c.zone === 'deck' || c.zone === 'done') && !c.flying;
    c.sh.style.opacity = stacked ? .06 : Math.max(0, .55 - h / 700) * (.3 + .7 * k);
  }
});

/* ---------- Pista ---------- */
let hinted = false;
function hideHint() { if (!hinted) { hinted = true; $('#hint').style.opacity = 0; } }

/* ---------- Controles ---------- */
const CAM_TILT = {cenital: 0, tres: 38, primera: 64};
$('#cams').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goCam(CAM_TILT[b.dataset.cam]); });
$('#tilt').addEventListener('input', e => {
  gsap.killTweensOf(cam); cam.tilt = +e.target.value; applyCam();
  document.querySelectorAll('#cams button').forEach(b => b.classList.toggle('on', CAM_TILT[b.dataset.cam] === cam.tilt));
});
$('#tilt').addEventListener('change', () => { layoutHand(.25); layoutOpp(.25); });

$('#ambs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  body.dataset.amb = b.dataset.amb;
  document.querySelectorAll('.amb').forEach(x => x.classList.toggle('on', x === b));
});
$('#baraja').addEventListener('change', e => { stopDemo(); body.dataset.baraja = e.target.value; build(); deal(); });
$('#forma').addEventListener('change', e => { body.dataset.forma = e.target.value; });
$('#estilo').addEventListener('change', e => { style = e.target.value; });
$('#speed').addEventListener('input', e => {
  gsap.globalTimeline.timeScale(+e.target.value);
  $('#speedOut').textContent = (+e.target.value).toFixed(1).replace('.0', '') + '×';
});

const stopDemo = () => { demoOn = false; demoId++; $('#bDemo').setAttribute('aria-pressed', 'false'); };
const act = fn => () => { audio(); fn(); };
$('#bDeal').addEventListener('click', act(() => { stopDemo(); deal(); }));
$('#bPlay').addEventListener('click', act(() => playCard()));
$('#bOpp').addEventListener('click', act(() => oppPlay()));
$('#bCollect').addEventListener('click', act(() => collect()));
$('#bShuffle').addEventListener('click', act(() => { stopDemo(); shuffleAnim(); }));
$('#bStart').addEventListener('click', act(() => { stopDemo(); startGame(); }));
$('#bDraw').addEventListener('click', act(() => drawEnd()));
$('#bSpend').addEventListener('click', act(() => spend()));
$('#bCraft').addEventListener('click', act(() => craft()));
$('#bAmbush').addEventListener('click', act(() => ambush()));
$('#bTurn').addEventListener('click', act(() => { stopDemo(); fullTurn(); }));
$('#bDemo').addEventListener('click', act(() => {
  if (demoOn) { stopDemo(); return; }
  demoOn = true; $('#bDemo').setAttribute('aria-pressed', 'true');
  demoLoop(++demoId);
}));

/* Facciones (nombres de relleno), usadas por el tablero y las pantallas */
const FACS = [
  {n: 'Gremio del Río',    c: '#c0561e', sh: 'circle',  l: 'Fácil'},
  {n: 'Clan de la Cumbre', c: '#25508f', sh: 'tri',     l: 'Media'},
  {n: 'Orden del Faro',    c: '#7a2a64', sh: 'diamond', l: 'Difícil'},
  {n: 'Errante',           c: '#55604f', sh: 'pawn',    l: 'Media'}
];
const SHAPE = {
  circle: '<circle cx="20" cy="20" r="14"/>', tri: '<path d="M20 5L36 34H4z"/>',
  diamond: '<path d="M20 3L37 20 20 37 3 20z"/>', pawn: '<circle cx="20" cy="10" r="7"/><path d="M14 18h12l5 19H9z"/>'
};

/* =========================================================
   Tablero: archipiélago de islas unidas por puentes y rutas de barco
   Diseño propio. Coordenadas del tablero: 540 × 340, ubicado en la mesa en (230, 140).
   ========================================================= */
const BX = 230, BY = 140;
const ISL = [
  {n: 'Faro', x: 70, y: 58, r: 32, s: 1},        {n: 'Coral', x: 192, y: 48, r: 29, s: 2},
  {n: 'Gaviota', x: 322, y: 66, r: 35, s: 2},    {n: 'Niebla', x: 462, y: 54, r: 30, s: 1},
  {n: 'Roca Alta', x: 108, y: 160, r: 37, s: 3}, {n: 'Mercado', x: 266, y: 166, r: 40, s: 2},
  {n: 'Palmar', x: 424, y: 162, r: 34, s: 2},    {n: 'Arrecife', x: 56, y: 258, r: 28, s: 1},
  {n: 'Tortuga', x: 186, y: 262, r: 33, s: 2},   {n: 'Puerto Viejo', x: 342, y: 262, r: 35, s: 3},
  {n: 'Ballena', x: 476, y: 258, r: 29, s: 1}
];
// Puentes: los usa cualquiera. 'b' = ruta de barco (línea del Gremio del Río).
const LINKS = [[0,1],[1,2],[2,3],[0,4,'b'],[1,5],[2,5],[3,6,'b'],[4,5],[5,6],[4,7,'b'],[4,8],[5,9],[6,9],[6,10,'b'],[7,8,'b'],[8,9,'b'],[9,10]];
const GUILD = 0;                       // Gremio del Río: usa las rutas de barco como camino
const DOCKS = new Set(LINKS.filter(l => l[2] === 'b').flat().filter(v => typeof v === 'number'));
const LANE = {};
// Bajíos: zonas de agua encerradas entre puentes y rutas, marcadas con letras. Solo el Errante entra.
const REG = [[0, 1, 5, 4], [1, 2, 5], [2, 3, 6, 5], [4, 7, 8], [4, 5, 9, 8], [5, 6, 9], [6, 9, 10]].map((c, j) => ({
  l: 'ABCDEFG'[j], c,
  x: c.reduce((a, i) => a + ISL[i].x, 0) / c.length, y: c.reduce((a, i) => a + ISL[i].y, 0) / c.length
}));
const WANDER = 3; // el Errante                       // geometría de cada ruta de barco, para que la ficha navegue por la curva
const NB = ISL.map((_, i) => LINKS.filter(l => l[0] === i || l[1] === i).map(l => l[0] === i ? l[1] : l[0]));

function seeded(n) { return () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function blob(cx, cy, r, rnd, k = 1) {
  const pts = [];
  for (let a = 0; a < 12; a++) { const ang = a / 12 * Math.PI * 2, rr = r * k * (.82 + rnd() * .3); pts.push([cx + Math.cos(ang) * rr * 1.15, cy + Math.sin(ang) * rr * .9]); }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${mid(pts[11], pts[0]).map(v => v.toFixed(1))}`;
  pts.forEach((p, i) => { const m = mid(p, pts[(i + 1) % 12]); d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; });
  return d + 'Z';
}
function boardSVG() {
  const rnd = seeded(7);
  let shadows = '', water = '', links = '', isl = '', track = '';
  LINKS.forEach(([a, b, t]) => {
    const A = ISL[a], B = ISL[b], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const x1 = A.x + ux * A.r * .8, y1 = A.y + uy * A.r * .7, x2 = B.x - ux * B.r * .8, y2 = B.y - uy * B.r * .7;
    if (t === 'b') {
      const bend = (a + b) % 2 ? 22 : -22, mx = (x1 + x2) / 2 - uy * bend, my = (y1 + y2) / 2 + ux * bend;
      LANE[a + '-' + b] = {a, b, mx, my};
      const bx = mx * .5 + (x1 + x2) / 4, by = my * .5 + (y1 + y2) / 4;
      const dock = (x, y) => `<g class="dock" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(uy, ux) * 180 / Math.PI).toFixed(0)})"><rect class="dsh" x="-5" y="-1" width="12" height="6" rx="1"/><rect x="-6" y="-3" width="12" height="6" rx="1"/><path class="seam" d="M-3-3v6M0-3v6M3-3v6"/><circle cx="-5" cy="-4" r="1.4"/><circle cx="5" cy="-4" r="1.4"/><circle cx="-5" cy="4" r="1.4"/><circle cx="5" cy="4" r="1.4"/></g>`;
      links += `<path class="lane" d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}"/><path class="route" d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}"/>` +
        dock(x1, y1) + dock(x2, y2) +
        `<g class="boat" transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})"><ellipse class="wake" cx="-9" cy="3" rx="8" ry="2"/><ellipse class="bsh" cx="1" cy="5" rx="8" ry="2.2"/><path d="M-7 0h14l-3 4h-8z"/><path class="sail" d="M0-1V-11L6-2z"/><path class="flag" d="M0-11h4l-1 1.5 1 1.5h-4z" style="fill:${FACS[GUILD].c}"/></g>`;
    } else {
      // puente de tablas con dos sogas y sombra en el agua
      const px = -uy * 4.2, py = ux * 4.2;
      links += `<line class="bsh-line" x1="${x1 + 2}" y1="${y1 + 3.5}" x2="${x2 + 2}" y2="${y2 + 3.5}"/>` +
        `<line class="bridge-edge" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="bridge" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>` +
        `<line class="rope" x1="${x1 + px}" y1="${y1 + py}" x2="${x2 + px}" y2="${y2 + py}"/><line class="rope" x1="${x1 - px}" y1="${y1 - py}" x2="${x2 - px}" y2="${y2 - py}"/>` +
        `<circle class="post" cx="${x1 + px}" cy="${y1 + py}" r="1.6"/><circle class="post" cx="${x1 - px}" cy="${y1 - py}" r="1.6"/><circle class="post" cx="${x2 + px}" cy="${y2 + py}" r="1.6"/><circle class="post" cx="${x2 - px}" cy="${y2 - py}" r="1.6"/>`;
    }
  });
  ISL.forEach((I, i) => {
    const shape = blob(I.x, I.y, I.r, seeded(i + 11)), inner = blob(I.x - 2, I.y - 3, I.r, seeded(i + 11), .78), core = blob(I.x - 3, I.y - 4, I.r, seeded(i + 41), .45);
    water += `<path class="shallow" d="${blob(I.x, I.y, I.r, seeded(i + 11), 1.38)}"/><path class="reef" d="${blob(I.x, I.y, I.r, seeded(i + 11), 1.17)}"/><path class="surf" d="${blob(I.x, I.y, I.r, seeded(i + 11), 1.09)}"/>`;
    shadows += `<path d="${shape}" transform="translate(4 6)"/>`;
    let deco = '';
    for (let t = 0; t < 5; t++) {
      const a = rnd() * Math.PI * 2, d = I.r * (.5 + rnd() * .28), x = I.x + Math.cos(a) * d * 1.1, y = I.y + Math.sin(a) * d * .8, r = 3.5 + rnd() * 2.8;
      deco += `<circle class="tsh" cx="${(x + 1.4).toFixed(1)}" cy="${(y + 1.9).toFixed(1)}" r="${r.toFixed(1)}"/><circle class="tree" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/><circle class="thi" cx="${(x - r * .32).toFixed(1)}" cy="${(y - r * .34).toFixed(1)}" r="${(r * .32).toFixed(1)}"/>`;
    }
    for (let t = 0; t < 3; t++) { const a = rnd() * Math.PI * 2, d = I.r * (.75 + rnd() * .15); deco += `<ellipse class="rock" cx="${(I.x + Math.cos(a) * d * 1.12).toFixed(1)}" cy="${(I.y + Math.sin(a) * d * .88).toFixed(1)}" rx="${(1.6 + rnd() * 1.6).toFixed(1)}" ry="${(1.2 + rnd()).toFixed(1)}"/>`; }
    let slots = '';
    for (let k = 0; k < I.s; k++) {
      const sx = I.x - (I.s * 13 - 3) / 2 + k * 13;
      slots += `<rect class="slot-b" data-k="${k}" x="${sx}" y="${I.y - 16}" width="10" height="10" rx="2"/>`;
    }
    const su = SUITS[i % 3], ty = I.y + I.r * .66, tw = I.n.length * 5.1 + 12;
    isl += `<g class="isle" data-i="${i}"><path class="beach" d="${shape}"/><path class="wet" d="${shape}"/><path class="grass" d="${inner}"/><path class="hill" d="${core}"/><path class="coast" d="${shape}"/>${deco}${slots}<g class="nm"><rect x="${(I.x - tw / 2).toFixed(1)}" y="${(ty - 8.6).toFixed(1)}" width="${tw.toFixed(1)}" height="12" rx="2.5"/><text x="${I.x}" y="${ty.toFixed(1)}">${I.n}</text></g>` +
      `<g class="suit"><circle cx="${I.x - I.r * .95}" cy="${I.y - I.r * .55}" r="7.5" style="fill:${su[1]}"/><text x="${I.x - I.r * .95}" y="${I.y - I.r * .55 + 3.2}">${su[0][0].toUpperCase()}</text></g></g>`;
  });
  // pista de puntos de 0 a 30: abajo de izquierda a derecha y sube por el borde derecho
  const cell = k => k < 20 ? [12 + k * 24.6, 313] : [513, 286 - (k - 20) * 27.2];
  for (let k = 0; k <= 30; k++) { const [x, y] = cell(k); track += `<g class="tcell${k % 5 === 0 ? ' five' : ''}"><rect x="${x}" y="${y}" width="21" height="21" rx="3"/><text x="${x + 10.5}" y="${y + 14.5}">${k}</text></g>`; }
  [[0, 3], [1, 7], [2, 7]].forEach(([f, k], j) => { const [x, y] = cell(k); track += `<circle class="score" cx="${x + 6 + j % 2 * 9}" cy="${y + 6 + (j > 1) * 9}" r="5" style="fill:${FACS[f].c}"/>`; });
  return `<svg viewBox="0 0 540 340" aria-label="Tablero de islas">
    <defs>
      <radialGradient id="gSea" cx="45%" cy="40%" r="75%"><stop offset="0" class="s-sea2"/><stop offset="1" class="s-sea"/></radialGradient>
      <radialGradient id="gGrass" cx="35%" cy="30%" r="80%"><stop offset="0" class="s-grass-hi"/><stop offset=".55" class="s-grass"/><stop offset="1" class="s-grass-lo"/></radialGradient>
      <radialGradient id="gHill" cx="35%" cy="30%" r="70%"><stop offset="0" class="s-hill-hi"/><stop offset="1" class="s-hill"/></radialGradient>
      <radialGradient id="gTree" cx="35%" cy="30%" r="70%"><stop offset="0" class="s-tree-hi"/><stop offset="1" class="s-tree"/></radialGradient>
      <radialGradient id="gVig" cx="50%" cy="45%" r="70%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
      <linearGradient id="gLight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
      <filter id="fBlur6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="fBlur3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
      <filter id="fBlur1"><feGaussianBlur stdDeviation="1"/></filter>
      <filter id="fCaustic" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="turbulence" baseFrequency=".018 .045" numOctaves="3" seed="4"/>
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.6 1.25"/>
      </filter>
      <filter id="fGrain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9" result="n"/>
        <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.9 .55"/>
        <feComposite in2="SourceGraphic" operator="in"/>
      </filter>
      <pattern id="waves" width="46" height="26" patternUnits="userSpaceOnUse"><path d="M3 9q5-4 10 0t10 0" class="wave"/><path d="M26 22q5-4 10 0t10 0" class="wave"/></pattern>
      <pattern id="waves2" width="62" height="38" patternUnits="userSpaceOnUse" patternTransform="translate(17 11)"><path d="M4 14q4-3 8 0" class="wave w2"/><path d="M36 32q4-3 8 0" class="wave w2"/></pattern>
    </defs>
    <rect class="sea" width="540" height="340" rx="14"/>
    <rect width="540" height="340" rx="14" fill="url(#waves)"/>
    <rect width="540" height="340" rx="14" fill="url(#waves2)"/>
    <g class="shallows">${water}</g>
    <g class="ishadow">${shadows}</g>
    ${REG.map((R, j) => `<path class="shoal" d="${blob(R.x, R.y, 15, seeded(j + 70))}"/>`).join('')}
    ${links}
    ${REG.map((R, j) => `<g class="reg" data-r="${j}"><circle class="reg-hit" cx="${R.x}" cy="${R.y}" r="17"/><path class="hex" d="M${R.x} ${R.y - 10}l8.7 5v10l-8.7 5-8.7-5v-10z"/><text x="${R.x}" y="${R.y + 3.6}">${R.l}</text></g>`).join('')}
    ${isl}
    <rect class="rim" x="1.5" y="1.5" width="537" height="337" rx="13" pointer-events="none"/>
    ${track}
    <g class="key" transform="translate(362 2)"><rect width="172" height="18" rx="5"/>
      <line class="bridge" x1="8" y1="9" x2="26" y2="9"/><text x="31" y="12.5">puente</text>
      <path class="lane" d="M78 9h22"/><path class="route" d="M78 9h22"/><text x="105" y="12.5">ruta de barco</text></g>
    <text class="bname" x="505" y="302" text-anchor="end">Mar de las Siete Nieblas</text></svg>`;
}

/* ---------- Piezas y dados ---------- */
const board = document.createElement('div');
board.className = 'board';
board.innerHTML = boardSVG();
table.insertBefore(board, shadowsEl);
const pieces = [];
let dragged = false;
// Lugares dentro de cada isla: dos filas de cinco debajo de los edificios; si se llenan, se apilan
const OFF = [0, 1].flatMap(r => [-22, -11, 0, 11, 22].map(x => [x + r * 5.5, 3 + r * 12]));
const ROFF = [[0, 14], [-11, 9], [11, 9], [-7, 19], [7, 19]];
function islandPos(i, k) {
  if (i >= 100) { const R = REG[i - 100], o = ROFF[k % ROFF.length]; return {x: BX + R.x + o[0], y: BY + R.y + o[1] - 6, z: 2 + Math.floor(k / ROFF.length) * 7}; }
  const I = ISL[i], o = OFF[k % OFF.length];
  return {x: BX + I.x + o[0] * Math.min(1, I.r / 34), y: BY + I.y + o[1], z: 2 + Math.floor(k / OFF.length) * 7};
}
const slotPos = (i, k) => { const I = ISL[i]; return {x: BX + I.x - (I.s * 13 - 3) / 2 + k * 13 + 5, y: BY + I.y - 11, z: 2}; };
// kind: 'war' guerrero (disco), 'pawn' peón, 'bld' edificio (va en un lugar para construir), 'tok' ficha plana
const KINDS = {war: 'Guerrero', pawn: 'Peón', bld: 'Edificio', tok: 'Ficha'};
// Siluetas propias que miran a la cámara: soldado con lanza, viajero con capucha y bastón, casita con techo
const FIG = {
  war:  {vb: '0 0 20 30', d: 'M10 1.5a4.2 4.2 0 1 1 0 8.4a4.2 4.2 0 1 1 0-8.4zM5.2 11.5h9.6l1.6 9.5h-2.6l.6 8H5.6l.6-8H3.6z', x: '<path class="spear" d="M17.5 2v26M17.5 1l1.6 3.2h-3.2z"/>'},
  pawn: {vb: '0 0 22 34', d: 'M11 1c3.6 0 6 2.8 6 6.4c0 1.6-.5 3-1.3 4.1l3.3 21H3l3.3-21C5.5 10.4 5 9 5 7.4C5 3.8 7.4 1 11 1z', x: '<path class="staff" d="M20 6v27"/><circle class="face" cx="11" cy="8" r="2.4"/>'},
  bld:  {vb: '0 0 22 22', d: 'M11 1.5l9.5 8.2H18V21H4V9.7H1.5z', x: '<path class="roofline" d="M1.5 9.7L11 1.5l9.5 8.2"/><rect class="win" x="8" y="13" width="6" height="8" rx="1"/>'}
};
function makePiece(fi, isle, kind = 'war', slot) {
  const el = document.createElement('div');
  el.className = 'pc ' + kind;
  el.style.setProperty('--k', FACS[fi].c);
  const layers = {tok: 3, bld: 2, war: 2, pawn: 2}[kind];
  el.innerHTML = '<b class="sh"></b>' + '<i></i>'.repeat(layers) + '<i class="top"></i>' +
    (FIG[kind] ? `<svg class="fig" viewBox="${FIG[kind].vb}"><path class="body" d="${FIG[kind].d}"/><path class="shade" d="${FIG[kind].d}"/>${FIG[kind].x || ''}</svg>` : '') +
    (kind === 'tok' ? `<svg class="emb" viewBox="0 0 40 40">${SHAPE[FACS[fi].sh]}</svg>` : '') +
    (kind === 'bld' ? `<svg class="emb door" viewBox="0 0 40 40">${SHAPE[FACS[fi].sh]}</svg>` : '');
  piecesEl.append(el);
  const p = {el, isle, fi, kind, slot};
  pieces.push(p);
  el.addEventListener('click', e => { e.stopPropagation(); if (dragged) return; audio(); pieceTap(p); });
  return p;
}
function occupants(i, except) { return pieces.filter(p => p.isle === i && p !== except && p.kind !== 'bld'); }
function placePieces() {
  [...ISL.keys(), ...REG.map((_, j) => 100 + j)].forEach(i => occupants(i).forEach((p, k) => gsap.set(p.el, islandPos(i, k))));
  pieces.filter(p => p.kind === 'bld').forEach(p => gsap.set(p.el, slotPos(p.isle, p.slot)));
}
const freeSlot = i => { for (let k = 0; k < ISL[i].s; k++) if (!pieces.some(p => p.kind === 'bld' && p.isle === i && p.slot === k)) return k; return -1; };
function startPieces() {
  [[0, 0], [0, 4], [0, 4], [0, 7], [1, 3], [1, 6], [1, 6], [1, 10], [2, 2], [2, 9]].forEach(([f, i]) => makePiece(f, i, 'war'));
  makePiece(3, 5, 'pawn'); makePiece(2, 8, 'pawn');
  [[0, 0], [0, 7], [1, 6], [1, 3], [2, 9], [2, 9]].forEach(([f, i]) => makePiece(f, i, 'bld', freeSlot(i)));
  makePiece(0, 4, 'tok'); makePiece(2, 2, 'tok');
  placePieces();
}
startPieces();

let selected = null;
function selectPiece(p) {
  if (selected) selected.el.classList.remove('sel');
  selected = selected === p ? null : p;
  if (selected) { selected.el.classList.add('sel'); gsap.fromTo(p.el, {z: 2}, {z: 14, duration: .18, yoyo: true, repeat: 1, ease: 'power2.out'}); }
  hideHint();
}
// Quién puede usar cada conexión: puentes todos; barcos el Gremio, o cualquiera si alquila.
let rent = false;
const lane = (a, b) => LANE[a + '-' + b] || LANE[b + '-' + a];
const canUse = (p, a, b) => !lane(a, b) || p.fi === GUILD || rent;
const nbFor = p => NB[p.isle].filter(n => canUse(p, p.isle, n));
function route(a, b, p) {
  const prev = {[a]: -1}, q = [a];
  while (q.length) { const c = q.shift(); if (c === b) break; for (const n of NB[c]) if (!(n in prev) && canUse(p, c, n)) { prev[n] = c; q.push(n); } }
  if (!(b in prev)) return [];
  const path = []; for (let c = b; c !== -1 && c !== undefined; c = prev[c]) path.unshift(c);
  return path.slice(1);
}
// Un salto directo entre una isla y un bajío vecino
function hopTo(p, to) {
  const a = p.isle, R = to >= 100 ? REG[to - 100] : REG[a - 100], other = to >= 100 ? a : to;
  if (a >= 100 && to >= 100 || !R.c.includes(other)) { float(p, 'Solo a un bajío que toque esa isla', 'no'); return Promise.resolve(); }
  if (p.fi !== WANDER && to >= 100) { blocked(p, 'Solo el Errante entra a los bajíos'); return Promise.resolve(); }
  const t = islandPos(to, occupants(to, p).length), s = STY[style];
  p.isle = to;
  gsap.killTweensOf(p.el);
  const tl = gsap.timeline();
  tl.to(p.el, {x: t.x, y: t.y, duration: .5, ease: s.move}, 0)
    .to(p.el, {z: 50, duration: .22, ease: s.lift}, 0)
    .to(p.el, {z: t.z, duration: .28, ease: s.land}, .22)
    .call(snd, ['thump', .45], [], .48)
    .call(() => occupants(a).forEach((q, k) => gsap.to(q.el, {...islandPos(a, k), duration: .25})));
  return tl;
}
function movePiece(p, to) {
  if (!p) { const mob = pieces.filter(q => q.kind !== 'bld'); p = mob[Math.floor(Math.random() * mob.length)]; }
  if (!p || p.kind === 'bld') return Promise.resolve();
  if (to !== undefined && (to >= 100 || p.isle >= 100)) return hopTo(p, to);
  if (to === undefined && p.isle >= 100) to = REG[p.isle - 100].c[0];
  if (to !== undefined && (to >= 100 || p.isle >= 100)) return hopTo(p, to);
  if (to === undefined) { const nb = nbFor(p); to = nb[Math.floor(Math.random() * nb.length)]; }
  const steps = route(p.isle, to, p), s = STY[style];
  if (!steps.length) { if (to !== p.isle) blocked(p); return Promise.resolve(); }
  gsap.killTweensOf(p.el);
  const tl = gsap.timeline();
  let at = 0, cur = p.isle;
  steps.forEach(isle => {
    const t = islandPos(isle, occupants(isle, p).length), L = lane(cur, isle);
    if (L) {
      // navega por la ruta: sigue la curva del dibujo, casi a ras del agua
      const f = islandPos(cur, 0), d = .9, o = {t: 0}, cx = BX + L.mx, cy = BY + L.my;
      if (p.fi !== GUILD) tl.call(pay, [p], at);
      tl.to(o, {t: 1, duration: d, ease: 'sine.inOut', onUpdate() {
          const u = o.t, v = 1 - u;
          gsap.set(p.el, {x: v * v * f.x + 2 * v * u * cx + u * u * t.x, y: v * v * f.y + 2 * v * u * cy + u * u * t.y, z: 3 + Math.sin(u * Math.PI * 6) * 1.5});
        }}, at)
        .call(snd, ['swish', .35], at)
        .call(snd, ['thump', .3], at + d * .95);
      at += d;
    } else {
      const d = .42;
      tl.to(p.el, {x: t.x, y: t.y, duration: d, ease: s.move}, at)
        .to(p.el, {z: 46, duration: d * .45, ease: s.lift}, at)
        .to(p.el, {z: 2, duration: d * .55, ease: s.land}, at + d * .45)
        .call(snd, ['thump', .45], at + d * .9);
      at += d;
    }
    cur = isle;
  });
  tl.set(p.el, {x: islandPos(to, occupants(to, p).length).x, y: islandPos(to, occupants(to, p).length).y, z: 2});
  const from = p.isle;
  p.isle = to;
  tl.call(() => {
    occupants(from).forEach((q, k) => { const t = islandPos(from, k); gsap.to(q.el, {x: t.x, y: t.y, duration: .25}); });
  });
  return tl;
}
// Cartelito que sube y se desvanece sobre una pieza
function float(p, text, cls, at) {
  const el = document.createElement('div');
  el.className = 'float ' + cls;
  el.textContent = text;
  (isBV() ? piecesEl : cardsEl).append(el);
  const x = at ? at.x : gsap.getProperty(p.el, 'x'), y = at ? at.y : gsap.getProperty(p.el, 'y');
  gsap.timeline({onComplete: () => el.remove()})
    .set(el, {x, y, z: 30, rotationX: -cam.tilt * .9, opacity: 0})
    .to(el, {z: 70, opacity: 1, duration: .35, ease: 'power2.out'})
    .to(el, {z: 95, opacity: 0, duration: .5, delay: .7});
}
// Alquiler del barco: una moneda vuela de la pieza a una ficha del Gremio
function pay(p) {
  float(p, '1 moneda al Gremio', 'coin');
  const g = pieces.find(q => q.fi === GUILD && q.kind !== 'bld');
  if (!g) return;
  const c = document.createElement('div');
  c.className = 'coin-fly';
  piecesEl.append(c);
  gsap.timeline({onComplete: () => c.remove()})
    .set(c, {x: gsap.getProperty(p.el, 'x'), y: gsap.getProperty(p.el, 'y'), z: 10})
    .to(c, {x: gsap.getProperty(g.el, 'x'), y: gsap.getProperty(g.el, 'y'), duration: .7, ease: 'power1.inOut'})
    .to(c, {z: 60, duration: .35, ease: 'power2.out'}, 0)
    .to(c, {z: 8, duration: .35, ease: 'power2.in'}, .35)
    .call(snd, ['flick', .4]);
}
function blocked(p, msg = 'Sin puente: necesita barco') {
  float(p, msg, 'no');
  const x = gsap.getProperty(p.el, 'x');
  gsap.timeline().to(p.el, {x: x - 4, duration: .05}).to(p.el, {x: x + 4, duration: .06, repeat: 3, yoyo: true}).to(p.el, {x, duration: .05});
}
$('#rent').addEventListener('change', e => { audio(); rent = e.target.checked; });

/* ---------- Vista del tablero: agregar, mover y quitar fichas ---------- */
const edit = {fi: 0, kind: 'war', tool: 'add'};
const inBoardView = isBV;
function pieceTap(p) {
  if (inBoardView() && edit.tool === 'del') return removePiece(p);
  if (inBoardView() && edit.tool === 'add') return float(p, 'Elegí Mover para llevarla a otra isla', 'info');
  if (p.kind === 'bld') return float(p, 'Los edificios no se mueven', 'no');
  selectPiece(p);
}
function addPiece(i, slot) {
  let p, t;
  if (edit.kind === 'bld') {
    const k = slot !== undefined && !pieces.some(q => q.kind === 'bld' && q.isle === i && q.slot === slot) ? slot : freeSlot(i);
    if (k < 0) return float(null, 'Sin lugar para construir', 'no', slotPos(i, 0));
    p = makePiece(edit.fi, i, 'bld', k);
    t = slotPos(i, k);
  } else {
    p = makePiece(edit.fi, i, edit.kind);
    t = islandPos(i, occupants(i, p).length);
  }
  gsap.set(p.el, {x: t.x, y: t.y, z: 120, opacity: 0});
  gsap.timeline().to(p.el, {opacity: 1, duration: .15}).to(p.el, {z: t.z, duration: .45, ease: STY[style].land}, 0).call(snd, ['thump', .4], [], .4);
  countPieces();
}
function removePiece(p) {
  pieces.splice(pieces.indexOf(p), 1);
  if (selected === p) selected = null;
  snd('flick', .4);
  gsap.to(p.el, {z: 90, opacity: 0, scale: .6, duration: .35, ease: 'power2.in', onComplete: () => p.el.remove()});
  if (p.kind !== 'bld') occupants(p.isle).forEach((q, k) => gsap.to(q.el, {...islandPos(p.isle, k), duration: .25}));
  countPieces();
}
function countPieces() {
  const el = $('#pcount'); if (!el) return;
  el.innerHTML = FACS.map((f, fi) => { const n = pieces.filter(p => p.fi === fi).length; return `<span style="--k:${f.c}"><i></i>${n}</span>`; }).join('');
}
board.addEventListener('click', e => {
  if (dragged) return;
  const r = e.target.closest('.reg'), g = r || e.target.closest('.isle');
  if (!g) return;
  audio();
  const i = r ? 100 + +r.dataset.r : +g.dataset.i;
  if (inBoardView() && edit.tool === 'add') {
    if (r && edit.kind === 'bld') return float(null, 'En el agua no se construye', 'no', islandPos(i, 0));
    const sl = e.target.closest('.slot-b'); return addPiece(i, sl ? +sl.dataset.k : undefined);
  }
  if (!selected) return;
  const p = selected; selectPiece(p);
  movePiece(p, i);
});

const dice = [0, 1].map(i => {
  const el = document.createElement('div');
  el.className = 'die';
  const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  el.innerHTML = PIPS.map((pp, f) => `<div class="df f${f}">${Array.from({length: 9}, (_, c) => `<b${pp.includes(c) ? ' class="on"' : ''}></b>`).join('')}</div>`).join('');
  piecesEl.append(el);
  gsap.set(el, {x: 140 + i * 34, y: 548, z: 11, rotationZ: i * 20});
  return el;
});
function rollDice() {
  const tl = gsap.timeline(), q = n => 90 * Math.floor(Math.random() * 4) + 360 * n;
  dice.forEach((el, i) => {
    const tx = 120 + i * 40 + rand(-12, 12), ty = 540 + rand(-14, 14);
    tl.to(el, {x: tx, y: ty, duration: .75, ease: 'power2.out'}, i * .06)
      .to(el, {rotationX: q(2), rotationY: q(2), rotationZ: q(1), duration: .75, ease: 'power3.out'}, i * .06)
      .to(el, {z: 90, duration: .3, ease: 'power2.out'}, i * .06)
      .to(el, {z: 11, duration: .45, ease: STY[style].land}, i * .06 + .3)
      .call(snd, ['thump', .5], i * .06 + .72);
  });
  return tl;
}
function setBoard(on) {
  body.dataset.board = on ? 'on' : 'off';
  pile.forEach((c, i) => fly(c, pileSlot(i), {dur: .5, arc: 60, thump: false, swish: false}));
  done.forEach((c, i) => fly(c, doneSlot(i), {dur: .5, arc: 40, thump: false, swish: false}));
}
$('#boardOn').addEventListener('change', e => { audio(); setBoard(e.target.checked); });
$('#bMove').addEventListener('click', act(() => { if (!boardOn()) { $('#boardOn').checked = true; setBoard(true); } movePiece(); }));
$('#bDice').addEventListener('click', act(() => rollDice()));

/* =========================================================
   Pantallas de interfaz (armar partida, facción, mesa, mano)
   Nombres y textos de relleno.
   ========================================================= */
const UIS = [
  {id: 'plano', n: 'Plano, como hoy'}, {id: 'ios', n: 'iPhone / Mac'},
  {id: 'mesa', n: 'Juego de mesa'}, {id: 'vidrio', n: 'Vidrio oscuro'}
];
const COST = [1, 1, 2, 2, 2, 3, 3, 4, 4, 5], PTS = [0, 1, 1, 2, 2, 3, 3, 4, 5, 6];
const HEX = '<svg viewBox="0 0 40 40" class="hex"><path d="M20 3l15 8.5v17L20 37 5 28.5v-17z"/></svg>';
const POSTS = [['norte', '#b8382c'], ['este', '#c98a12'], ['oeste', '#e0731c']];
const ITEMS = [['Espada', 2], ['Farol', 1], ['Mapa', 2], ['Cuerda', 1], ['Brújula', 2], ['Moneda', 3]];
const miniCard = (si, r) => `<div class="mc">${DECKS.propia.face(String(r), SUITS[si])}</div>`;

$('#uis').innerHTML = UIS.map(u => `<button data-ui="${u.id}"${u.id === body.dataset.ui ? ' class="on"' : ''}>${u.n}</button>`).join('');

$('#screens').innerHTML = `<div class="sc-wrap">
  <article class="sheet setup">
    <h2 class="big">Armar la partida</h2>
    <h3>¿Dónde juegan?</h3>
    <div class="segc"><span class="pill"></span><button class="opt on">Misma pantalla</button><button class="opt">Online</button></div>
    <h3>¿Cuántos juegan?</h3>
    <div class="segc" id="nseg"><span class="pill"></span>${[2, 3, 4].map(n => `<button class="opt${n === 2 ? ' on' : ''}" data-n="${n}">${n} jugadores</button>`).join('')}</div>
    <h3>Facciones</h3>
    <p class="sub" id="facCount">Una por jugador: 0 de 2.</p>
    <div class="facs">${FACS.map(f => `<button class="fac" style="--k:${f.c}"><i class="tick">✓</i><svg viewBox="0 0 40 40">${SHAPE[f.sh]}</svg><b>${f.n}</b><small>Dificultad: ${f.l}</small></button>`).join('')}</div>
    <button class="cta" id="start" disabled>Empezar partida</button>
  </article>

  <article class="sheet fpanel" style="--k:${FACS[2].c}">
    <h2 class="ph">${FACS[2].n}</h2>
    <h3>Progreso</h3>
    <div class="track">${COST.map((c, i) => `<button class="slot${i === 0 ? ' on' : ''}"><span>${c}</span>${HEX}<b>+${PTS[i]}</b></button>`).join('')}</div>
    <p class="sub">Arriba, lo que cuesta cada ficha; abajo, los puntos que da. Tocá una casilla para avanzar.</p>
    <h3>Puestos</h3>
    <div class="posts">${POSTS.map(p => `<div style="--p:${p[1]}"><b>${p[0]}</b><span>disponible</span></div>`).join('')}</div>
    <div class="stats"><div><b>0</b><small>Líderes</small></div><div><b>10</b><small>En reserva</small></div><div><b>0</b><small>Seguidores</small></div></div>
  </article>

  <article class="sheet tsum">
    <h2 class="ph">Mesa</h2>
    <div class="stats"><div><b>44</b><small>Cartas en el mazo</small></div><div><b>3</b><small>Ronda</small></div><div><b>12</b><small>Puntos en juego</small></div></div>
    <table><thead><tr><th>Facción</th><th>En mano</th><th>Objetos</th></tr></thead>
      <tbody>${[FACS[2], FACS[1]].map(f => `<tr><td><i class="dot" style="--k:${f.c}"></i>${f.n}</td><td>3</td><td>ninguno</td></tr>`).join('')}</tbody></table>
    <h3>En juego</h3>
    <div class="inplay">${[FACS[2], FACS[1]].map(f => `<div style="--k:${f.c}"><b>${f.n}</b><small>Nada todavía.</small></div>`).join('')}</div>
    <h3>Objetos sin fabricar</h3>
    <div class="chips">${ITEMS.map(t => `<span>${t[0]} <b>${t[1]}</b></span>`).join('')}</div>
  </article>

  <article class="sheet handsheet">
    <h2 class="ph">Tu mano</h2>
    <div class="minihand">${miniCard(1, 2)}${miniCard(2, 4)}${miniCard(2, 7)}${miniCard(0, 5)}</div>
    <div class="row"><button class="btn">Pasar turno</button><button class="btn primary">Jugar carta</button></div>
  </article>
</div>`;

function placePills() {
  document.querySelectorAll('.segc').forEach(sg => {
    const on = sg.querySelector('.opt.on'), pill = sg.querySelector('.pill');
    if (on) Object.assign(pill.style, {left: on.offsetLeft + 'px', top: on.offsetTop + 'px', width: on.offsetWidth + 'px', height: on.offsetHeight + 'px'});
  });
}
const pillsRO = new ResizeObserver(placePills);
pillsRO.observe($('#screens'));

const facState = {max: 2};
function facRefresh() {
  const picked = document.querySelectorAll('.fac.on').length;
  $('#facCount').textContent = `Una por jugador: ${picked} de ${facState.max}.`;
  $('#start').disabled = picked !== facState.max;
}
$('#screens').addEventListener('click', e => {
  const opt = e.target.closest('.opt');
  if (opt) {
    opt.parentElement.querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o === opt));
    placePills();
    if (opt.dataset.n) {
      facState.max = +opt.dataset.n;
      const on = [...document.querySelectorAll('.fac.on')];
      on.slice(facState.max).forEach(f => f.classList.remove('on'));
      facRefresh();
    }
    return;
  }
  const fac = e.target.closest('.fac');
  if (fac) {
    if (!fac.classList.contains('on') && document.querySelectorAll('.fac.on').length >= facState.max) {
      gsap.fromTo(fac, {x: -6}, {x: 0, duration: .4, ease: 'elastic.out(1,0.3)'});
      return;
    }
    fac.classList.toggle('on');
    gsap.fromTo(fac.querySelector('svg'), {scale: .6, rotation: -15}, {scale: 1, rotation: 0, duration: .5, ease: 'back.out(3)'});
    facRefresh();
    return;
  }
  const slot = e.target.closest('.slot');
  if (slot) {
    const all = [...slot.parentElement.children], idx = all.indexOf(slot);
    all.forEach((x, i) => { x.classList.toggle('on', i === idx); x.classList.toggle('used', i < idx); });
    gsap.fromTo(slot.querySelector('.hex'), {y: -18, scale: 1.3}, {y: 0, scale: 1, duration: .55, ease: 'bounce.out'});
    return;
  }
  const btn = e.target.closest('.cta,.btn');
  if (btn && !btn.disabled) {
    gsap.fromTo(btn, {scale: .94}, {scale: 1, duration: .45, ease: 'back.out(3)'});
    if (btn.id === 'start') { const t = btn.textContent; btn.textContent = '¡Listo!'; gsap.delayedCall(1.2, () => { btn.textContent = t; }); }
  }
});

$('#uis').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  body.dataset.ui = b.dataset.ui;
  $('#uis').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  requestAnimationFrame(placePills);
});
$('#vistas').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.vista;
  body.dataset.vista = v;
  body.classList.toggle('boardview', v === 'tablero' || v === 'partida');
  $('#vistas').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  setOverlay();
  pileSig = ''; hudLoop(v === 'partida');
  if (v === 'tablero' || v === 'partida') {
    stopDemo();
    if (!boardOn()) { $('#boardOn').checked = true; setBoard(true); }
    Object.assign(view, {zoom: 1, x: 0, y: 0});
    if (v === 'partida') {
      $('#tools button[data-tool="move"]').click();   // en la partida, tocar una pieza la mueve
      if (!hand.length) gsap.delayedCall(.3, startGame);
    }
    goCam(0);   // tablero y partida: siempre vista cenital
    requestAnimationFrame(fitStage); countPieces();
    return;
  }
  if (b.dataset.vista === 'pantallas') {
    stopDemo();
    requestAnimationFrame(placePills);
    gsap.from('.sheet', {y: 30, opacity: 0, duration: .5, stagger: .08, ease: 'power2.out', clearProps: 'transform,opacity'});
  } else fitStage();
});

/* ---------- Herramientas de la vista Tablero ---------- */
$('#facpick').innerHTML = FACS.map((f, i) => `<button data-fi="${i}" class="${i ? '' : 'on'}" style="--k:${f.c}"><i></i>${f.n}</button>`).join('');
const pick = (sel, key, attr, conv = v => v) => $(sel).addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  edit[key] = conv(b.dataset[attr]);
  $(sel).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  if (key === 'tool' && selected) selectPiece(selected);
  body.dataset.tool = edit.tool;
});
pick('#tools', 'tool', 'tool'); pick('#facpick', 'fi', 'fi', Number); pick('#kinds', 'kind', 'kind');
body.dataset.tool = edit.tool;
function zoomTo(z) { view.zoom = Math.max(.8, Math.min(4, z)); fitStage(); }
$('#bZoomIn').addEventListener('click', () => { view.x *= 1.35; view.y *= 1.35; zoomTo(view.zoom * 1.35); });
$('#bZoomOut').addEventListener('click', () => { view.x /= 1.35; view.y /= 1.35; zoomTo(view.zoom / 1.35); });
$('#bCenter').addEventListener('click', () => { Object.assign(view, {zoom: 1, x: 0, y: 0}); fitStage(); });
$('#bReset').addEventListener('click', act(() => {
  pieces.splice(0).forEach(p => p.el.remove()); selected = null;
  startPieces(); countPieces();
}));
// rueda para acercar hacia el puntero, arrastrar para mover
stage.addEventListener('wheel', e => {
  if (!canPan()) return;
  e.preventDefault();
  const r = stage.getBoundingClientRect(), cx = e.clientX - r.left - r.width / 2, cy = e.clientY - r.top - r.height / 2;
  const f = e.deltaY < 0 ? 1.12 : 1 / 1.12, z0 = view.zoom;
  view.zoom = Math.max(.8, Math.min(4, z0 * f));
  const k = view.zoom / z0;
  view.x = cx - (cx - view.x) * k; view.y = cy - (cy - view.y) * k;
  fitStage();
}, {passive: false});
let drag = null;
stage.addEventListener('pointerdown', e => {
  if (!canPan() || e.button) return;
  drag = {x: e.clientX, y: e.clientY, vx: view.x, vy: view.y}; dragged = false;
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!dragged && Math.hypot(dx, dy) < 6) return;
  dragged = true; stage.classList.add('panning');
  view.x = drag.vx + dx; view.y = drag.vy + dy; fitStage();
});
window.addEventListener('pointerup', () => { if (!drag) return; drag = null; stage.classList.remove('panning'); setTimeout(() => { dragged = false; }, 0); });

/* ---------- Panel que se esconde y modo "En juego" ---------- */
// En pantallas anchas con mouse, el panel se corre a la derecha cuando el cursor sale de él,
// y vuelve al llevar el cursor al borde derecho o al tocar la pestañita.
const panelEl = $('#panel'), ptab = $('#ptab'), bPin = $('#bPin'), bPlayMode = $('#bPlayMode');
const wideMouse = matchMedia('(min-width: 901px) and (hover: hover)');
let pinned = false;
try { pinned = localStorage.getItem('mesaPanelFijo') === '1'; } catch (e) {}
let hideTimer = 0;
const overlayOn = () => body.classList.contains('overlay');
function setOverlay() {
  const on = body.classList.contains('playing') || body.dataset.vista === 'partida' || (wideMouse.matches && !pinned);
  body.classList.toggle('overlay', on);
  if (!on) body.classList.remove('panel-open');
  bPin.classList.toggle('on', pinned);
  bPin.textContent = pinned ? 'Panel fijo' : 'Fijar panel';
  requestAnimationFrame(fitStage);
}
function openPanel() { clearTimeout(hideTimer); body.classList.add('panel-open'); }
function closePanel(ms = 350) {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    // no cerrar mientras hay un desplegable abierto adentro del panel
    if (panelEl.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
    body.classList.remove('panel-open');
  }, ms);
}
panelEl.addEventListener('pointerenter', openPanel);
panelEl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && overlayOn()) closePanel(); });
window.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !overlayOn() || body.classList.contains('panel-open')) return;
  if (e.clientX >= innerWidth - 12) openPanel();
});
ptab.addEventListener('click', () => body.classList.contains('panel-open') ? body.classList.remove('panel-open') : openPanel());
// en pantallas táctiles, tocar la mesa cierra el panel
stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && overlayOn()) body.classList.remove('panel-open'); });
$('#screens').addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && overlayOn()) body.classList.remove('panel-open'); });
bPin.addEventListener('click', () => {
  pinned = !pinned;
  try { localStorage.setItem('mesaPanelFijo', pinned ? '1' : '0'); } catch (e) {}
  setOverlay();
  if (!pinned) openPanel();
});
(wideMouse.addEventListener ? wideMouse.addEventListener('change', setOverlay) : wideMouse.addListener(setOverlay));

// Modo "En juego": pantalla completa y sin controles, para ver la Mesa 3D o la Partida como se vería jugando
const docEl = document.documentElement;
const fsActive = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
let vistaBefore = 'mesa';
function enterPlay() {
  vistaBefore = body.dataset.vista;
  stopDemo();
  // desde la Mesa 3D queda la mesa; desde las otras vistas, la pantalla de Partida
  if (body.dataset.vista !== 'mesa' && body.dataset.vista !== 'partida') $('#vistas button[data-vista="partida"]').click();
  if (!boardOn()) { $('#boardOn').checked = true; setBoard(true); }
  body.classList.add('playing');
  body.classList.remove('panel-open');
  bPlayMode.setAttribute('aria-label', 'Salir del modo En juego');
  bPlayMode.querySelector('span').textContent = 'Salir';
  setOverlay();
  const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
  if (req) { try { const p = req.call(docEl); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  if (!hand.length) gsap.delayedCall(.4, startGame);
}
function leavePlay() {
  if (!body.classList.contains('playing')) return;
  body.classList.remove('playing');
  bPlayMode.setAttribute('aria-label', 'Entrar en modo En juego');
  bPlayMode.querySelector('span').textContent = 'En juego';
  if (fsActive()) { const ex = document.exitFullscreen || document.webkitExitFullscreen; try { const p = ex.call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  setOverlay();
  if (vistaBefore !== body.dataset.vista) $(`#vistas button[data-vista="${vistaBefore}"]`).click();
}
bPlayMode.addEventListener('pointerdown', e => e.stopPropagation());
bPlayMode.addEventListener('click', e => { e.stopPropagation(); audio(); body.classList.contains('playing') ? leavePlay() : enterPlay(); });
// si el navegador sale de pantalla completa (por ejemplo con Esc), se sale del modo también
document.addEventListener('fullscreenchange', () => { if (!fsActive()) leavePlay(); });
document.addEventListener('webkitfullscreenchange', () => { if (!fsActive()) leavePlay(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape' && body.classList.contains('playing') && !fsActive()) leavePlay(); });

setOverlay();
if (overlayOn()) { openPanel(); closePanel(2500); }

/* =========================================================
   Vista Partida: el tablero arriba, tu mano debajo y, abajo de las cartas, toda la información para jugar
   con el mismo aspecto que las Pantallas. Nombres y números de relleno; la mano, el mazo, el descarte,
   lo fabricado y las piezas son los de la mesa.
   ========================================================= */
const PHASES = [
  {n: 'Amanecer',  t: 'Juntá tus recursos y poné madera en tus muelles.'},
  {n: 'Día',       t: 'Fabricá y hacé hasta 3 acciones: mover, combatir, construir o reclutar.'},
  {n: 'Anochecer', t: 'Robá 1 carta, más extras por tus edificios. Si tenés más de 5, descartá.'}
];
const G = {open: false, round: 3, phase: 1, acts: 3, base: [12, 9, 7, 5], prog: 0, posts: [false, false, false], leaders: 0, follow: 0,
  oppHand: [3, 4, 2], oppItems: [[], ['Farol'], ['Mapa', 'Cuerda']], oppInPlay: ['', 'Torre vigía', 'Alianza secreta'], sel: -1};
// íconos de la Partida (dibujos propios): timón, cofre, brújula y doblón
const ICO = {
  wheel: '<svg class="pico" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5M4.6 4.6l3.5 3.5M15.9 15.9l3.5 3.5M4.6 19.4l3.5-3.5M15.9 8.1l3.5-3.5"/></g></svg>',
  chest: '<svg class="pico" viewBox="0 0 24 24"><path d="M3 10.5C3 6.4 6.6 4 12 4s9 2.4 9 6.5V20H3z" fill="#8a5a2b" stroke="#3a2414" stroke-width="1.4"/><path d="M3 11h18" stroke="#3a2414" stroke-width="1.4"/><path d="M7 4.8V20M17 4.8V20" stroke="#c9a24a" stroke-width="1.6"/><rect x="10" y="9.5" width="4" height="4.5" rx="1" fill="#e6c25a" stroke="#3a2414" stroke-width="1"/></svg>',
  compass: '<svg class="pico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f3e6c6" stroke="#3a2414" stroke-width="1.6"/><path d="M12 4.5l2.2 7.5L12 19.5 9.8 12z" fill="#a8322a"/><path d="M12 12l2.2 0L12 19.5z" fill="#3a2414"/><circle cx="12" cy="12" r="1.3" fill="#3a2414"/></svg>',
  coin: '<svg class="pico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e2b84a" stroke="#8a5f12" stroke-width="1.6"/><circle cx="12" cy="12" r="6.8" fill="none" stroke="#b5861f" stroke-width="1.2"/><path d="M12 7.5v9M9.5 10h5M9.5 14h5" stroke="#8a5f12" stroke-width="1.5" stroke-linecap="round"/></svg>'
};
const hudHand = $('#hhCards'), hudInfo = $('#hudInfo');
const panL = $('#panL'), panR = $('#panR');
const sideQ = matchMedia('(min-width: 1400px)');
sideQ.addEventListener?.('change', () => { if (isPartida()) { renderInfo(); requestAnimationFrame(fitStage); } });
const isPartida = () => body.dataset.vista === 'partida';
const facIcon = f => `<svg viewBox="0 0 40 40" class="ficon" style="--k:${f.c}">${SHAPE[f.sh]}</svg>`;
const onBoard = (fi, kind = 'war') => pieces.filter(p => p.fi === fi && p.kind === kind).length;
const progPts = () => PTS.slice(0, G.prog + 1).reduce((a, b) => a + b, 0);
const scoreOf = i => i === GUILD ? G.base[i] + progPts() : G.base[i];
const myItems = () => ITEMS.slice(0, crafted.length).map(t => t[0]);
const itemsOf = i => i === GUILD ? myItems() : G.oppItems[i - 1];
const handOf = i => i === GUILD ? hand.length : i === 1 ? Math.max(opp.length, G.oppHand[0]) : G.oppHand[i - 1];

let handSig = '';
function renderHand() {
  const sig = hand.map(c => cards.indexOf(c)).join(',') + '|' + body.dataset.baraja + '|' + G.sel;
  if (sig === handSig) return;
  handSig = sig;
  hudHand.innerHTML = hand.length
    ? hand.map((c, i) => `<button class="mc hc${i === G.sel ? ' sel' : ''}" data-i="${i}" aria-label="Carta ${i + 1}" style="--o:${i - (hand.length - 1) / 2};--o2:${((i - (hand.length - 1) / 2) ** 2).toFixed(2)}">${c.inner.querySelector('.face').outerHTML}</button>`).join('')
    : '<p class="sub">No tenés cartas en mano.</p>';
  $('#hhCount').textContent = `${hand.length} de ${HAND_MAX} cartas`;
}

function renderInfo() {
  const me = FACS[GUILD], ph = PHASES[G.phase], war = onBoard(GUILD);
  const taken = new Set(FACS.flatMap((_, i) => itemsOf(i)));
  const free = ITEMS.filter(t => !taken.has(t[0]));
  const madeTitles = crafted.map(c => (c.inner.querySelector('.ttl') || {}).textContent).filter(Boolean);
  const actsHTML = `<div class="acts" aria-label="Acciones que quedan">${[0, 1, 2].map(i => `<i class="${i < G.acts ? 'on' : ''}"></i>`).join('')}<span>${G.acts} de 3 acciones</span></div>`;
  const nextLabel = G.phase === 2 ? 'Robar y terminar turno' : 'Siguiente fase';
  const side = sideQ.matches;   // pantalla ancha: los paneles van a los costados, sin scroll
  // resumen compacto, siempre visible
  const summary = `
  <div class="sheet sumbar">
    <div class="sb sb-turn">
      <small class="ico">${ICO.compass}Ronda ${G.round}</small>
      <ol class="phases mini">${PHASES.map((p, i) => `<li class="${i === G.phase ? 'on' : i < G.phase ? 'past' : ''}" title="${p.t}">${p.n}</li>`).join('')}</ol>
      ${G.phase === 1 ? actsHTML : ''}
      <button class="btn primary" data-next>${ICO.wheel}${nextLabel}</button>
    </div>
    <div class="sb sb-me" style="--k:${me.c}">
      ${facIcon(me)}<b>${me.n}</b><span class="pts">${ICO.coin}${scoreOf(GUILD)}</span>
      <div class="mtrack" title="Progreso: casilla ${G.prog + 1} de ${COST.length}">${COST.map((c, i) => `<i class="${i < G.prog ? 'used' : i === G.prog ? 'on' : ''}"></i>`).join('')}</div>
      <small>${G.leaders} líderes · ${Math.max(0, 25 - war)} en reserva · ${G.follow} seguidores</small>
    </div>
    <div class="sb sb-table">
      <span class="ico">${ICO.chest}<b>${deck.length}</b> mazo</span><span><b>${done.length}</b> descarte</span><span><b>${free.reduce((a, t) => a + t[1], 0)}</b> puntos en juego</span>
    </div>
    <div class="sb sb-opps">${FACS.map((f, i) => i === GUILD ? '' : `<span class="ro" style="--k:${f.c}" title="${f.n}">${facIcon(f)}<b>${scoreOf(i)}</b><span class="hand">${handOf(i)}</span><span class="nobj">${itemsOf(i).length} obj.</span></span>`).join('')}</div>
    ${side ? '' : `<button class="btn more" id="hMore" aria-expanded="${G.open}">${G.open ? 'Ver menos' : 'Ver todo'}<i class="chev"></i></button>`}
  </div>`;
  const A = `
  <article class="sheet fpanel" style="--k:${me.c}">
    <h2 class="ph">${facIcon(me)}${me.n}<span class="pts">${ICO.coin}${scoreOf(GUILD)} <small>puntos</small></span></h2>
    <h3>Progreso</h3>
    <div class="track">${COST.map((c, i) => `<button class="slot${i < G.prog ? ' used' : ''}${i === G.prog ? ' on' : ''}" data-p="${i}"><span>${c}</span>${HEX}<b>+${PTS[i]}</b></button>`).join('')}</div>
    <p class="sub">Arriba, lo que cuesta cada ficha; abajo, los puntos que da. Tocá una casilla para avanzar.</p>
    <h3>Puestos</h3>
    <div class="posts">${POSTS.map((p, i) => `<div class="puesto${G.posts[i] ? ' taken' : ''}" data-post="${i}" role="button" tabindex="0" style="--p:${p[1]}"><b>${p[0]}</b><span>${G.posts[i] ? 'ocupado' : 'disponible'}</span></div>`).join('')}</div>
    <div class="stats"><div><b>${G.leaders}</b><small>Líderes</small></div><div><b>${Math.max(0, 25 - war)}</b><small>En reserva</small></div><div><b>${G.follow}</b><small>Seguidores</small></div></div>
  </article>`;
  const B = `
  <article class="sheet tsum">
    <h2 class="ph">Mesa</h2>
    <div class="stats four"><div><b>${deck.length}</b><small>Cartas en el mazo</small></div><div><b>${done.length}</b><small>Descarte</small></div><div><b>${G.round}</b><small>Ronda</small></div><div><b>${free.reduce((a, t) => a + t[1], 0)}</b><small>Puntos en juego</small></div></div>
${side ? '' : `    <h3>Turno de ${me.n}</h3>
    <ol class="phases">${PHASES.map((p, i) => `<li class="${i === G.phase ? 'on' : i < G.phase ? 'past' : ''}">${p.n}</li>`).join('')}</ol>
    <p class="sub">${ph.t}</p>
    <div class="turnrow">
      ${G.phase === 1 ? actsHTML : '<span></span>'}
      <button class="btn primary" data-next>${ICO.wheel}${nextLabel}</button>
    </div>`}
    <table><thead><tr><th>Facción</th><th>Puntos</th><th>En mano</th><th>Objetos</th></tr></thead>
      <tbody>${FACS.map((f, i) => `<tr${i === GUILD ? ' class="me"' : ''}><td><i class="dot" style="--k:${f.c}"></i>${f.n}${i === GUILD ? ' <small>(vos)</small>' : ''}</td><td>${scoreOf(i)}</td><td>${handOf(i)}</td><td>${itemsOf(i).join(', ') || 'ninguno'}</td></tr>`).join('')}</tbody></table>
  </article>`;
  const C = `
  <article class="sheet tsum">
    <h2 class="ph">En juego</h2>
    <div class="inplay">${FACS.map((f, i) => {
      const what = i === GUILD ? madeTitles : [G.oppInPlay[i - 1], ...G.oppItems[i - 1]].filter(Boolean);
      return `<div style="--k:${f.c}"><b>${f.n}</b><small>${what.length ? what.join(', ') + '.' : 'Nada todavía.'}</small></div>`;
    }).join('')}</div>
    <h3>Objetos sin fabricar</h3>
    <div class="chips">${free.length ? free.map(t => `<span>${t[0]} <b>${t[1]}</b></span>`).join('') : '<span>Ya se fabricaron todos</span>'}</div>
    <h3>Tus piezas</h3>
    <div class="stats"><div><b>${war}</b><small>Guerreros en el tablero</small></div><div><b>${onBoard(GUILD, 'bld')}</b><small>Edificios</small></div><div><b>${onBoard(GUILD, 'tok')}</b><small>Fichas</small></div></div>
  </article>`;
  hudInfo.innerHTML = summary + (!side && G.open ? `<div class="grid">${A}${B}${C}</div>` : '');
  panL.innerHTML = side ? A + C : '';
  panR.innerHTML = side ? B : '';
}

// mazo y descarte como pilas de cartas a los costados del tablero
const pDeck = $('#pDeck'), pDone = $('#pDone');
let pileSig = '';
const layers = (n, a, b) => Array.from({length: n}, (_, k) => `${(-.4 * (k + 1)).toFixed(1)}px ${2 * (k + 1)}px 0 ${k % 2 ? b : a}`).join(',');
function renderPiles() {
  const top = done[done.length - 1] || pile[pile.length - 1];
  const sig = deck.length + '|' + done.length + '|' + (top ? cards.indexOf(top) : -1) + '|' + body.dataset.baraja;
  if (sig === pileSig) return;
  pileSig = sig;
  const nd = Math.min(9, Math.ceil(deck.length / 3)), nx = Math.min(9, Math.ceil(done.length / 2));
  pDeck.querySelector('.stack').innerHTML = deck.length ? `<span class="back" style="box-shadow:${layers(nd, '#efe4c8', '#d6c6a0')},0 ${2 * nd + 10}px 18px rgba(0,0,0,.55)"></span>` : '<span class="empty"></span>';
  pDone.querySelector('.stack').innerHTML = top ? `<span class="top" style="box-shadow:${layers(nx, '#efe4c8', '#d6c6a0')},0 ${2 * nx + 10}px 18px rgba(0,0,0,.55)">${top.inner.querySelector('.face').outerHTML}</span>` : '<span class="empty"></span>';
  pDeck.querySelector('.pcount').textContent = deck.length;
  pDone.querySelector('.pcount').textContent = done.length;
  pDeck.disabled = !deck.length;
}
pDeck.addEventListener('pointerdown', e => e.stopPropagation());
pDeck.addEventListener('click', act(() => serial(() => drawEnd())));
function renderHUD() { if (!isPartida()) return; try { renderPiles(); } catch (e) { console.error(e); } try { renderHand(); } catch (e) { console.error(e); } try { renderInfo(); } catch (e) { console.error(e); } }
let hudTimer = 0, hudBusy = false;
// se redibuja solo si cambió algo, para no cortar un toque a medio camino
let infoSig = '';
function hudTick() {
  if (!isPartida()) return;
  renderPiles();
  renderHand();
  const sig = [deck.length, done.length, crafted.length, hand.length, opp.length, pieces.length, ...pieces.map(p => p.fi + ':' + p.kind)].join(',');
  if (sig !== infoSig) { infoSig = sig; renderInfo(); }
}
function hudLoop(on) { clearInterval(hudTimer); if (on) { handSig = infoSig = ''; hudTimer = setInterval(() => { try { hudTick(); } catch (e) { console.error(e); } }, 400); renderHUD(); } }

hudHand.addEventListener('click', e => {
  const b = e.target.closest('.hc'); if (!b) return;
  audio(); snd('flick', .5);
  G.sel = G.sel === +b.dataset.i ? -1 : +b.dataset.i; renderHand();
});
const selCard = () => { const c = hand[G.sel]; G.sel = -1; return c; };
const useAct = () => { if (G.phase === 1 && G.acts) G.acts--; };
$('#hCraft').addEventListener('click', act(() => { const c = selCard(); serial(() => craft(c)); }));
$('#hSpend').addEventListener('click', act(() => { const c = selCard(); serial(() => spend(c)); useAct(); renderInfo(); }));
$('#hDraw').addEventListener('click', act(() => serial(() => drawEnd())));
const onInfo = e => {
  if (e.target.closest('#hMore')) { audio(); snd('flick', .5); G.open = !G.open; renderInfo(); return; }
  if (e.target.closest('[data-next]')) {
    audio(); snd('flick', .5);
    if (G.phase === 2) { serial(() => drawEnd()); G.phase = 0; G.round++; G.acts = 3; } else G.phase++;
    renderInfo(); return;
  }
  const s = e.target.closest('.slot');
  if (s) { audio(); snd('flick', .5); G.prog = +s.dataset.p; useAct(); renderInfo(); return; }
  const p = e.target.closest('.puesto');
  if (p) { audio(); const i = +p.dataset.post; G.posts[i] = !G.posts[i]; G.leaders = G.posts.filter(Boolean).length; G.follow = G.leaders * 2; renderInfo(); }
};
[hudInfo, panL, panR].forEach(el => {
  el.addEventListener('click', onInfo);
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.puesto')) { e.preventDefault(); e.target.click(); } });
});

/* ---------- Inicio ---------- */
build();
applyCam();
fitStage();
gsap.delayedCall(.5, deal);
}
