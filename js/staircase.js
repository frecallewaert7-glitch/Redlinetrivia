/* Staircase: a daily trivia climb. Step k needs an answer of k letters or digits.
   Each step has 30 seconds and is worth up to 1,000 points: faster answers score more.
   Data: data/staircase.json. Progress and stats stay in this browser (localStorage, prefix rlstair1:). */
(function () {
  'use strict';
  const CFG = window.ST_CONFIG || {};
  const TZ = CFG.RESET_TZ || 'Europe/Brussels';
  const KEY = 'rlstair1:';
  const STEPS = 8, MAXT = 30, FULL = 5; // seconds per step; answers within FULL seconds score the full 1,000
  const $ = s => document.querySelector(s);
  const card = $('#card'), sceneSteps = $('#steps'), man = $('#man'), fx = $('#fx'), sceneBox = $('.scene');
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const fmt = v => Math.round(v).toLocaleString('en-US');
  // 1,000 within 5 s, then down in a straight line to 300 at 30 s; hint or second guess halves it
  const pointsFor = (sec, v) => v === 'broken' ? 0 : Math.round((sec <= FULL ? 1000 : Math.max(300, 1000 - (sec - FULL) * 700 / (MAXT - FULL))) / (v === 'half' ? 2 : 1) / 10) * 10;

  // ---------- storage ----------
  const params = new URLSearchParams(location.search);
  const PREVIEW = /^\d+$/.test(params.get('preview') || '') ? +params.get('preview') : 0; // ?preview=3 plays puzzle 3 without saving
  const S = {
    get(k, d) { if (PREVIEW) return d; try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { if (PREVIEW) return; try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  // ---------- dates (Belgian midnight) ----------
  const ymd = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
  const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  function msToMidnight() {
    const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(x => { p[x.type] = +x.value; });
    return 864e5 - ((p.hour * 60 + p.minute) * 60 + p.second) * 1000;
  }
  const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

  // ---------- scene ----------
  const X = i => 20 + i * 40, TOPY = i => 250 - i * 24;
  const foot = i => i >= STEPS ? [352, 58] : [X(i) + 20, TOPY(i)];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const stepEls = [];
  function buildScene() {
    const stars = $('#stars');
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 34; i++) { const x = rnd() * 340, y = 6 + rnd() * (220 - x * 0.45); el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (0.5 + rnd()).toFixed(2), opacity: (0.15 + rnd() * 0.5).toFixed(2), class: i % 5 ? '' : 'tw' }, stars); }
    for (let i = 0; i < STEPS; i++) {
      const x = X(i), y = TOPY(i), h = 290 - y;
      const g = el('g', { class: 'step' }, sceneSteps);
      el('rect', { class: 'gap', x: x + 1, y: y + 1, width: 38, height: h - 2 }, g);
      const f = el('g', { class: 'fall' }, g);
      el('rect', { class: 'body', x, y, width: 40, height: h }, f);
      el('rect', { x: x + 1, y: y + 6, width: 2.5, height: h - 7, fill: '#fff', opacity: 0.07 }, f);
      for (let ly = y + 30; ly < 286; ly += 24) el('rect', { x: x + 1, y: ly, width: 38, height: 1, fill: '#0d0a1c', opacity: 0.35 }, f);
      el('rect', { class: 'cap', x, y, width: 40, height: 6 }, f);
      el('path', { class: 'crack', d: `M${x + 8} ${y + 6}l7 9-5 7 9 8-4 9 7 10` }, f);
      el('rect', { class: 'glow', x: x + 1.5, y: y + 1.5, width: 37, height: h - 3, rx: 2 }, f);
      const t = el('text', { class: 'num', x: x + 20, y: y + 24 }, f); t.textContent = i + 1;
      stepEls.push(g);
    }
    const bun = $('#bunting'), q = t => [(1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * 200 + t * t * 393, (1 - t) * (1 - t) * 112 + 2 * (1 - t) * t * 70 + t * t * 22];
    el('path', { d: 'M0 112Q200 70 393 22', fill: 'none', stroke: '#c9c2ea', 'stroke-width': 1, opacity: 0.5 }, bun);
    for (let k = 1; k < 20; k++) { const [a, b] = q(k / 20), [c, d] = q((k + 0.45) / 20); el('path', { d: `M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}L${((a + c) / 2).toFixed(1)} ${((b + d) / 2 + 9).toFixed(1)}z`, fill: ['#ff3b3b', '#fff', '#ffd23f'][k % 3], opacity: 0.85 }, bun); }
    const city = $('#city'); let cx = -4;
    while (cx < 400) {
      const w = 16 + Math.floor(rnd() * 20), h = 34 + Math.floor(rnd() * 80), y = 290 - h;
      el('rect', { x: cx, y, width: w, height: h, fill: rnd() > 0.5 ? '#1a1436' : '#16112e' }, city);
      if (rnd() > 0.6) el('rect', { x: cx + w / 2 - 0.75, y: y - 8, width: 1.5, height: 8, fill: '#1a1436' }, city);
      for (let wy = y + 6; wy < 284; wy += 8) for (let wx = cx + 4; wx < cx + w - 4; wx += 6) if (rnd() > 0.72) el('rect', { x: wx, y: wy, width: 2.4, height: 3.2, fill: rnd() > 0.25 ? '#ffd23f' : '#ff9b3d', opacity: (0.25 + rnd() * 0.45).toFixed(2), class: rnd() > 0.93 ? 'blink' : '' }, city);
      cx += w + 2;
    }
  }
  const anims = [];
  const track = a => { anims.push(a); a.addEventListener('finish', () => { const k = anims.indexOf(a); if (k > -1) anims.splice(k, 1); }); return a; };
  const skipAnims = () => anims.slice().forEach(a => { try { a.finish(); } catch (e) { /* */ } });
  const placeMan = (i, pose) => { const [x, y] = foot(i); man.style.transform = `translate(${x}px,${y}px)`; man.dataset.pose = pose || (i >= STEPS ? 'cheer' : 'stand'); };
  const later = (ms, fn) => setTimeout(fn, calm ? 0 : ms);
  function puff(x, y, n, col) { // little dust clouds
    if (calm) return;
    for (let k = 0; k < n; k++) {
      const c = el('circle', { cx: x, cy: y - 2, r: 3, fill: col || '#c9c2ea', opacity: 0.6 }, fx), dx = (k - (n - 1) / 2) * 9;
      track(c.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0.7 }, { transform: `translate(${dx}px,${-4 - (k % 2) * 4}px) scale(2.2)`, opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }))
        .addEventListener('finish', () => c.remove());
    }
  }
  function hop(from, to, big) {
    const [x0, y0] = foot(from), [x1, y1] = foot(to), end = to >= STEPS ? 'cheer' : 'stand';
    if (calm || !man.animate) return placeMan(to, end);
    const top = Math.min(y0, y1) - (big ? 50 : 26), mx = (x0 + x1) / 2, dur = big ? 900 : 640, delay = big ? 160 : 0;
    const T = (x, y, sx, sy) => `translate(${x}px,${y}px) scale(${sx},${sy})`;
    track(man.animate([
      { transform: T(x0, y0, 1, 1) },
      { transform: T(x0, y0, 1.18, 0.78), offset: 0.16, easing: 'cubic-bezier(.2,.8,.4,1)' }, // crouch
      { transform: T(mx, top, 0.9, 1.14), offset: 0.55, easing: 'cubic-bezier(.6,0,.8,.5)' }, // stretch at the top of the arc
      { transform: T(x1, y1, 1.2, 0.76), offset: 0.86, easing: 'ease-out' },                // squash on landing
      { transform: T(x1, y1, 1, 1) }], { duration: dur, delay, fill: 'backwards' }));
    placeMan(to, 'stand');
    later(delay + dur * 0.16, () => { man.dataset.pose = 'jump'; });
    later(delay + dur * 0.84, () => { man.dataset.pose = end; puff(x1, y1, 3); });
  }
  function flash(i, col) {
    if (calm) return;
    const r = el('rect', { x: X(i), y: TOPY(i) - 2, width: 40, height: 12, fill: col, rx: 2 }, fx);
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = '50% 100%';
    track(r.animate([{ opacity: 0.95, transform: 'scaleY(1)' }, { opacity: 0, transform: 'scaleY(2.4)' }], { duration: 520, easing: 'ease-out', fill: 'forwards' }))
      .addEventListener('finish', () => r.remove());
  }
  function popup(i, text, col) {
    const t = el('text', { x: X(i) + 20, y: TOPY(i) - 46, class: 'pop', fill: col }, fx); t.textContent = text;
    if (calm) { setTimeout(() => t.remove(), 1200); return; }
    t.style.transformBox = 'fill-box'; t.style.transformOrigin = '50% 50%';
    track(t.animate([{ transform: 'translateY(16px) scale(.6)', opacity: 0 }, { transform: 'translateY(0) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-4px) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-18px)', opacity: 0 }],
      { duration: 1300, easing: 'ease-out', fill: 'forwards' })).addEventListener('finish', () => t.remove());
  }
  function crumble(i) {
    const g = stepEls[i], x = X(i), y = TOPY(i); g.classList.remove('cur'); g.classList.add('cracking');
    if (calm || !g.animate) { g.classList.add('gone'); return; }
    const f = g.querySelector('.fall');
    track(f.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-2px,0)' }, { transform: 'translate(2px,1px)' }, { transform: 'translate(-2px,0)' }, { transform: 'translate(1px,1px)' }], { duration: 180 }));
    track(sceneBox.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,2px)' }, { transform: 'translate(4px,-2px)' }, { transform: 'translate(-3px,1px)' }, { transform: 'translate(0,0)' }], { duration: 320, delay: 170 }));
    later(170, () => {
      f.style.opacity = '0';
      // the step splits into three chunks that tumble away
      [[0, -14, -26], [13, 4, 18], [26, 16, 38]].forEach(([dx, sx, rot], k) => {
        const c = el('g', {}, fx);
        el('rect', { x: x + dx, y, width: 14, height: 22, fill: '#2b2350', stroke: '#0d0a1c', 'stroke-width': 1.5 }, c);
        el('rect', { x: x + dx, y, width: 14, height: 5, fill: k === 1 ? '#fff' : '#ff3b3b' }, c);
        c.style.transformBox = 'fill-box'; c.style.transformOrigin = '50% 50%';
        track(c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${sx}px,${150 + k * 20}px) rotate(${rot * 3}deg)`, opacity: 0.2 }],
          { duration: 820 + k * 90, easing: 'cubic-bezier(.45,0,.9,.55)', fill: 'forwards' })).addEventListener('finish', () => c.remove());
      });
      for (let k = 0; k < 7; k++) {
        const r = el('rect', { x: x + 4 + k * 5, y: y + 2, width: 3 + (k % 2) * 2, height: 3, fill: k % 3 ? '#c9c2ea' : '#ff3b3b' }, fx);
        track(r.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(k - 3) * 11}px,${70 + k * 12}px) rotate(${k * 60}deg)`, opacity: 0 }], { duration: 700, easing: 'ease-in', fill: 'forwards' }))
          .addEventListener('finish', () => r.remove());
      }
      puff(x + 20, y + 4, 5, '#9890c2');
      const fl = el('rect', { x: 0, y: 0, width: 400, height: 300, fill: '#ff3b3b' }, fx);
      track(fl.animate([{ opacity: 0.22 }, { opacity: 0 }], { duration: 380, fill: 'forwards' })).addEventListener('finish', () => fl.remove());
      setTimeout(() => { g.classList.add('gone'); f.style.opacity = ''; }, 900);
    });
  }
  function confetti() {
    if (calm || !fx.animate) return;
    const cols = ['#ffd23f', '#ff3b3b', '#3ee08b', '#fff', '#b77bff'];
    for (let k = 0; k < 36; k++) {
      const r = el('rect', { x: 376, y: 30, width: 4, height: 7, fill: cols[k % 5] }, fx), ang = (k / 36) * Math.PI * 2, d = 40 + (k % 5) * 16;
      track(r.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d + 50}px) rotate(${k * 47}deg)`, opacity: 0 }], { duration: 1300, delay: 300, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }))
        .addEventListener('finish', () => r.remove());
    }
  }

  // ---------- game state ----------
  let D, P, n, st; // data, puzzle, puzzle number, saved state {r:[{v,t,p,s}], tries, hint, t0}
  let tickT = 0, pausedAt = 0;
  const kindOf = s => { const a = s.a.map(norm); return a.every(x => /^\d+$/.test(x)) ? 'digit' : a.some(x => /\d/.test(x)) ? 'character' : 'letter'; };
  const total = r => r.reduce((t, x) => t + (x.p || 0), 0);
  const save = () => S.set('p' + n, st);
  const elapsed = () => st.t0 ? ((pausedAt || Date.now()) - st.t0) / 1000 : 0;
  function paintSteps(cur) {
    stepEls.forEach((g, i) => { const r = st.r[i]; g.setAttribute('class', 'step' + (r ? (r.v === 'broken' ? ' gone' : ' ' + r.v) : i === cur ? ' cur' : '')); });
    $('#score').innerHTML = `${fmt(total(st.r))}<small> pts</small>`;
  }

  function ask(user) {
    const i = st.r.length, s = P[i], k = i + 1, kind = kindOf(s);
    paintSteps(i);
    if (!st.t0) { st.t0 = Date.now(); save(); }
    const triesLeft = s.hard ? 2 - st.tries : 1;
    card.innerHTML = `
      <div class="chips"><span class="chip">Step ${k} of 8</span><span class="chip k">${k} ${kind}${k > 1 ? 's' : ''}</span>${s.hard ? `<span class="chip hard">Hard · ${triesLeft === 2 ? '2 guesses' : 'last guess'}</span>` : ''}</div>
      <div class="timer" id="timer" role="timer" aria-label="Time left"><i id="tBar"></i><span id="tNum">30</span><em id="tPts">1,000</em></div>
      <p class="q" id="qText">${esc(s.q)}</p>
      <div class="boxwrap"><div class="boxes pop" id="boxes">${'<span class="box"></span>'.repeat(k)}</div>
        <input id="ans" type="text" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-labelledby="qText" aria-describedby="hintLine"></div>
      <p class="hint" id="hintLine">${st.hint ? hintText(s) : (st.tries ? 'Not quite. One more guess, the clock is still running.' : `Type ${k} ${kind}${k > 1 ? 's' : ''}. Spaces don't count.`)}</p>
      <div class="row">
        <button class="btn red grow" id="go" disabled>Climb</button>
        <button class="btn ghost" id="rev" ${st.hint ? 'disabled' : ''}>Reveal a letter <small style="opacity:.7">(½ points)</small></button>
      </div>
      <div class="row"><button class="link" id="pass">I don't know</button></div>`;
    const inp = $('#ans'), boxes = $('#boxes'), go = $('#go');
    const draw = () => {
      const v = inp.value, hl = st.hint ? norm(s.a[0])[0] : '';
      [...boxes.children].forEach((b, j) => {
        b.className = 'box' + (j < v.length ? ' full' : '') + (j === Math.min(v.length, k - 1) && document.activeElement === inp ? ' on' : '');
        b.innerHTML = v[j] ? esc(v[j]) : (j === 0 && hl ? `<span class="ghostl">${esc(hl)}</span>` : '');
      });
      go.disabled = v.length !== k;
    };
    inp.addEventListener('input', () => { const v = norm(inp.value).slice(0, k); if (inp.value !== v) inp.value = v; draw(); });
    inp.addEventListener('focus', draw); inp.addEventListener('blur', draw);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (inp.value.length === k) submit(inp.value); else shake(); } });
    go.addEventListener('click', () => submit(inp.value));
    $('#rev').addEventListener('click', () => { st.hint = true; save(); $('#hintLine').innerHTML = hintText(s); $('#rev').disabled = true; draw(); inp.focus(); });
    $('#pass').addEventListener('click', () => finishStep('broken', ''));
    draw(); startClock();
    // Phones: only open the keyboard after a tap (Next step), so the first view shows the whole staircase
    if (user || matchMedia('(pointer: fine)').matches) inp.focus({ preventScroll: true });
  }
  function startClock() {
    clearInterval(tickT);
    const bar = $('#tBar'), num = $('#tNum'), pe = $('#tPts'), box = $('#timer');
    const tick = () => {
      const e = elapsed(), left = Math.max(0, MAXT - e);
      bar.style.width = (left / MAXT * 100).toFixed(2) + '%';
      num.textContent = Math.ceil(left);
      pe.textContent = fmt(pointsFor(e, st.tries || st.hint ? 'half' : 'clean')) + ' pts';
      box.classList.toggle('low', left <= 10);
      if (left <= 0 && !pausedAt) {
        clearInterval(tickT);
        const s = P[st.r.length], v = ($('#ans') || {}).value || '', ok = s.a.concat(s.x || []).map(norm);
        if (ok.includes(v)) finishStep(st.tries || st.hint ? 'half' : 'clean', v); else finishStep('broken', v.length === st.r.length + 1 ? v : '', true);
      }
    };
    tick(); tickT = setInterval(tick, 100);
  }
  const hintText = s => `${s.a.length > 1 ? 'One answer' : 'It'} starts with <b>“${esc(norm(s.a[0])[0])}”</b>.`;
  function shake() { const b = $('#boxes'); if (!b) return; b.classList.remove('shake', 'pop'); void b.offsetWidth; b.classList.add('shake'); }

  function submit(v) {
    skipAnims();
    const s = P[st.r.length], ok = s.a.concat(s.x || []).map(norm);
    if (ok.includes(v)) return finishStep(st.tries || st.hint ? 'half' : 'clean', v);
    if (s.hard && !st.tries) { st.tries = 1; save(); ask(true); shake(); return; }
    finishStep('broken', v);
  }

  function finishStep(v, typed, timeout) {
    clearInterval(tickT); skipAnims();
    const i = st.r.length, s = P[i], k = i + 1, sec = Math.min(MAXT, elapsed()), p = pointsFor(sec, v);
    st.r.push({ v, t: typed, p, s: Math.round(sec * 10) / 10 }); st.tries = 0; st.hint = false; st.t0 = 0; save();
    const g = stepEls[i];
    if (v === 'broken') { crumble(i); hop(i, i + 1, true); popup(i, timeout ? 'TIME!' : '✗', '#ff7b7b'); }
    else { g.setAttribute('class', 'step ' + v); flash(i, v === 'clean' ? '#3ee08b' : '#ffd23f'); hop(i, i + 1, false); popup(i, '+' + fmt(p), v === 'clean' ? '#3ee08b' : '#ffd23f'); }
    $('#score').innerHTML = `${fmt(total(st.r))}<small> pts</small>`;
    const hit = s.a.find(a => norm(a) === typed) || (s.x || []).find(a => norm(a) === typed);
    const others = s.a.filter(a => norm(a) !== typed);
    const verdict = v === 'clean' ? ['ok', sec <= FULL ? 'Lightning step!' : 'Clean step!'] : v === 'half' ? ['half', 'Half points'] : ['no', timeout ? "Time's up!" : typed ? 'The step crumbled' : 'Leap of faith'];
    const sub = v === 'broken'
      ? `${s.a.length > 1 ? 'Possible answers' : 'Answer'}: <b>${s.a.map(esc).join(', ')}</b>`
      : `<b>+${fmt(p)} pts</b> in ${sec.toFixed(1)} s · ` + (others.length ? `Also right: ${others.map(esc).join(', ')}` : `${esc(hit || s.a[0])}: that's the one.`);
    const shown = typed || norm(s.a[0]);
    card.innerHTML = `
      <div class="chips"><span class="chip">Step ${k} of 8</span>${s.hard ? '<span class="chip hard">Hard</span>' : ''}</div>
      <p class="q">${esc(s.q)}</p>
      <div class="boxwrap"><div class="boxes ${verdict[0]} flip">${[...shown].map((c, j) => `<span class="box" style="animation-delay:${j * 45}ms">${esc(c)}</span>`).join('')}</div></div>
      <p class="msg"><span class="v ${verdict[0]}">${verdict[1]}</span><span class="s">${sub}</span></p>
      <div class="row"><button class="btn ${k === STEPS ? 'yel' : 'red'} grow" id="next">${k === STEPS ? 'See your climb' : 'Next step'} <svg class="ic" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
    const nx = $('#next');
    nx.addEventListener('click', () => { skipAnims(); st.r.length >= STEPS ? done(true) : ask(true); });
    nx.focus({ preventScroll: true });
    if (st.r.length >= STEPS) recordFinish();
  }

  const blank = () => ({ played: 0, clean: 0, streak: 0, best: 0, last: 0, sum: 0, top: 0 });
  function recordFinish() {
    if (PREVIEW) return;
    const sc = total(st.r), clean = st.r.every(x => x.v === 'clean');
    const t = Object.assign(blank(), S.get('stats', {}));
    if (t.last === n) return;
    t.streak = t.last === n - 1 ? t.streak + 1 : 1; t.best = Math.max(t.best, t.streak);
    t.played++; t.sum += sc; t.top = Math.max(t.top, sc); if (clean) t.clean++; t.last = n;
    S.set('stats', t);
    S.set('today', { date: ymd(new Date()), n, done: true, score: fmt(sc) + ' pts' });
  }
  function statsHTML() {
    const t = Object.assign(blank(), S.get('stats', {}));
    const streak = t.last >= n - 1 ? t.streak : 0;
    return `<div class="stats">
      <div class="stat"><b>${t.played}</b><span>Climbs</span></div>
      <div class="stat"><b>${streak}</b><span>Day streak</span></div>
      <div class="stat"><b>${t.best}</b><span>Best streak</span></div>
      <div class="stat"><b>${t.clean}</b><span>Clean climbs</span></div></div>
      ${t.played ? `<p class="next" style="margin-top:0">Average <b>${fmt(t.sum / t.played)}</b> pts · best <b>${fmt(t.top)}</b> pts</p>` : ''}`;
  }

  const EMO = { clean: '🟩', half: '🟨', broken: '🟥' };
  function shareText() {
    const clean = st.r.every(x => x.v === 'clean');
    return `🪜 Staircase #${n} · ${fmt(total(st.r))} pts${clean ? ' · Clean climb 🏆' : ''}\n${st.r.map(x => EMO[x.v]).join('')}\n${CFG.SITE_URL || location.host + location.pathname}`;
  }
  async function share() {
    const text = shareText();
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('Result copied. Paste it anywhere!'); }
    catch (e) { toast("Couldn't copy here. Take a screenshot instead!"); }
  }
  let toastT;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }

  let cdT;
  function done(fresh) {
    clearInterval(tickT);
    paintSteps(-1); placeMan(STEPS, 'cheer');
    const sc = total(st.r), clean = st.r.every(x => x.v === 'clean');
    if (fresh && clean) confetti();
    const head = clean ? 'Clean climb!' : sc >= 6000 ? 'Great climb!' : sc >= 4000 ? 'Good climb' : 'Tough staircase';
    card.innerHTML = `<div class="fin">
      <div class="chips"><span class="chip">Staircase #${n}${PREVIEW ? ' · preview' : ''}</span></div>
      <h2>${head}</h2>
      <div class="big"><span class="pts" id="bigPts">${fmt(fresh && !calm ? 0 : sc)}</span><span class="of">of 8,000 points</span></div>
      <p class="emo" aria-label="Your steps">${st.r.map(x => EMO[x.v]).join('')}</p>
      ${clean ? `<div class="badge"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="26" r="17" fill="#ffd23f" stroke="#a77c00" stroke-width="3"/><path d="M15 33h5v-5h5v-5h5v-5h5" fill="none" stroke="#2a1d00" stroke-width="3.2" stroke-linejoin="round"/><path d="M16 3l5 10M32 3l-5 10" stroke="#ff3b3b" stroke-width="4"/></svg><div><b>Clean Climb badge</b><span>All 8 steps, no hints, first try.</span></div></div>` : ''}
      ${CFG.REPLAY ? `<div class="row" style="margin-bottom:10px"><button class="btn red grow" id="again">Play again</button><button class="btn ghost" id="other">Another staircase</button></div>` : ''}
      <div class="row"><button class="btn yel grow" id="share">Share result</button><a class="btn ghost" href="/brakepoint" style="text-decoration:none">Play Brake Point</a></div>
      ${PREVIEW ? '<p class="next">Preview mode: nothing is saved and stats are not counted.</p>' : statsHTML()}
      <p class="next">Next staircase in <b id="cd">${hms(msToMidnight())}</b></p>
      <ul class="review">${P.map((s, i) => { const r = st.r[i]; return `<li class="${r.v}"><span class="n">${i + 1}</span><div><q>${esc(s.q)}</q><span class="a">${r.v === 'broken' ? (r.t ? `You said ${esc(r.t)} · ` : '') : `+${fmt(r.p || 0)} pts in ${(r.s || 0).toFixed(1)} s · `}${s.a.length > 1 ? 'Answers' : 'Answer'}: <b>${s.a.map(esc).join(', ')}</b></span></div></li>`; }).join('')}</ul>
      <p class="more">Spotted a wrong answer? Email <a href="mailto:redlinetrivia@gmail.com?subject=Staircase%20%23${n}">redlinetrivia@gmail.com</a>.</p></div>`;
    $('#share').addEventListener('click', share);
    if (CFG.REPLAY) { $('#again').addEventListener('click', () => restart(n)); $('#other').addEventListener('click', () => restart(n % D.puzzles.length + 1)); }
    if (fresh && !calm) { const b = $('#bigPts'), t0 = performance.now(); const step = now => { const q = Math.min(1, (now - t0) / 900); b.textContent = fmt(sc * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    clearInterval(cdT);
    cdT = setInterval(() => { const ms = msToMidnight(), c = $('#cd'); if (c) c.textContent = hms(ms); if (ms < 1000 && !PREVIEW && !CFG.REPLAY) setTimeout(() => location.reload(), 1500); }, 1000);
  }
  // Replays (only when ST_CONFIG.REPLAY is on, as in the private preview): start a staircase over from step 1
  function restart(num) {
    skipAnims(); clearInterval(cdT);
    n = num; P = D.puzzles[(n - 1) % D.puzzles.length];
    st = { r: [], tries: 0, hint: false, t0: 0 }; save();
    $('#no').textContent = '#' + n;
    fx.innerHTML = '';
    stepEls.forEach(g => { g.querySelector('.fall').style.opacity = ''; });
    placeMan(0); paintSteps(0);
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    ask(true);
  }

  // ---------- dialogs (the clock pauses while one is open) ----------
  const open = d => { if (st && st.t0 && !pausedAt) pausedAt = Date.now(); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); };
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close ? d.close() : d.removeAttribute('open'); });
    d.addEventListener('close', () => {
      if (pausedAt && st && st.t0) { st.t0 += Date.now() - pausedAt; save(); }
      pausedAt = 0; const a = $('#ans'); if (a) a.focus({ preventScroll: true });
    });
  });
  $('#helpBtn').addEventListener('click', () => open($('#help')));
  $('#statsBtn').addEventListener('click', () => { $('#statsBody').innerHTML = statsHTML(); open($('#statsD')); });
  document.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Escape') && anims.length && e.target.id !== 'ans') skipAnims(); });
  $('#scene').addEventListener('click', skipAnims);

  // ---------- start ----------
  buildScene(); placeMan(0);
  fetch('data/staircase.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(data => {
    D = data;
    const live = dayNum(ymd(new Date())) - dayNum(D.start) + 1;
    n = PREVIEW || Math.max(1, live);
    P = D.puzzles[(n - 1) % D.puzzles.length];
    $('#no').textContent = (PREVIEW ? 'Preview ' : '') + '#' + n;
    st = S.get('p' + n, null) || { r: [], tries: 0, hint: false, t0: 0 };
    if (st.r.length >= STEPS) return done(false);
    paintSteps(st.r.length); placeMan(st.r.length);
    ask();
    if (!S.get('seen', false) && !PREVIEW) { S.set('seen', true); open($('#help')); }
  }).catch(() => {
    card.innerHTML = '<div class="loading">We couldn\'t load today\'s staircase. Check your connection and <a href="">try again</a>.</div>';
  });
})();
