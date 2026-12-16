/* El Valle de los Juncos · la mesa: dibuja la partida y maneja tus jugadas.
   Las reglas están en motor.js y los dibujos en arte.js. */
(function () {
'use strict';
const V = window.Valle, A = window.Arte, $ = q => document.querySelector(q);
const KEY = 'valle-partida-v2', FACS = V.FACS, CL = V.CL;
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

let s = null, ui = {mode: null}, timer = null, seen = 0, diceTimer = null;
let speed = +(localStorage.getItem('valle-vel') || 1);
const SPEEDS = [['Lenta', 1300], ['Normal', 700], ['Rápida', 220]];

$('#base').innerHTML = A.mapSVG() + A.trackSVG();

/* ---------- guardar y seguir ---------- */
function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* sin espacio: se sigue igual */ } }
function load() {
  try {
    const t = JSON.parse(localStorage.getItem(KEY));
    if (t && t.cl && t.f) { if (!t.facs) { t.facs = FACS.slice(); t.people = t.human ? [t.human] : []; } t.names = t.names || {}; return t; }
  } catch (e) { /* partida rota */ }
  return null;
}
/* ---------- personas en la mesa ---------- */
const multi = () => s.people.length > 1;
const label = f => multi() ? (s.names[f] || V.NAME[f]) : 'vos';
const shown = () => !multi() || ui.reveal === s.human; // en partidas locales las cartas se tapan entre turnos

/* ---------- textos de las facciones ---------- */
const BLURB = {
  dique: 'Castores en todo el valle. Sus casas suman castores, sus talleres dan troncos y con troncos construyen.',
  galeria: 'Topos que cavan túneles. Entre dos túneles se pasa directo, y donde hay túnel pelean mejor.',
  coro: 'Ranas cantoras. Cantan donde tienen ranas aunque no dominen, y nadan por el río sin pedir permiso.',
  viajera: 'Una nutria sola con una mochila. Explora ruinas, cumple encargos, ayuda y pelea con sus objetos.'
};
const PHASES = {
  dique: [['Mañana', 'Cada casa suma un castor y cada taller da un tronco.'], ['Tarde', 'Tres acciones: marchar (dos movimientos), construir con troncos, poner un dique o batallar. Una luciérnaga descartada da una acción más.'], ['Noche', 'Robás una carta, dos con tres casas.']],
  galeria: [['Mañana', 'En cada túnel sale un topo.'], ['Tarde', 'Tres acciones: mover, cavar (una carta del palo del claro) o batallar. Donde hay túnel, un golpe más.'], ['Noche', 'Con tres o más claros dominados con túnel, sumás. Robás dos cartas.']],
  coro: [['Mañana', 'En cada canto croa una rana.'], ['Tarde', 'Dos acciones: nadar o caminar, cantar (una carta del palo del claro, con una rana ahí) o batallar.'], ['Noche', 'Cada grupo de tres o más cantos unidos suma. Robás dos cartas.']],
  viajera: [['Mañana', 'Recupera tres objetos, uno más por tetera.'], ['Tarde', 'Gasta objetos: botas para caminar, linterna para explorar, remo para pelear, cuerda para fabricar, cualquiera para ayudar o hacer encargos.'], ['Noche', 'Roba una carta, dos con dos teteras.']]
};

/* ---------- mapa ---------- */
function piecesSVG() {
  let o = '';
  s.cl.forEach((c, i) => {
    const C = CL[i], r = V.ruler(s, i);
    if (r) o += `<path class="rule" d="${A.wobble(C.x, C.y, 67, 57, i + 40)}" style="stroke:${A.FAC[r].c}"/>`;
    o += A.ribbonSVG(i);
    c.b.forEach((b, k) => { const [x, y] = A.slotPos(i, k); o += `<g transform="translate(${x} ${y}) scale(.84)">${A.tile(b.f, b.k, 0, 0, b.k !== 'casa' && b.k !== 'taller')}</g>`; });
    if (c.ruin) { const [x, y] = A.slotPos(i, C.k - 1); o += A.ruinSVG(x, y); }
    const who = ['dique', 'galeria', 'coro'].filter(f => c.w[f] > 0);
    const vi = s.f.viajera.at === i;
    const n = who.length + (vi ? 1 : 0);
    who.forEach((f, k) => {
      const x = C.x + (k - (n - 1) / 2) * 30, y = C.y + 12;
      o += A.meeple(f, x, y, .92);
      if (c.w[f] > 1) o += `<g class="cnt" transform="translate(${x + 11} ${y + 11})"><circle r="8.5" style="fill:${A.FAC[f].d}"/><text y="4">${c.w[f]}</text></g>`;
    });
    if (vi) { const x = C.x + (n - 1 - (n - 1) / 2) * 30; o += `<g transform="translate(${x} ${C.y + 6}) scale(.82)">${A.ottersPawn(0, 0)}</g>`; }
  });
  s.dams.forEach((d, k) => { if (d) o += A.tile('dique', 'dique', V.DAMPOS[k][0], V.DAMPOS[k][1], true); });
  FACS.forEach((f, j) => {
    if (s.f[f].out) return;
    const [x, y] = A.trackPos(Math.min(s.f[f].score, 30));
    o += `<circle class="score" cx="${x + (j % 2 ? 9 : -9)}" cy="${y - 14 - (j > 1) * 7}" r="6.5" fill="${A.FAC[f].c}"><title>${V.NAME[f]}: ${s.f[f].score}</title></circle>`;
  });
  return o;
}
function hlSVG() {
  let o = '';
  (ui.spots || []).forEach(i => { const C = CL[i]; o += `<path class="hlr ${ui.from === i ? 'sel' : ''}" d="${A.wobble(C.x, C.y, 72, 62, i + 40)}"/>`; });
  (ui.segs || []).forEach(k => { const [x, y] = V.DAMPOS[k]; o += `<g class="hls" data-seg="${k}" transform="translate(${x} ${y})"><circle r="17"/><text y="5">+</text></g>`; });
  if (ui.from != null && !(ui.spots || []).includes(ui.from)) { const C = CL[ui.from]; o += `<path class="hlr sel" d="${A.wobble(C.x, C.y, 72, 62, ui.from + 40)}"/>`; }
  if (ui.flash != null) { const C = CL[ui.flash]; o += `<path class="flash" d="${A.wobble(C.x, C.y, 70, 60, ui.flash + 40)}"/>`; }
  return o;
}

/* ---------- tableros ---------- */
function trackRow(f, kind, pts, done, round) {
  return `<div class="trk">${pts.map((p, k) => `<span class="${k < done ? 'used' : ''}" title="${k < done ? 'ya en el mapa' : 'próximo: +' + p}">${k < done ? '' : A.icon(f, kind, round)}<b>+${p}</b></span>`).join('')}</div>`;
}
function boardHTML(f) {
  const c = A.FAC[f], F = s.f[f], me = V.isPerson(s, f), act = V.cur(s) === f && !s.winner;
  if (F.out) return `<article class="fboard out" style="--fc:${c.c};--fl:${c.l};--fd:${c.d}">
    <header>${A.portrait(f)}<div><h3>${V.NAME[f]}</h3><span class="who">no juega en esta partida</span></div></header></article>`;
  let body = '';
  if (f === 'dique') {
    body += `<h4>Casas <small>cuesta ${costTxt('casa')}</small></h4>${trackRow(f, 'casa', V.TRACK.casa.pts, F.built.casa)}
      <h4>Talleres <small>cuesta ${costTxt('taller')}</small></h4>${trackRow(f, 'taller', V.TRACK.taller.pts, F.built.taller)}
      <h4>Diques <small>cuesta ${costTxt('dique')}</small></h4>${trackRow(f, 'dique', V.TRACK.dique.pts.slice(0, V.MAXB.dique), F.built.dique, true)}`;
  } else if (f === 'galeria') body += `<h4>Túneles <small>una carta del palo del claro</small></h4>${trackRow(f, 'tunel', V.TRACK.tunel.pts, F.built.tunel, true)}`;
  else if (f === 'coro') body += `<h4>Cantos <small>una carta del palo del claro</small></h4>${trackRow(f, 'canto', V.TRACK.canto.pts, F.built.canto, true)}`;
  else {
    body += `<h4>Mochila <small>en ${CL[F.at].n}</small></h4><div class="bag">${F.items.map(it => `<span class="item ${it.ex ? 'spent' : ''}" title="${it.ex ? 'cansado' : 'listo'}">${A.ITEM[it.k]}<small>${V.INAME[it.k]}</small></span>`).join('')}</div>
      <h4>Encargos <small>en un claro del palo</small></h4><div class="quests">${s.quests.map(q => { const Q = V.QUESTS[q]; const ok = me && act && shown() && s.phase === 'tarde' && V.questOk(s, q); return `<button class="qst ${ok ? 'ok' : ''}" data-q="${q}" ${ok ? '' : 'disabled'} style="--q:${A.SUIT[Q.s].c}">${esc(Q.n)} <small>${Q.it.map(k => V.INAME[k]).join(' + ')}</small></button>`; }).join('')}</div>`;
  }
  const per = F.per.length ? `<div class="pers">${F.per.map(p => `<span title="${esc(V.PER[p])}">${A.ITEM[p] ? '' : ''}<svg viewBox="-24 -20 48 40">${A.ART[p]}</svg>${esc(V.PER[p])}</span>`).join('')}</div>` : '';
  const stat = [];
  if (f !== 'viajera') stat.push(`${A.mini(f)}<b>${F.sup}</b> ${V.WARRIOR[f][1]} en reserva`);
  if (f === 'dique') stat.push(`<b>${F.tr}</b> ${F.tr === 1 ? 'tronco' : 'troncos'}`);
  if (f === 'coro') stat.push(`<b>${V.coros(s)}</b> por coros esta noche`);
  stat.push(`<b>${F.hand.length}</b> ${F.hand.length === 1 ? 'carta' : 'cartas'}`);
  const ph = PHASES[f].map(([a, b]) => `<p class="${act && phaseKey(a) === s.phase ? 'now' : ''}"><b>${a}</b> ${b}</p>`).join('');
  return `<article class="fboard ${act ? 'active' : ''}" style="--fc:${c.c};--fl:${c.l};--fd:${c.d}">
    <header>${A.portrait(f)}<div><h3>${V.NAME[f]}</h3><span class="who">los ${c.who}${me ? ` · <em>${esc(label(f))}</em>` : ' · computadora'}</span></div><span class="pts">${F.score}<small>puntos</small></span></header>
    <p class="lead">${BLURB[f]}</p>${body}${per}
    <div class="reserve">${stat.map(x => `<span>${x}</span>`).join('')}</div>
    <details class="phases" ${me && (!multi() || s.human === f) ? 'open' : ''}><summary>Cómo juega</summary>${ph}</details></article>`;
}
const phaseKey = a => ({'Mañana': 'manana', 'Tarde': 'tarde', 'Noche': 'noche'})[a];
function costTxt(k) { const c = V.buildCost(s, 'dique', k); return c == null ? 'completo' : c === 0 ? 'gratis' : plural(c, 'tronco', 'troncos'); }

/* ---------- cartas ---------- */
function cardHTML(id, idx, cls) {
  const c = V.card(id), su = A.SUIT[c.s], n = s.f[s.human].hand.length, o = idx - (n - 1) / 2;
  const cost = c.cost ? `<span class="ccost">${c.cost.map(x => x === 'any' ? '<i class="any">?</i>' : `<i style="background:${A.SUIT[x].c}"></i>`).join('')}</span>` : '';
  return `<button class="card ${cls}" data-idx="${idx}" style="--sc:${su.c};--sd:${su.d};--o:${o};--o2:${(o * o).toFixed(2)}" title="${esc(c.n + ': ' + V.cardText(c))}">
    <span class="cbar"><svg viewBox="-12 -12 24 24" class="csuit">${su.ic}</svg>${su.n}</span>
    <span class="cname">${esc(c.n)}</span>
    <svg class="cart" viewBox="-24 -20 48 40">${A.cardArt(c)}</svg>
    <span class="ctext">${esc(V.cardText(c))}</span>${cost}
    ${c.pts ? `<span class="cpts">+${c.pts}</span>` : ''}</button>`;
}
function renderHand() {
  const h = s.human;
  if (!h) { $('#hand').innerHTML = '<p class="watch">Estás mirando: todas las familias las juega la computadora.</p>'; return; }
  if (!shown()) { $('#hand').innerHTML = `<p class="watch">Las cartas están tapadas hasta el próximo turno de una persona.</p>`; return; }
  const can = new Set(ui.cards || []);
  $('#hand').innerHTML = s.f[h].hand.length ? s.f[h].hand.map((id, idx) => cardHTML(id, idx, ui.cards ? (can.has(idx) ? 'can' : 'off') : '')).join('') : '<p class="watch">No tenés cartas.</p>';
}

/* ---------- acciones de la persona ---------- */
const myTurn = () => s && s.human && !s.winner && V.cur(s) === s.human && s.phase === 'tarde' && !s.pending && shown();
function actList() {
  const h = s.human, list = [];
  if (!myTurn()) return list;
  const left = h === 'viajera' ? 1 : s.act;
  const B = (id, label, ok, extra = '') => list.push({id, label, ok: !!ok, extra});
  if (h === 'dique') {
    B('move', s.march ? 'Segundo movimiento' : 'Marchar', left > 0 || s.march ? V.moveOrigins(s, h).length : 0);
    B('casa', `Casa (${costTxt('casa')})`, left > 0 && canBuild('casa'));
    B('taller', `Taller (${costTxt('taller')})`, left > 0 && canBuild('taller'));
    B('dam', `Dique (${costTxt('dique')})`, left > 0 && canBuild('dique'));
  } else if (h === 'galeria' || h === 'coro') {
    B('move', h === 'coro' ? 'Nadar o caminar' : 'Mover', left > 0 && V.moveOrigins(s, h).length);
    B(h === 'galeria' ? 'tunel' : 'canto', h === 'galeria' ? 'Cavar túnel' : 'Cantar', left > 0 && canBuild(h === 'galeria' ? 'tunel' : 'canto'));
  } else {
    const F = s.f.viajera;
    B('walk', 'Caminar (botas)', V.freeItem(s, 'bota') >= 0);
    B('explore', 'Explorar (linterna)', V.canExplore(s));
    B('quest', 'Encargo', s.quests.some(q => V.questOk(s, q)));
    B('help', 'Ayudar', V.helpTargets(s).length && V.helpCards(s).length && F.items.some(it => !it.ex));
  }
  B('battle', h === 'viajera' ? 'Pelear (remo)' : 'Batallar', (h === 'viajera' || left > 0) && V.battleSpots(s, h).length);
  B('craft', 'Fabricar', V.craftable(s, h).length);
  if (h === 'dique') B('extra', 'Acción extra', s.f.dique.hand.some(id => V.card(id).s === 'luz'));
  B('end', 'Terminar tarde', true, (h !== 'viajera' && s.act < 1 && !s.march) || (h === 'viajera' && !s.f.viajera.items.some(it => !it.ex)) ? 'primary' : 'end');
  return list;
}
function canBuild(k) {
  const h = s.human, cost = V.buildCost(s, h, k); if (cost == null) return false;
  if (h === 'dique') return s.f.dique.tr >= cost && V.buildSpots(s, h, k).length > 0;
  return V.buildSpots(s, h, k).some(i => V.payCards(s, h, CL[i].s).length);
}
function renderActs() {
  const el = $('#acts');
  if (ui.mode === 'discard') { el.innerHTML = ''; return; }
  if (ui.mode && ui.mode !== 'idle') { el.innerHTML = `<button class="act" data-a="cancel">${ui.mode === 'move-from' && s.march ? 'Terminar la marcha' : 'Cancelar'}</button>`; return; }
  const list = actList();
  el.innerHTML = list.map(b => `<button class="act ${b.extra}" data-a="${b.id}" ${b.ok ? '' : 'disabled'}>${b.label}</button>`).join('');
}

function setMode(mode, extra = {}) { ui = Object.assign({mode, flash: ui.flash, reveal: ui.reveal}, extra); render(); }
function clearMode() { ui = {mode: null, flash: ui.flash, reveal: ui.reveal}; render(); }
function changed() {
  const nl = s.log.slice(seen); seen = s.log.length;
  nl.forEach(e => { if (e.dice) showDice(e); if (e.i != null) flash(e.i); });
  save(); render();
}
function flash(i) { ui.flash = i; clearTimeout(flash.t); flash.t = setTimeout(() => { ui.flash = null; if (s) $('#hl').innerHTML = hlSVG(); }, 900); }

$('#acts').addEventListener('click', e => {
  const b = e.target.closest('button[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, h = s.human;
  if (a === 'cancel') { if (s.march && ui.mode === 'move-from') s.march = 0; clearMode(); return; }
  if (!myTurn()) return;
  if (a === 'move') setMode('move-from', {spots: V.moveOrigins(s, h)});
  else if (a === 'casa' || a === 'taller' || a === 'tunel' || a === 'canto') setMode('build', {kind: a, spots: V.buildSpots(s, h, a).filter(i => h === 'dique' || V.payCards(s, h, CL[i].s).length)});
  else if (a === 'dam') setMode('dam', {segs: V.buildSpots(s, h, 'dique')});
  else if (a === 'battle') setMode('battle', {spots: V.battleSpots(s, h)});
  else if (a === 'craft') setMode('craft', {cards: V.craftable(s, h)});
  else if (a === 'extra') setMode('extra', {cards: s.f.dique.hand.map((x, k) => k).filter(k => V.card(s.f.dique.hand[k]).s === 'luz')});
  else if (a === 'walk') setMode('walk', {spots: V.pathAdj(s.f.viajera.at)});
  else if (a === 'explore') { V.explore(s); changed(); }
  else if (a === 'quest') chooseQuest();
  else if (a === 'help') chooseHelp();
  else if (a === 'end') endTarde();
});

$('#map').addEventListener('click', e => {
  const seg = e.target.closest('[data-seg]');
  if (seg && ui.mode === 'dam') { V.build(s, s.human, +seg.dataset.seg, 'dique'); clearMode(); changed(); return; }
  const g = e.target.closest('.clear'); if (!g) return;
  const i = +g.dataset.i;
  if (!(ui.spots || []).includes(i)) return;
  onClear(i);
});
function onClear(i) {
  const h = s.human;
  if (ui.mode === 'move-from') setMode('move-to', {from: i, spots: V.moveDests(s, h, i)});
  else if (ui.mode === 'move-to') {
    const from = ui.from, max = s.cl[from].w[h];
    const go = n => { V.move(s, h, from, i, n); hidePop(); if (h === 'dique' && s.march) setMode('move-from', {spots: V.moveOrigins(s, h)}); else clearMode(); changed(); };
    if (max === 1) go(1);
    else ask(`¿Cuántos ${V.WARRIOR[h][1]} van de ${CL[from].n} a ${CL[i].n}?`, Array.from({length: max}, (x, k) => [String(k + 1), () => go(k + 1)]).reverse(), true);
  } else if (ui.mode === 'build') {
    if (h === 'dique') { V.build(s, h, i, ui.kind); clearMode(); changed(); }
    else setMode('pay', {kind: ui.kind, at: i, from: i, cards: V.payCards(s, h, CL[i].s)});
  } else if (ui.mode === 'battle') {
    const t = V.battleTargets(s, h, i);
    if (t.length === 1) fight(i, t[0]);
    else ask(`¿A quién atacás en ${CL[i].n}?`, t.map(f => [V.NAME[f], () => fight(i, f)]), true);
  } else if (ui.mode === 'walk') { V.travel(s, i); clearMode(); changed(); }
}
function fight(i, def) {
  hidePop();
  // si defiende otra persona con una trampa en la mano, decide ella
  if (V.isPerson(s, def) && V.ambushCards(s, def, i).length) { s.pending = {att: s.human, i, def}; clearMode(); save(); tick(); return; }
  const r = V.battle(s, s.human, i, def, {ambush: V.defAmbush(s, def, i, s.human)});
  clearMode(); if (r) changed();
}
$('#hand').addEventListener('click', e => {
  const b = e.target.closest('.card'); if (!b || !b.classList.contains('can')) return;
  const idx = +b.dataset.idx, h = s.human;
  if (ui.mode === 'pay') { V.build(s, h, ui.at, ui.kind, idx); clearMode(); changed(); }
  else if (ui.mode === 'craft') { V.craft(s, h, idx); clearMode(); changed(); }
  else if (ui.mode === 'extra') { V.extra(s, idx); clearMode(); changed(); }
  else if (ui.mode === 'helpcard') { V.help(s, ui.target, idx); clearMode(); changed(); }
  else if (ui.mode === 'discard') {
    V.discardIdx(s, h, idx); ui.need--;
    if (ui.need > 0) { ui.cards = s.f[h].hand.map((x, k) => k); render(); save(); }
    else { clearMode(); V.endTurn(s); if (multi()) ui.reveal = null; changed(); tick(); }
  }
});
$('#colR').addEventListener('click', e => {
  const q = e.target.closest('.qst.ok'); if (!q || !myTurn()) return;
  V.quest(s, +q.dataset.q); clearMode(); changed();
});
function chooseQuest() {
  const ok = s.quests.filter(q => V.questOk(s, q));
  if (ok.length === 1) { V.quest(s, ok[0]); changed(); return; }
  ask('¿Qué encargo cumplís?', ok.map(q => [V.QUESTS[q].n, () => { hidePop(); V.quest(s, q); changed(); }]), true);
}
function chooseHelp() {
  const t = V.helpTargets(s);
  const pick = f => { hidePop(); setMode('helpcard', {target: f, cards: V.helpCards(s)}); };
  if (t.length === 1) pick(t[0]); else ask('¿A quién ayudás?', t.map(f => [V.NAME[f], () => pick(f)]), true);
}
function endTarde() {
  clearMode();
  const d = V.noche(s);
  if (s.winner) { changed(); return; }
  if (d > 0) { changed(); setMode('discard', {need: d, cards: s.f[s.human].hand.map((x, k) => k)}); return; }
  V.endTurn(s); if (multi()) ui.reveal = null; changed(); tick();
}

/* ---------- ventanitas ---------- */
function ask(text, buttons, cancel) {
  const p = $('#pop');
  p.innerHTML = `<p>${esc(text)}</p><div class="pbtn">${buttons.map((b, k) => `<button class="act ${k === 0 ? 'primary' : ''}" data-k="${k}">${esc(b[0])}</button>`).join('')}${cancel ? '<button class="act" data-k="x">Cancelar</button>' : ''}</div>`;
  p.hidden = false;
  p.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === 'x') { hidePop(); clearMode(); return; } buttons[+b.dataset.k][1](); };
}
function hidePop() { $('#pop').hidden = true; $('#pop').onclick = null; }
const pips = n => `<span class="die">${'<i></i>'.repeat(n)}${n ? '' : '<em>0</em>'}</span>`;
function showDice(e) {
  const d = $('#dice'), C = CL[e.i];
  d.innerHTML = `${pips(e.dice[0])}${pips(e.dice[1])}<small>${esc(e.m.replace(/^Dados: \d y \d\. /, ''))}</small>`;
  d.style.left = (C.x / 10) + '%'; d.style.top = (C.y / 7) + '%';
  d.hidden = false; clearTimeout(diceTimer);
  diceTimer = setTimeout(() => { d.hidden = true; }, 2600);
}
function askAmbush() {
  const p = s.pending, cards = V.ambushCards(s, s.human, p.i);
  ask(`${multi() ? s.names[p.def] + ': ' : ''}${V.NAME[p.att]} te ataca en ${CL[p.i].n}. ¿Jugás una trampa? Hace dos golpes antes de los dados.`, [
    [`Usar ${V.card(s.f[s.human].hand[cards[0]]).n}`, () => { hidePop(); V.resolvePending(s, cards[0]); changed(); timer = setTimeout(tick, 1400); }],
    ['No usarla', () => { hidePop(); V.resolvePending(s, null); changed(); timer = setTimeout(tick, 1400); }]
  ]);
}

/* ---------- barra de turno y crónica ---------- */
function renderTurn() {
  const f = V.cur(s), ph = ['manana', 'tarde', 'noche'], names = ['Mañana', 'Tarde', 'Noche'];
  const k = ph.indexOf(s.phase);
  let acts = '';
  if (s.phase === 'tarde' && f !== 'viajera') acts = `<span class="phase">${s.march ? 'queda un movimiento' : plural(Math.max(0, s.act), 'acción', 'acciones')}</span>`;
  $('#turn').innerHTML = s.winner ? `<span class="ph cur">Ganó ${V.NAME[s.winner]}</span>` :
    `<span class="phase">Ronda ${s.round}</span><span class="fchip" style="--fc:${A.FAC[f].c}">${V.NAME[f]}${V.isPerson(s, f) ? ` (${esc(label(f))})` : ''}</span>` +
    names.map((n, j) => `<span class="ph ${j < k ? 'on' : j === k ? 'cur' : ''}">${n}</span>`).join('') + acts;
}
function hintText() {
  const h = s.human;
  if (s.winner) return `${V.NAME[s.winner]} llegó a ${V.WIN} puntos.`;
  if (s.pending) return 'Te atacan: decidí si usás tu trampa.';
  if (!h) return 'Mirá cómo juegan. Podés cambiar la velocidad arriba.';
  if (V.cur(s) !== h) return multi() ? `Juega ${V.NAME[V.cur(s)]}.` : `Juega ${V.NAME[V.cur(s)]}. Tu turno viene después.`;
  if (!shown()) return 'Esperando que la persona que sigue destape sus cartas.';
  const m = ui.mode;
  if (m === 'move-from') return s.march ? 'Podés hacer un segundo movimiento: elegí desde dónde, o terminá la marcha.' : 'Elegí el claro desde donde salen.';
  if (m === 'move-to') return `Elegí a dónde van desde ${CL[ui.from].n}. Hace falta dominar el origen o el destino.`;
  if (m === 'build') return `Elegí un claro marcado para ${V.WORD[ui.kind]}.`;
  if (m === 'pay') return `Pagá con una carta de ${V.SNAME[CL[ui.at].s]} o una luciérnaga.`;
  if (m === 'dam') return 'Elegí el tramo de río donde va el dique.';
  if (m === 'battle') return 'Elegí el claro donde atacás.';
  if (m === 'craft') return 'Elegí la carta que fabricás.';
  if (m === 'extra') return 'Elegí la luciérnaga que descartás.';
  if (m === 'walk') return 'Elegí a qué claro vecino camina la Viajera.';
  if (m === 'helpcard') return `Elegí la carta que le das a ${V.NAME[ui.target]}: de ${V.SNAME[CL[s.f.viajera.at].s]} o luciérnaga.`;
  if (m === 'discard') return `Tenés más de cinco cartas: descartá ${plural(ui.need, 'carta', 'cartas')}.`;
  if (s.phase === 'tarde') {
    if (h === 'viajera') return 'Gastá tus objetos en lo que quieras, y terminá la tarde cuando quieras.';
    return s.act > 0 ? `Te ${s.act === 1 ? 'queda una acción' : `quedan ${s.act} acciones`}. Fabricar no gasta acciones.` : 'No te quedan acciones. Podés fabricar o terminar la tarde.';
  }
  return '';
}
function renderLog() {
  const items = s.log.slice(-5);
  $('#log').innerHTML = items.map(e => `<li style="--fc:${e.f ? A.FAC[e.f].c : '#8a6a44'}">${esc(e.m)}</li>`).join('');
}

function render() {
  if (!s) return;
  $('#dyn').innerHTML = piecesSVG();
  $('#hl').innerHTML = hlSVG();
  $('#colL').innerHTML = boardHTML('dique') + boardHTML('galeria');
  $('#colR').innerHTML = boardHTML('coro') + boardHTML('viajera');
  renderTurn();
  $('#who').textContent = !s.human ? 'Mirando la partida' : s.winner ? (V.isPerson(s, s.winner) ? (multi() ? `¡Ganó ${s.names[s.winner]}!` : '¡Ganaste!') : 'Terminó la partida')
    : V.cur(s) === s.human && shown() ? (multi() ? `Turno de ${s.names[s.human]}` : 'Tu turno') : `Juega ${V.NAME[V.cur(s)]}`;
  $('#hint').textContent = hintText();
  renderLog(); renderHand(); renderActs();
  $('#bSpeed').textContent = 'Computadora: ' + SPEEDS[speed][0].toLowerCase();
}

/* ---------- el reloj de la partida ---------- */
function tick() {
  clearTimeout(timer);
  if (!s) return;
  if (s.winner) { render(); showEnd(); return; }
  if (s.pending) {
    const d = s.pending.def;
    if (multi() && ui.reveal !== d) { handoff(d, true); return; }
    s.human = d; render(); askAmbush(); return;
  }
  const f = V.cur(s);
  if (V.isPerson(s, f)) {
    if (multi() && ui.reveal !== f) { handoff(f, false); return; }
    s.human = f;
    if (s.phase === 'manana') { V.manana(s); changed(); }
    if (s.phase === 'noche') { V.endTurn(s); if (multi()) ui.reveal = null; changed(); timer = setTimeout(tick, 300); return; }
    render(); return;
  }
  if (multi() && ui.reveal) ui.reveal = null; // mientras juega la computadora, las cartas quedan tapadas
  const before = s.log.length, r = V.botStep(s);
  const battle = s.log.slice(before).some(e => e.dice);
  changed();
  const base = SPEEDS[speed][1];
  timer = setTimeout(tick, r === 'manana' ? base * .7 : r === 'fin' ? base * .4 : battle ? base + 1500 : base);
}

/* ---------- pantallas ---------- */
function modal(html, onclick) { $('#sheet').innerHTML = html; $('#modal').hidden = false; $('#sheet').onclick = onclick; }
function closeModal() { $('#modal').hidden = true; $('#sheet').onclick = null; }
const SEAT = [['persona', 'Persona'], ['compu', 'Compu'], ['fuera', 'Afuera']];
// partidas probadas con la computadora: con menos familias, algunas ganan casi siempre
const PAREJO = {'dique+galeria+coro+viajera': '', 'dique+viajera': '', 'dique+galeria+coro': ''};
const FAVORITA = {'dique+galeria': 'galeria', 'dique+coro': 'coro', 'galeria+coro': 'galeria', 'galeria+viajera': 'galeria', 'coro+viajera': 'coro',
  'dique+galeria+viajera': 'galeria', 'dique+coro+viajera': 'coro', 'galeria+coro+viajera': 'galeria'};
let cfg = null;
function defaultCfg(n) {
  return {mode: 'local', seat: Object.fromEntries(FACS.map((f, j) => [f, j < n ? 'persona' : 'compu'])),
    names: Object.fromEntries(FACS.map((f, j) => [f, `Persona ${j + 1}`]))};
}
function setupHTML() {
  const saved = load();
  const ppl = FACS.filter(f => cfg.seat[f] === 'persona'), inv = FACS.filter(f => cfg.seat[f] !== 'fuera'), key = inv.join('+');
  let note = '';
  if (inv.length < 2) note = '<p class="warn">Hacen falta al menos dos familias en el valle.</p>';
  else if (FAVORITA[key]) note = `<p class="warn">Con estas familias el valle queda desparejo: en las pruebas casi siempre gana ${V.NAME[FAVORITA[key]]}. Con las cuatro, o con Dique y Viajera, queda parejo.</p>`;
  else if (inv.length < 4) note = '<p class="okn">Con estas familias el valle queda parejo.</p>';
  const nBtn = [1, 2, 3, 4].map(n => `<button class="seg ${ppl.length === n ? 'on' : ''}" data-n="${n}">${n}</button>`).join('');
  return `<h2>El Valle de los Juncos</h2><p>Armá la partida. Las familias que no elige nadie las juega la computadora.</p>
    <div class="setup">
      <div class="srow"><b>Dónde juegan</b>
        <div class="segs"><button class="seg ${cfg.mode === 'local' ? 'on' : ''}" data-m="local">En esta pantalla</button><button class="seg ${cfg.mode === 'online' ? 'on' : ''}" data-m="online">En línea</button></div></div>
      ${cfg.mode === 'online' ? '<p class="warn">Jugar en línea, cada uno desde su compu, necesita un servidor que pase las jugadas entre pantallas. Todavía no está armado. Por ahora se juega en esta pantalla, pasándose la compu en cada turno.</p>' : ''}
      <div class="srow"><b>Cuántas personas</b><div class="segs">${nBtn}</div></div>
      <div class="seats">${FACS.map(f => `<div class="seatc ${cfg.seat[f]}" style="--fc:${A.FAC[f].c};--fl:${A.FAC[f].l}">
        <header>${A.portrait(f)}<b>${V.NAME[f]}</b></header>
        <div class="segs sm">${SEAT.map(([k, t]) => `<button class="seg ${cfg.seat[f] === k ? 'on' : ''}" data-f="${f}" data-s="${k}">${t}</button>`).join('')}</div>
        ${cfg.seat[f] === 'persona' ? `<input class="pname" data-f="${f}" maxlength="16" value="${esc(cfg.names[f])}" aria-label="Nombre de quien juega ${V.NAME[f]}">` : `<small>${cfg.seat[f] === 'compu' ? 'La juega la computadora.' : 'No está en el valle.'}</small>`}
      </div>`).join('')}</div>
      ${note}
    </div>
    <div class="pbtn"><button class="act primary" data-x="go" ${inv.length < 2 || cfg.mode === 'online' ? 'disabled' : ''}>${ppl.length ? 'Empezar' : 'Mirar la partida'}</button>${saved && !saved.winner ? `<button class="act" data-x="seguir">Seguir la partida guardada (ronda ${saved.round})</button>` : ''}<button class="act" data-x="reglas">Reglas</button></div>`;
}
function showStart() {
  if (!cfg) { try { cfg = JSON.parse(localStorage.getItem('valle-armado')); } catch (e) { cfg = null; } if (!cfg || !cfg.seat) cfg = defaultCfg(1); }
  const draw = () => { $('#sheet').innerHTML = setupHTML(); };
  modal(setupHTML(), e => {
    const t = e.target.closest('button'); if (!t || t.disabled) return;
    if (t.dataset.m) { cfg.mode = t.dataset.m; draw(); return; }
    if (t.dataset.n) { const n = +t.dataset.n; FACS.forEach((f, j) => { if (cfg.seat[f] !== 'fuera' || j < n) cfg.seat[f] = j < n ? 'persona' : 'compu'; }); draw(); return; }
    if (t.dataset.s) { cfg.seat[t.dataset.f] = t.dataset.s; draw(); return; }
    const x = t.dataset.x; if (!x) return;
    if (x === 'go') start(cfg);
    else if (x === 'seguir') { const sv = load(); s = sv; seen = s.log.length; ui = {mode: null}; closeModal(); render(); tick(); }
    else showRules(true);
  });
  $('#sheet').oninput = e => { const i = e.target.closest('.pname'); if (i) cfg.names[i.dataset.f] = i.value; };
}
function start(c) {
  clearTimeout(timer); hidePop();
  try { localStorage.setItem('valle-armado', JSON.stringify(c)); } catch (e) { /* nada */ }
  const people = FACS.filter(f => c.seat[f] === 'persona');
  s = V.nuevo({facs: FACS.filter(f => c.seat[f] !== 'fuera'), people, seed: (Math.random() * 2 ** 31) | 0});
  s.names = {}; people.forEach((f, j) => { s.names[f] = (c.names[f] || '').trim() || `Persona ${j + 1}`; });
  seen = 0; ui = {mode: null}; $('#sheet').oninput = null; closeModal(); changed(); timer = setTimeout(tick, 600);
}
// partida en una sola pantalla: se tapan las cartas y se pasa la compu
function handoff(f, attacked) {
  s.human = f; ui.reveal = null; render();
  modal(`<div class="handoff" style="--fc:${A.FAC[f].c};--fl:${A.FAC[f].l}">${A.portrait(f)}
    <h2>${attacked ? `${esc(s.names[f])}, te atacan` : `Turno de ${esc(s.names[f])}`}</h2>
    <p>${V.NAME[f]}. ${attacked ? 'Tenés una trampa para defenderte.' : 'Pasale la pantalla y que nadie más mire las cartas.'}</p>
    <div class="pbtn"><button class="act primary" data-x="ver">Ver mis cartas</button></div></div>`,
  e => { if (!e.target.closest('[data-x]')) return; ui.reveal = f; closeModal(); tick(); });
}
function showRules(back) {
  modal(`<h2>Cómo se juega</h2>
  <ul class="rules">
    <li><b>Objetivo.</b> Gana quien llega primero a ${V.WIN} puntos.</li>
    <li><b>Turnos.</b> Juegan en orden: Gremio del Dique, Las Galerías, El Coro del Juncal y La Viajera. Cada turno tiene Mañana (llegan piezas), Tarde (acciones) y Noche (puntos y robar cartas; a lo sumo cinco en la mano).</li>
    <li><b>Dominar un claro.</b> Lo domina quien tiene más guerreros y construcciones ahí. Si hay empate, no lo domina nadie. La Viajera nunca domina.</li>
    <li><b>Moverse.</b> Por un camino, saliendo o llegando a un claro que dominás. Las ranas nadan por el río sin dominar (salvo donde hay dique) y los topos pasan de túnel a túnel.</li>
    <li><b>Construir.</b> Cada claro tiene lugares. El Gremio paga con troncos donde domina; los topos cavan donde dominan y las ranas cantan donde tienen ranas, pagando una carta del palo del claro. Cada construcción suma lo que marca su casillero.</li>
    <li><b>Batallar.</b> Se tiran dos dados de 0 a 3: el atacante hace el mayor y el defensor el menor, sin pasar de sus guerreros. Quien no tiene guerreros recibe un golpe más. Los golpes sacan guerreros y después construcciones; cada construcción rota da un punto.</li>
    <li><b>Trampas.</b> Quien defiende puede jugar una trampa del palo del claro (o de luciérnaga): dos golpes antes de los dados. El atacante la anula con una trampa propia.</li>
    <li><b>Fabricar.</b> No gasta acciones. Cada taller, túnel o canto da el palo de su claro una vez por turno; la Viajera usa sus cuerdas. Los objetos dan puntos y las mejoras quedan para siempre.</li>
    <li><b>Cartas.</b> Hay cuatro palos: hoja, agua, piedra y luciérnaga. La luciérnaga vale como cualquier palo para pagar.</li>
    <li><b>La Viajera.</b> Explora ruinas (un punto y un objeto), cumple encargos en claros de su palo (suman más cada vez), ayuda dando una carta del palo de su claro (un punto) y pelea con su remo.</li>
  </ul><div class="pbtn"><button class="act primary" data-x="ok">${back ? 'Volver' : 'Entendido'}</button></div>`,
  e => { if (e.target.closest('[data-x]')) { if (back) showStart(); else closeModal(); } });
}
function showEnd() {
  if (showEnd.shown === s) return; showEnd.shown = s;
  const rank = s.facs.slice().sort((a, b) => s.f[b].score - s.f[a].score);
  const w = s.winner, wt = V.isPerson(s, w) ? (multi() ? `¡Ganó ${esc(s.names[w])}!` : '¡Ganaste!') : `Ganó ${V.NAME[w]}`;
  modal(`<h2>${wt}</h2><p>La partida terminó en la ronda ${s.round}.</p>
    <ol class="rank">${rank.map(f => `<li style="--fc:${A.FAC[f].c}">${A.portrait(f)}<b>${V.NAME[f]}${V.isPerson(s, f) && multi() ? ` · ${esc(s.names[f])}` : ''}</b><span>${s.f[f].score} puntos</span></li>`).join('')}</ol>
    <div class="pbtn"><button class="act primary" data-x="nueva">Jugar otra</button><button class="act" data-x="ver">Ver el valle</button></div>`,
  e => { const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'nueva') showStart(); else closeModal(); });
}
$('#bNew').onclick = () => { clearTimeout(timer); showStart(); };
$('#bRules').onclick = () => showRules(false);
$('#bSpeed').onclick = () => { speed = (speed + 1) % SPEEDS.length; localStorage.setItem('valle-vel', speed); if (s) render(); };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && s && !$('#sheet .handoff')) { closeModal(); if (!s.winner && !s.pending) tick(); } });

// al abrir: si hay una partida guardada a medias, sigue sola; si no, se elige facción
const saved = load();
if (saved && !saved.winner) { s = saved; seen = s.log.length; render(); tick(); }
else { s = V.nuevo({human: 'dique', seed: 7}); s.names = {}; render(); showStart(); }
window.__valle = () => s;
})();
