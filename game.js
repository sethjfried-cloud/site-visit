{
const $ = id => document.getElementById(id);
const world = $('world'), sky = $('snow'), g = world.getContext('2d'), s = sky.getContext('2d');
const panel = $('panel'), enter = $('enter'), still = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)').matches;
const stops = CONTENT.stops, WORLD = 1480, XS = [340, 640, 950, 1260];
const C = { bg:'#181818', far:'#1e1e1e', mid:'#232323', wall:'#3a3a3a', side:'#2c2c2c', edge:'#505050', dark:'#1b1b1b',
  snow:'#d8d6cf', shade:'#9b9a95', earth:'#262626', lamp:'#f3e3b8', red:'#c8484a' };
const lit = stops.map(() => false);
const me = { x: 70, y: 0, vx: 0, vy: 0, dir: 1, step: 0, goal: null };
const keys = new Set(), puffs = [];
let live = false, held = false, S = 4, W = 0, H = 0, G = 0, vw = 0, vh = 0, cam = 0, near = -2, tick = 0;
let press = null; // where a finger or mouse button is held down, or a held arrow
const ptr = { x: -999, y: -999, vx: 0, vy: 0 };
const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

// --- Surfaces that catch snow: the ground plus every roof. top(c) is height above ground.
const ground = { a: 0, b: WORLD, top: () => 0, max: 9, h: new Float32Array(WORLD).map((_, i) => 3 + Math.sin(i / 19) + Math.sin(i / 7) * .6) };
const roof = (i, l, w, top, max = 5) => ({ a: XS[i] + l, b: XS[i] + l + w, top: typeof top === 'function' ? top : () => top, max, h: new Float32Array(w).fill(1.6) });
const roofs = [
  roof(0, -40, 80, 42), roof(1, -52, 104, 48), roof(2, -30, 60, 88),
  roof(3, -36, 72, c => 30 + Math.floor(24 * (1 - Math.abs(c - 35.5) / 36)), 3),
];
const surfaces = [...roofs, ground];

// --- Snow lives on a coarse grid at full resolution, like dots on a lattice.
const CELL = 8;
let flakes = [];
function resize() {
  vw = innerWidth; vh = innerHeight;
  S = Math.max(2, Math.min(5, Math.round(vh / 230)));
  W = Math.ceil(vw / S); H = Math.ceil(vh / S); G = Math.round(H * .76);
  world.width = W; world.height = H;
  world.style.width = W * S + 'px'; world.style.height = H * S + 'px';
  const d = Math.min(devicePixelRatio || 1, 2);
  sky.width = vw * d; sky.height = vh * d; s.setTransform(d, 0, 0, d, 0, 0);
  flakes = Array.from({ length: Math.min(420, Math.round(vw * vh / 4200)) }, () => {
    const big = Math.random() < .28;
    return { x: Math.random() * vw, y: Math.random() * vh, vx: 0, vy: 0, big, z: big ? 1 : .35 + Math.random() * .4, fall: big ? .55 + Math.random() * .3 : .22 + Math.random() * .25, stick: 0 };
  });
  cam = camTo();
}
const camTo = () => Math.max(0, Math.min(Math.max(0, WORLD - W), me.x - W / 2));

function moveSnow(dcam) {
  const box = panel.open ? panel.getBoundingClientRect() : null;
  for (const f of flakes) {
    f.x -= dcam * S * f.z;
    if (f.stick) { f.stick--; if (!f.stick || !box) { f.stick = 0; f.y = -4; f.x = Math.random() * vw; } continue; }
    const dx = f.x - ptr.x, dy = f.y - ptr.y, q = dx * dx + dy * dy;
    if (q < 12000) { const k = (1 - q / 12000) * .35; f.vx += ptr.vx * k * .12 + dx * k * .02; f.vy += ptr.vy * k * .12 + dy * k * .02; }
    f.vx *= .95; f.vy *= .95;
    const old = f.y;
    f.x += f.vx + Math.sin((tick + f.fall * 900) / 90) * .15 - .12;
    f.y += f.fall + f.vy;
    if (box && old <= box.top && f.y >= box.top && f.x > box.left + 14 && f.x < box.right - 14) { f.y = box.top - 2; f.stick = 500; continue; }
    if (f.big) {
      const c = Math.floor(f.x / S + cam);
      for (const p of surfaces) {
        if (c < p.a || c >= p.b) continue;
        const i = c - p.a, y = (G - p.top(i) - p.h[i]) * S;
        if (old <= y && f.y >= y) { for (let k = -1; k < 2; k++) if (p.h[i + k] < p.max) p.h[i + k] += k ? .25 : .5; f.y = vh + 9; break; }
      }
    }
    if (f.y > vh || f.y < -40) { f.y = -4; f.x = Math.random() * vw; f.vx = f.vy = 0; }
    if (f.x < 0) f.x += vw; if (f.x > vw) f.x -= vw;
  }
}
function brush(x, y, r, power) {
  const c0 = Math.floor(x / S + cam);
  for (const p of surfaces) for (let c = c0 - r; c <= c0 + r; c++) {
    if (c < p.a || c >= p.b) continue;
    const i = c - p.a;
    if (Math.abs(y / S - (G - p.top(i) - p.h[i])) > r || p.h[i] < 1) continue;
    p.h[i] = Math.max(.6, p.h[i] - power);
    if (Math.random() < .25) puff(c, G - p.top(i) - p.h[i], ptr.vx * .06);
  }
}
const puff = (x, y, vx = 0) => { if (puffs.length < 160) puffs.push({ x, y, vx: vx + (Math.random() - .5) * .9, vy: -Math.random() * 1.1 - .2, n: 26 }); };

// --- Drawing
const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const PAL = { h:'#e9e4d8', b:'#bdb8ab', f:'#c99a78', e:'#181818', r:'#c8484a', R:'#9c3739', c:'#6d7c8c', d:'#56636f', p:'#3f4750', k:'#8c6c50', y:'#f3e3b8', g:'#8d8b86', G:'#6d6b67' };
const BODY = ['....hh.....','...bbbb....','..hhhhhh...','..hhhhhh...','..bbbbbb...','..ffefe....','..fffff....','.rrrrrrr...','rrcccccR...','R.ccccccd..','..ccccccd..','..cccccckk.','..ddddddkkk'];
const LEGS = [['..pp..pp...','..kk..kk...'], ['...pppp....','..kk..kk...'], ['....pp.....','....kkk....']];
function sprite(rows, x, y, flip, swap) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { let k = r[i]; if (k === '.') continue; if (swap && swap[k]) k = swap[k]; R(PAL[k], x + (flip ? r.length - 1 - i : i), y + j, 1, 1); } });
}
function windows(on, x, y, cols, rows, gx, gy, w, h) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const X = x + i * gx, Y = y + j * gy; R(on ? C.lamp : C.dark, X, Y, w, h); if (on) R('#d3bd87', X, Y + h - 1, w, 1); }
}
function block(x, w, h) { R(C.wall, x, G - h, w, h); R(C.side, x + w - 12, G - h, 12, h); R(C.edge, x, G - h, 1, h); }
function door(on, x, h = 18) { R(on ? '#d3bd87' : C.dark, x, G - h, 11, h); R(C.edge, x - 1, G - h - 1, 13, 1); }
const draw = [
  (x, on) => { block(x - 40, 80, 42); R(C.dark, x - 13, G - 42, 26, 11); R(C.red, x - 1, G - 41, 3, 9); R(C.red, x - 4, G - 38, 9, 3);
    windows(on, x - 32, G - 27, 2, 1, 13, 0, 9, 10); windows(on, x + 14, G - 27, 1, 1, 0, 0, 9, 10); door(on, x - 5); },
  (x, on) => { block(x - 52, 104, 48); for (let i = 0; i < 9; i++) R(C.edge, x - 48 + i * 11, G - 46, 1, 8);
    for (const d of [-44, -2]) { R(on ? C.lamp : C.dark, x + d, G - 28, 30, 28); for (let j = 0; j < 7; j++) R(on ? '#d3bd87' : '#262626', x + d, G - 28 + j * 4, 30, 1); }
    R('#6b5745', x + 55, G - 10, 13, 10); R('#806a55', x + 55, G - 10, 13, 2); R('#6b5745', x + 58, G - 19, 9, 9); R('#806a55', x + 58, G - 19, 9, 2); },
  (x, on) => { block(x - 30, 60, 88); R(C.edge, x + 8, G - 104, 1, 16); if (on || tick % 90 < 45) R(C.red, x + 8, G - 105, 1, 2); windows(on, x - 24, G - 80, 4, 5, 10, 11, 6, 6); door(on, x - 11, 16); },
  (x, on) => { R(C.side, x + 14, G - 60, 8, 20); for (let i = 0; i < 72; i++) { const t = roofs[3].top(i); R(i > 50 ? '#40352c' : '#4d4035', x - 36 + i, G - t, 1, t - 24); }
    R('#5b4b3d', x - 30, G - 30, 60, 30); R('#453a30', x + 18, G - 30, 12, 30); for (let j = 0; j < 5; j++) R('#483b30', x - 30, G - 26 + j * 6, 60, 1);
    windows(on, x - 23, G - 21, 1, 1, 0, 0, 11, 10); door(on, x - 2);
    if (on) for (let i = 0; i < 5; i++) { const t = (tick / 5 + i * 9) % 45; R('#5a5a5a', x + 16 + Math.sin(t / 7 + i) * 3, G - 63 - t, 2, 2); } },
];
function hills(col, k, base, amp, seed) {
  g.fillStyle = col;
  for (let x = 0; x < W; x++) { const u = x + Math.floor(cam * k) + seed; const y = base + Math.sin(u / 61) * amp + Math.sin(u / 23) * amp * .3; g.fillRect(x, Math.round(G - y), 1, Math.ceil(y)); }
}
function pine(x, h, col) { for (let j = 0; j < h; j++) { const w = 1 + Math.floor((j % 7) * .8 + j * .28); R(col, x - w, G - h - 3 + j, w * 2 + 1, 1); } R(col, x, G - 4, 1, 4); }
function render() {
  R(C.bg, 0, 0, W, H);
  hills(C.far, .15, 42, 14, 40);
  hills(C.mid, .35, 20, 9, 300);
  for (let i = 0; i < 34; i++) { const x = i * 47 + rnd(i) * 30 - Math.round(cam * .6); if (x > -20 && x < W + 20) pine(Math.round(x), 18 + Math.floor(rnd(i + 9) * 20), '#292929'); }
  const X = x => Math.round(x - cam);
  XS.forEach((x, i) => draw[i](X(x), lit[i]));
  R('#6b5745', X(34), G - 20, 2, 20); R('#806a55', X(26), G - 24, 22, 8); R(C.snow, X(26), G - 25, 22, 1); R(C.lamp, X(40), G - 21, 4, 1); R(C.lamp, X(42), G - 22, 1, 3);
  for (const p of roofs) for (let i = 0; i < p.h.length; i++) { const n = Math.round(p.h[i]); if (n > 0) { const y = G - p.top(i) - n; R(C.snow, p.a + i - Math.floor(cam), y, 1, n); } }
  R(C.earth, 0, G, W, H - G);
  XS.forEach((x, i) => {
    const nx = X(x) + (i === 1 ? 38 : 18), gh = Math.round(ground.h[x + 20]);
    sprite([...BODY.map(r => r.replace(/k/g, '.')), ...LEGS[0]], nx, G - 14 - gh, true, { r: 'g', R: 'G', c: 'G', d: 'G', h: 'G', b: 'G' });
    if (!lit[i]) { const b = still.matches ? 0 : Math.round(Math.sin(tick / 14)); R(C.red, nx + 5, G - 27 - gh + b, 2, 5); R(C.red, nx + 5, G - 21 - gh + b, 2, 2); }
  });
  const c = Math.floor(cam);
  for (let x = 0; x < W; x++) {
    const n = Math.round(ground.h[x + c] || 3), glow = XS.some((v, i) => lit[i] && Math.abs(x + c - v) < 58);
    R(glow ? C.lamp : C.snow, x, G - n, 1, 1); R(glow ? '#cdbf98' : C.shade, x, G - n + 1, 1, n + 1);
    R('#555', x, G + 2, 1, 1 + ((x + c) % 3 === 0 ? 2 : 0)); if ((x + c) % 5 === 0) R('#3a3a3a', x, G + 6 + Math.floor(rnd(x + c) * 26), 1, 1);
  }
  const f = me.y > 0 ? 2 : Math.abs(me.vx) > .1 ? Math.floor(me.step / 7) % 3 : 0;
  sprite([...BODY, ...LEGS[f]], X(me.x) - 5, G - 14 - me.y - Math.round(ground.h[Math.floor(me.x)] * .5), me.dir < 0);
  for (const p of puffs) R(C.snow, p.x - cam, p.y, 1, 1);
  s.clearRect(0, 0, vw, vh);
  for (const q of flakes) { const d = q.big ? 3 : 1.6; s.fillStyle = q.big ? '#a3a3a0' : '#7a7a78'; s.fillRect(Math.round(q.x / CELL) * CELL, q.stick ? q.y - 1 : Math.round(q.y / CELL) * CELL, d, d); }
}

// --- Walking
function update() {
  tick++;
  let want = 0;
  if (!panel.open && !held) {
    want = (keys.has('ArrowRight') || keys.has('KeyD')) - (keys.has('ArrowLeft') || keys.has('KeyA'));
    if (press) { const d = press.dir ? press.dir * 99 : press.x / S + cam - me.x; if (Math.abs(d) > 4) want = Math.sign(d); }
    if (want) me.goal = null;
    else if (me.goal !== null) { const d = me.goal - me.x; if (Math.abs(d) < 2) me.goal = null; else want = Math.sign(d) * (Math.abs(d) > 200 ? 2.4 : 1); }
  }
  me.vx += (want * 1.35 - me.vx) * .2;
  me.x = Math.max(12, Math.min(WORLD - 20, me.x + me.vx));
  if (want) me.dir = Math.sign(want);
  if (Math.abs(me.vx) > .1) me.step++;
  if (me.y > 0 || me.vy > 0) { me.y += me.vy; me.vy -= .17; if (me.y <= 0) { me.y = me.vy = 0; for (let i = 0; i < 14; i++) puff(me.x + i - 7, G - 4); } }
  if (!me.y && Math.abs(me.vx) > .3) for (let c = -2; c < 3; c++) { const i = Math.floor(me.x) + c; if (ground.h[i] > 1.4) { ground.h[i] -= .35; if (Math.random() < .12) puff(i, G - 3, -me.vx * .3); } }
  for (let i = puffs.length; i--;) { const p = puffs[i]; p.x += p.vx; p.y += p.vy; p.vy += .07; if (!--p.n) puffs.splice(i, 1); }
  const old = cam; cam += (camTo() - cam) * .12; if (Math.abs(camTo() - cam) < .05) cam = camTo();
  if (!still.matches) moveSnow(cam - old); else for (const f of flakes) { f.x = ((f.x - (cam - old) * S * f.z) % vw + vw) % vw; }
  ptr.vx *= .8; ptr.vy *= .8;
  const n = XS.findIndex(x => Math.abs(me.x - x) < 62);
  if (n !== near) { near = n; caption(); }
}
let last = 0, acc = 0;
function frame(t) { acc += Math.min(60, t - last); last = t; while (acc > 16.6) { update(); acc -= 16.6; } render(); requestAnimationFrame(frame); }

function caption() {
  const at = stops[near], c = at || (lit.every(Boolean) ? CONTENT.outro : CONTENT.intro);
  if (at || me.x < 200 || c === CONTENT.outro) { $('say').querySelector('h1').textContent = c.name; $('say').querySelector('p').textContent = at && lit[near] ? at.skill + ', done.' : (touch && c.touch) || c.line; }
  $('resume').className = lit[stops.length - 1] ? '' : 'quiet';
  enter.hidden = !at; enter.textContent = at && lit[near] ? 'Look again' : 'Go in';
  [...$('stops').children].forEach((b, i) => { b.classList.toggle('lit', lit[i]); i === near ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
}

// --- Panels
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const btn = (text, onclick, cls = '') => el('button', { type: 'button', textContent: text, onclick, className: cls });
const rows = r => el('dl', {}, ...r.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))));
const close = () => panel.close();
function show(title, ...kids) { panel.className = ''; panel.replaceChildren(el('h2', { id: 'ptitle', textContent: title, tabIndex: -1 }), ...kids); if (!panel.open) panel.showModal(); panel.scrollTop = 0; $('ptitle').focus({ preventScroll: true }); $('ptitle').style.outline = 'none'; }
function win(i) {
  const st = stops[i], first = !lit[i]; lit[i] = true; caption();
  // Let the visitor see the lights come on before the story card covers them.
  if (first) { close(); held = true; setTimeout(() => { held = false; story(st, i); }, 1300); } else story(st, i);
}
function story(st, i) {
  show(st.skill, el('p', { textContent: st.win }), el('section', {}, el('h3', { textContent: st.story.title }), rows(st.story.rows)),
    el('div', { className: 'row' }, btn('Next stop', () => { close(); me.goal = XS[i + 1]; }, 'go'), btn('Play again', () => play[st.kind](st, i))));
}
const foot = (i, ...b) => el('div', { className: 'row' }, ...b, btn('Skip the puzzle', () => win(i)), btn('Step outside', close));
const play = {
  discover(st, i) {
    let left = st.asks;
    const note = el('p', { className: 'note', textContent: 'Two questions left.' });
    note.setAttribute('role', 'status');
    const list = el('div', { className: 'list' });
    const choose = () => list.replaceChildren(...st.options.map(([t, r]) => btn(t, e => { if (r === true) return win(i); note.textContent = r; e.currentTarget.disabled = true; })));
    list.append(...st.questions.map(([q, a]) => btn(q, e => {
      if (!left) return; left--; e.currentTarget.disabled = true; note.textContent = a;
      if (!left) { [...list.children].forEach(b => b.disabled = true); const go = btn('Decide what to build', () => { note.textContent = 'What do you build?'; choose(); go.remove(); }, 'go'); f.prepend(go); go.focus(); }
    })));
    const f = foot(i);
    show(st.name, el('p', { textContent: st.brief }), list, note, f);
  },
  order(st, i) {
    let n = 0;
    const note = el('p', { className: 'note' }); note.setAttribute('role', 'status');
    show(st.name, el('p', { textContent: st.brief }), el('div', { className: 'list' }, ...st.shuffle.map(k => btn(st.steps[k][0], e => {
      const b = e.currentTarget; if (b.classList.contains('done')) return;
      if (k !== n) { note.textContent = st.steps[n][1]; return; }
      b.classList.add('done'); b.textContent = `${++n}. ${st.steps[k][0]}`; note.textContent = '';
      if (n === st.steps.length) win(i);
    }))), note, foot(i));
  },
  evals(st, i) {
    const flags = st.cases.map(() => false), note = el('p', { className: 'note' }); note.setAttribute('role', 'status');
    show(st.name, el('p', { textContent: st.brief }), el('div', { className: 'list' }, ...st.cases.map(([a, src], k) => {
      const b = btn('', () => { flags[k] = !flags[k]; b.setAttribute('aria-pressed', flags[k]); note.textContent = ''; });
      b.setAttribute('aria-pressed', 'false'); b.append(a, el('small', { textContent: 'Source: ' + src })); return b;
    })), note, foot(i, btn('Check my flags', () => {
      const missed = st.cases.filter((c, k) => c[2] && !flags[k]).length, extra = st.cases.filter((c, k) => !c[2] && flags[k]).length;
      if (!missed && !extra) return win(i);
      note.textContent = missed ? 'A bad answer would still ship. Check each one against its source.' : 'You flagged an answer that its source supports.';
    }, 'go')));
  },
  scope(st, i) {
    const out = el('div'); out.setAttribute('aria-live', 'polite');
    const list = el('div', { className: 'list' }, ...st.samples.map(([t, r]) => btn(t, e => { pick(e.currentTarget); out.replaceChildren(rows(r)); lit[i] = true; caption(); })));
    const pick = on => [...list.children].forEach(b => b.classList.toggle('done', b === on));
    show(st.name, el('p', { textContent: live ? st.live.brief : st.brief }), ...(live ? [ask(st, i, () => pick(null), out)] : []), list,
      out, el('p', { textContent: live ? st.live.note : st.note }), el('div', { className: 'row' }, btn('See the resume', resume, 'go'), btn('Step outside', close)));
  },
};
// The live agent: a problem goes in, then either one follow-up question or a plan comes back.
function ask(st, i, clear, out) {
  const label = el('label', { htmlFor: 'problem', textContent: 'What’s stuck?' });
  const box = el('textarea', { id: 'problem', rows: 3, maxLength: 600, required: true, minLength: 8, placeholder: st.live.placeholder });
  const go = el('button', { className: 'go', textContent: 'Scope it' }), skip = btn('Skip the question', () => submit(''));
  const note = el('p', { className: 'note' }); note.setAttribute('role', 'status');
  const buttons = el('div', { className: 'row' }, go), form = el('form', {}, label, box, buttons, note);
  let first = null, busy = false;
  const reset = () => { first = null; label.textContent = 'What’s stuck?'; box.placeholder = st.live.placeholder; box.maxLength = 600; box.minLength = 8; go.textContent = 'Scope it'; skip.remove(); };
  async function submit(words) {
    if (busy) return;
    busy = go.disabled = skip.disabled = true; clear(); out.replaceChildren(); note.textContent = 'Working out where to start…';
    const body = first ? { ...first, answer: words } : { problem: words };
    let r = {}, status = 0;
    try { const q = await fetch('api/scope', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); status = q.status; r = await q.json(); } catch { /* shown below */ }
    busy = go.disabled = skip.disabled = false;
    if (!form.isConnected) return;
    note.textContent = '';
    if (r.question && !first) {
      first = { problem: words, question: r.question };
      label.textContent = r.question; box.value = ''; box.placeholder = ''; box.maxLength = 400; box.minLength = 0; go.textContent = 'Answer'; buttons.append(skip); box.focus();
    } else if (r.plan) {
      const p = r.plan, match = stops.find(x => x.story && x.id === p.project);
      out.replaceChildren(rows([['Ask first', p.ask], ['Build', p.build], ['Risk', p.risk], ['Prove it', p.prove], ['First week', p.week]]),
        ...(match ? [el('section', {}, el('h3', { textContent: 'Seth’s closest project: ' + match.story.title }), rows(match.story.rows.slice(1)))] : []));
      box.value = body.problem; reset(); lit[i] = true; caption(); out.scrollIntoView({ block: 'nearest' });
    } else if (r.question) { box.value = ''; reset(); note.textContent = r.question; }
    else note.textContent = status === 429 ? st.live.busy : st.live.down;
  }
  form.onsubmit = e => { e.preventDefault(); submit(box.value.trim()); };
  return form;
}
function resume() {
  const r = CONTENT.resume;
  show(r.name, el('p', { className: 'lead', textContent: r.line }), el('p', {}, r.place + '  |  ', el('a', { textContent: r.link[0], href: r.link[1], target: '_blank', rel: 'noopener' })),
    el('ul', { className: 'stats' }, ...r.stats.map(([n, what]) => el('li', {}, el('b', { textContent: n }), what))),
    ...[['Experience', r.jobs], ['Education', r.school]].map(([title, list]) => el('section', {}, el('h3', { textContent: title }),
      ...list.map(([role, org, when, hook, points]) => el('article', {}, el('header', {}, el('h4', {}, role, el('span', { textContent: org })), el('time', { textContent: when })),
        el('p', { className: 'hook', textContent: hook }), el('ul', {}, ...points.map(p => el('li', { textContent: p }))))))),
    el('section', {}, el('h3', { textContent: 'Tools' }), el('p', { textContent: r.skills })), el('div', { className: 'row' }, btn('Close', close)));
  panel.className = 'paper';
}

// --- Input
const visit = () => { if (near >= 0 && !held) { keys.clear(); press = null; me.goal = null; play[stops[near].kind](stops[near], near); } };
enter.onclick = visit; $('resume').onclick = () => { if (!held) resume(); };
$('stops').append(...stops.map((x, i) => { const b = btn('', () => { me.goal = XS[i]; }); b.append(el('i'), x.name.replace(/^The (.)/, (_, c) => c.toUpperCase())); return b; }));
addEventListener('keydown', e => {
  if (panel.open) return;
  const onBtn = e.target.closest?.('button');
  if (e.code === 'Enter' && !onBtn) { e.preventDefault(); visit(); }
  if ((e.code === 'Space' && !onBtn) || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (!me.y) { me.vy = 2.5; } }
  if (!e.metaKey && !e.ctrlKey) keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); press = null; });
addEventListener('pointermove', e => {
  ptr.vx = e.clientX - ptr.x; ptr.vy = e.clientY - ptr.y; if (Math.abs(ptr.vx) > 300) ptr.vx = ptr.vy = 0;
  ptr.x = e.clientX; ptr.y = e.clientY;
  if (!panel.open) { brush(ptr.x, ptr.y, 5, Math.min(2, Math.hypot(ptr.vx, ptr.vy) / 12)); }
  if (press && !press.dir) press.x = e.clientX;
});
// Hold to keep walking that way; a quick tap walks to the spot.
world.addEventListener('pointerdown', e => { press = { x: e.clientX, at: e.timeStamp }; });
for (const [id, dir] of [['left', -1], ['right', 1]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); press = { dir }; });
addEventListener('pointerup', e => { if (press && !press.dir && e.timeStamp - press.at < 250) me.goal = press.x / S + cam; press = null; });
addEventListener('pointercancel', () => { press = null; });
// Stop phones treating a long press as "select" or "open menu".
for (const x of [world, $('left'), $('right')]) { x.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); x.addEventListener('contextmenu', e => e.preventDefault()); }
addEventListener('resize', resize);
function start(d) {
  (d?.lit || []).forEach((v, i) => { lit[i] = !!v; }); if (d?.x) me.x = d.x;
  resize(); caption(); requestAnimationFrame(t => { last = t; frame(t); });
}
// Without the API (offline, no key, or opened as a file) the last stop shows its written samples.
fetch('api/scope').then(r => r.json()).then(r => { live = r.live === true; if (live) document.querySelector('header span').style.visibility = 'hidden'; }).catch(() => {});
const hot = window.claude?.hot;
hot?.snapshot(() => ({ lit, x: me.x }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
