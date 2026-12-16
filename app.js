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
function fitStage() {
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
let cards = [], deck = [], hand = [], opp = [], pile = [], done = [];

function setZone(c, z) {
  for (const a of [deck, hand, opp, pile, done]) { const i = a.indexOf(c); if (i > -1) a.splice(i, 1); }
  ({deck, hand, opp, pile, done})[z].push(c);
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
  cards = []; deck = []; hand = []; opp = []; pile = []; done = [];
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
const LANE = {};                       // geometría de cada ruta de barco, para que la ficha navegue por la curva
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
  let water = '', links = '', isl = '', track = '';
  LINKS.forEach(([a, b, t]) => {
    const A = ISL[a], B = ISL[b], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const x1 = A.x + ux * A.r * .8, y1 = A.y + uy * A.r * .7, x2 = B.x - ux * B.r * .8, y2 = B.y - uy * B.r * .7;
    if (t === 'b') {
      const bend = (a + b) % 2 ? 22 : -22, mx = (x1 + x2) / 2 - uy * bend, my = (y1 + y2) / 2 + ux * bend;
      LANE[a + '-' + b] = {a, b, mx, my};
      const bx = mx * .5 + (x1 + x2) / 4, by = my * .5 + (y1 + y2) / 4;
      const dock = (x, y) => `<g class="dock" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(uy, ux) * 180 / Math.PI).toFixed(0)})"><rect x="-6" y="-3" width="12" height="6" rx="1"/><circle cx="-5" cy="-4" r="1.3"/><circle cx="5" cy="-4" r="1.3"/><circle cx="-5" cy="4" r="1.3"/><circle cx="5" cy="4" r="1.3"/></g>`;
      links += `<path class="lane" d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}"/><path class="route" d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}"/>` +
        dock(x1, y1) + dock(x2, y2) +
        `<g class="boat" transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})"><path d="M-7 0h14l-3 4h-8z"/><path class="sail" d="M0-1V-11L6-2z"/><path class="flag" d="M0-11h4l-1 1.5 1 1.5h-4z" style="fill:${FACS[GUILD].c}"/></g>`;
    } else {
      links += `<line class="bridge-rope" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="bridge" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    }
  });
  ISL.forEach((I, i) => {
    water += `<path class="shallow" d="${blob(I.x, I.y, I.r, seeded(i + 11), 1.32)}"/>`;
    const shape = blob(I.x, I.y, I.r, seeded(i + 11));
    let trees = '';
    for (let t = 0; t < 4; t++) { const a = rnd() * Math.PI * 2, d = I.r * (.55 + rnd() * .25); trees += `<circle class="tree" cx="${(I.x + Math.cos(a) * d * 1.1).toFixed(1)}" cy="${(I.y + Math.sin(a) * d * .8).toFixed(1)}" r="${(3.5 + rnd() * 2.5).toFixed(1)}"/>`; }
    let slots = '';
    for (let k = 0; k < I.s; k++) {
      const sx = I.x - (I.s * 13 - 3) / 2 + k * 13, own = rnd() < .35 ? FACS[Math.floor(rnd() * 3)].c : '';
      slots += `<rect class="slot-b" x="${sx}" y="${I.y - 16}" width="10" height="10" rx="2"${own ? ` style="fill:${own}"` : ''}/>`;
    }
    const su = SUITS[i % 3];
    isl += `<g class="isle" data-i="${i}"><path class="beach" d="${shape}"/><path class="grass" d="${shape}"/>${trees}${slots}<text x="${I.x}" y="${I.y + I.r * .62}">${I.n}</text>` +
      `<g class="suit"><circle cx="${I.x - I.r * .95}" cy="${I.y - I.r * .55}" r="7.5" style="fill:${su[1]}"/><text x="${I.x - I.r * .95}" y="${I.y - I.r * .55 + 3.2}">${su[0][0].toUpperCase()}</text></g></g>`;
  });
  // pista de puntos de 0 a 30: abajo de izquierda a derecha y sube por el borde derecho
  const cell = k => k < 20 ? [12 + k * 24.6, 313] : [513, 286 - (k - 20) * 27.2];
  for (let k = 0; k <= 30; k++) { const [x, y] = cell(k); track += `<g class="tcell${k % 5 === 0 ? ' five' : ''}"><rect x="${x}" y="${y}" width="21" height="21" rx="3"/><text x="${x + 10.5}" y="${y + 14.5}">${k}</text></g>`; }
  [[0, 3], [1, 7], [2, 7]].forEach(([f, k], j) => { const [x, y] = cell(k); track += `<circle class="score" cx="${x + 6 + j % 2 * 9}" cy="${y + 6 + (j > 1) * 9}" r="5" style="fill:${FACS[f].c}"/>`; });
  return `<svg viewBox="0 0 540 340" aria-label="Tablero de islas">
    <defs><pattern id="waves" width="34" height="14" patternUnits="userSpaceOnUse"><path d="M0 8q8.5-6 17 0t17 0" class="wave"/></pattern></defs>
    <rect class="sea" width="540" height="340" rx="14"/><rect width="540" height="340" rx="14" fill="url(#waves)"/>
    ${water}${links}${isl}${track}
    <g class="key" transform="translate(362 2)"><rect width="172" height="18" rx="5"/>
      <line class="bridge-rope" x1="8" y1="9" x2="26" y2="9"/><line class="bridge" x1="8" y1="9" x2="26" y2="9"/><text x="31" y="12.5">puente</text>
      <path class="lane" d="M78 9h22"/><path class="route" d="M78 9h22"/><text x="105" y="12.5">ruta de barco</text></g>
    <text class="bname" x="527" y="300" text-anchor="end">Mar de las Siete Nieblas</text></svg>`;
}

/* ---------- Piezas y dados ---------- */
const board = document.createElement('div');
board.className = 'board';
board.innerHTML = boardSVG();
table.insertBefore(board, shadowsEl);
const pieces = [];
const OFF = [[-11, 0], [11, 0], [0, 11], [-11, 13], [11, 13]];
function islandPos(i, k) { const I = ISL[i], o = OFF[k % OFF.length]; return {x: BX + I.x + o[0], y: BY + I.y + o[1]}; }
function makePiece(fi, isle, pawn) {
  const el = document.createElement('div');
  el.className = 'pc' + (pawn ? ' pawn' : '');
  el.style.setProperty('--k', FACS[fi].c);
  el.innerHTML = '<i></i><i></i><i></i><i class="top"></i>' +
    (pawn ? `<svg class="fig" viewBox="0 0 20 30"><circle cx="10" cy="6" r="5.5"/><path d="M6 12h8l4 17H2z"/></svg>` : '');
  piecesEl.append(el);
  const p = {el, isle, fi};
  pieces.push(p);
  el.addEventListener('click', e => { e.stopPropagation(); audio(); selectPiece(p); });
  return p;
}
function occupants(i, except) { return pieces.filter(p => p.isle === i && p !== except); }
function placePieces() {
  ISL.forEach((_, i) => occupants(i).forEach((p, k) => { const t = islandPos(i, k); gsap.set(p.el, {x: t.x, y: t.y, z: 2}); }));
}
[[0, 0], [0, 4], [0, 4], [0, 7], [1, 3], [1, 6], [1, 6], [1, 10], [2, 2], [2, 9]].forEach(([f, i]) => makePiece(f, i, false));
makePiece(3, 5, true); makePiece(2, 8, true);
placePieces();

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
function movePiece(p, to) {
  p = p || pieces[Math.floor(Math.random() * pieces.length)];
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
function float(p, text, cls) {
  const el = document.createElement('div');
  el.className = 'float ' + cls;
  el.textContent = text;
  piecesEl.append(el);
  const x = gsap.getProperty(p.el, 'x'), y = gsap.getProperty(p.el, 'y');
  gsap.timeline({onComplete: () => el.remove()})
    .set(el, {x, y, z: 30, rotationX: -cam.tilt * .9, opacity: 0})
    .to(el, {z: 70, opacity: 1, duration: .35, ease: 'power2.out'})
    .to(el, {z: 95, opacity: 0, duration: .5, delay: .7});
}
// Alquiler del barco: una moneda vuela de la pieza a una ficha del Gremio
function pay(p) {
  float(p, '1 moneda al Gremio', 'coin');
  const g = pieces.find(q => q.fi === GUILD);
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
function blocked(p) {
  float(p, 'Sin puente: necesita barco', 'no');
  const x = gsap.getProperty(p.el, 'x');
  gsap.timeline().to(p.el, {x: x - 4, duration: .05}).to(p.el, {x: x + 4, duration: .06, repeat: 3, yoyo: true}).to(p.el, {x, duration: .05});
}
$('#rent').addEventListener('change', e => { audio(); rent = e.target.checked; });

board.addEventListener('click', e => {
  const g = e.target.closest('.isle');
  if (!g || !selected) return;
  audio();
  const p = selected; selectPiece(p);
  movePiece(p, +g.dataset.i);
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
  body.dataset.vista = b.dataset.vista;
  $('#vistas').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  if (b.dataset.vista === 'pantallas') {
    stopDemo();
    requestAnimationFrame(placePills);
    gsap.from('.sheet', {y: 30, opacity: 0, duration: .5, stagger: .08, ease: 'power2.out', clearProps: 'transform,opacity'});
  } else fitStage();
});

/* ---------- Inicio ---------- */
build();
applyCam();
fitStage();
gsap.delayedCall(.5, deal);
}
