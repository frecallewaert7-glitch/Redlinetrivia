/* Time Trial: six events, one timeline, sixty seconds. Each event: up to 400 points for closeness (zero at `tol` years off)
   plus 100 if its rank among your guesses matches the real order. Data: data/timetrial.json (events sorted by year).
   Storage prefix rltime1:. The clock is saved, survives a reload and pauses while a dialog is open. */
(function () {
  'use strict';
  const CFG = window.TT_CONFIG || {};
  const N = 6, SECS = 60, CLOSE = 400, ORDER = 100, MAX = N * (CLOSE + ORDER);
  const K = RLKit({ key: 'rltime1:', data: 'data/timetrial.json', site: CFG.SITE_URL, max: MAX, unit: 'timeline', perfect: 'Purple laps', replay: CFG.REPLAY });
  const { $, esc, fmt, calm } = K;
  const card = $('#card');
  let D, st, perm, tickT = 0, pausedAt = 0, sel = 0, first = true; // day, state {t0, y:{i:year}, res:{...}}, display order of events
  const save = () => K.S.set('p' + K.n, st);
  const tol = () => Math.max(5, Math.round((D.hi - D.lo) / 6));
  const pct = y => (y - D.lo) / (D.hi - D.lo) * 100;
  const left = () => st.t0 ? Math.max(0, SECS - ((pausedAt || Date.now()) - st.t0) / 1000) : SECS;
  K.onPause(on => { if (!st || !st.t0 || st.res) return; if (on && !pausedAt) pausedAt = Date.now(); else if (!on && pausedAt) { st.t0 += Date.now() - pausedAt; pausedAt = 0; save(); } });

  function score() {
    const ys = D.e.map((e, i) => st.y[i]);
    const placed = ys.map((y, i) => (y == null ? null : i));
    // rank of each guess among the placed guesses (ties keep the listed order) vs the real rank among the same events
    const idx = placed.filter(i => i != null);
    const guessOrder = idx.slice().sort((a, b) => ys[a] - ys[b] || a - b);
    return D.e.map((e, i) => {
      if (ys[i] == null) return { err: null, close: 0, ord: 0, pts: 0 };
      const err = Math.abs(ys[i] - e.y), close = Math.round(CLOSE * Math.max(0, 1 - err / tol()));
      const ord = guessOrder.indexOf(i) === idx.indexOf(i) ? ORDER : 0; // idx is already in real order (data is sorted by year)
      return { err, close, ord, pts: close + ord };
    });
  }
  const gradeOf = r => r.err == null ? 'no' : r.pts >= CLOSE ? 'ok' : r.pts > 0 ? 'mid' : 'no';

  function ticks() {
    const span = D.hi - D.lo, step = span > 400 ? 100 : span > 200 ? 50 : span > 100 ? 20 : 10, out = [];
    for (let y = Math.ceil(D.lo / step) * step; y <= D.hi; y += step) out.push(`<span style="left:${pct(y)}%">${y}</span>`);
    return out.join('');
  }
  function levels(list) { // stack flags that would overlap
    const order = list.slice().sort((a, b) => a.p - b.p), lv = {}; let prev = [];
    order.forEach(o => { let l = 0; while (prev.some(q => q.l === l && Math.abs(q.p - o.p) < 5.5)) l++; lv[o.i] = Math.min(l, 2); prev.push({ p: o.p, l: lv[o.i] }); });
    return lv;
  }
  function pinsHTML() {
    const list = D.e.map((e, i) => (st.y[i] == null ? null : { i, p: pct(st.y[i]) })).filter(Boolean), lv = levels(list);
    return list.map(o => { const j = perm.indexOf(o.i); return `<div class="pin l${lv[o.i]}${o.i === sel && !st.res ? ' sel' : ''}" data-i="${o.i}" style="left:${o.p}%"><span class="yr">${st.y[o.i]}</span><b style="background:var(--e${j})">${j + 1}</b><i></i></div>`; }).join('');
  }
  function truthHTML() {
    const list = D.e.map((e, i) => ({ i, p: pct(e.y) })), lv = levels(list);
    return list.map((o, k) => { const j = perm.indexOf(o.i); return `<div class="truth l${lv[o.i]}" style="left:${o.p}%;animation-delay:${k * 90}ms"><i></i><b style="background:var(--e${j})">${j + 1}</b></div>`; }).join('');
  }
  function evHTML(i, j, R) {
    const e = D.e[i], y = st.y[i];
    const body = R ? `<span class="res">Real year <b>${e.y}</b>${y == null ? ' · not placed' : ` · you said ${y}${R.err ? ` · ${R.err} off` : ' · spot on!'}`}${R.ord ? ' · right order' : ''}</span><span class="pts">+${R.pts}</span>`
      : `<span class="st">${y == null ? (i === sel ? 'Now tap the timeline' : 'Tap to pick, then tap the timeline') : `<b>${y}</b><button data-d="-1" aria-label="One year earlier">−</button><button data-d="1" aria-label="One year later">+</button>`}</span>`;
    return `<div class="ev${!R && i === sel ? ' sel' : ''}${R ? ' ' + gradeOf(R) : ''}" data-i="${i}" tabindex="0" role="button"${first ? ` style="animation-delay:${j * 60}ms"` : ' style="animation:none"'}><span class="nb" style="background:var(--e${j})">${j + 1}</span><span><span class="k">${esc(e.k)}</span><span class="l">${esc(e.l)}</span>${body}</span></div>`;
  }

  function render() {
    const R = st.res ? score() : null;
    card.innerHTML = `
      <div class="chips"><span class="chip">${N} events</span><span class="chip k">${esc(D.t)}</span><span class="chip w">${D.lo}–${D.hi}</span></div>
      <div class="era"><h2>${st.res ? 'Lap complete' : 'Put them on the timeline'}</h2><span>${st.res ? `Within ${tol()} years scores points.` : `Close to the real year scores. Within ${tol()} years still counts.`}</span></div>
      <div class="veil${st.t0 || st.res ? '' : ' off'}${st.res ? ' done' : ''}">
        <div class="tl" id="tl"><svg class="stand" viewBox="0 0 800 86" preserveAspectRatio="none" aria-hidden="true"><rect width="800" height="86" fill="#1c1638"/>
          <path d="M0 18L800 6V12L0 24z" fill="#2b2350"/><path d="M0 24L800 12" stroke="#4aa8ff" stroke-width="2" opacity=".5"/>
          ${Array.from({ length: 4 }, (_, row) => Array.from({ length: 64 }, (_, i) => `<circle cx="${6 + i * 12.4 + (row % 2) * 6}" cy="${34 + row * 11}" r="3.4" fill="${['#ff5a52', '#ffd23f', '#4aa8ff', '#e9e6f7', '#b77bff', '#3ee08b'][(i * 7 + row * 3) % 6]}" opacity="${0.35 + ((i * 13 + row * 5) % 7) / 14}"/>`).join('')).join('')}
          <rect y="78" width="800" height="8" fill="#0d0a1c"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${12 + i * 100}" y="79" width="70" height="6" rx="2" fill="#2b2350"/>`).join('')}</svg><div class="road" id="road"><span class="gantry"></span><span class="chk a"></span><span class="chk b"></span>${st.res ? '' : `<svg class="racer${st.t0 ? ' go' : ''}" id="racer" viewBox="0 0 46 20" style="left:${Math.min(100, (SECS - left()) / SECS * 100)}%"><path d="M2 9h6l3-5h14l6 4h8l5 3v4H2z" fill="#4aa8ff" stroke="#0d0a1c" stroke-width="1.5"/><rect x="18" y="5" width="6" height="4" rx="1" fill="#0d0a1c"/><circle cx="11" cy="15" r="4" fill="#0d0a1c" stroke="#e9e6f7" stroke-width="1.5"/><circle cx="35" cy="15" r="4" fill="#0d0a1c" stroke="#e9e6f7" stroke-width="1.5"/></svg>`}<div id="pins">${pinsHTML()}</div>${R ? truthHTML() : ''}</div><div class="ticks">${ticks()}</div></div>
        <div class="evs" id="evs">${perm.map((i, j) => evHTML(i, j, R && R[i])).join('')}</div>
        ${st.t0 || st.res ? '' : `<div class="gate"><div class="box"><b style="font:400 24px/1 var(--head)">Ready?</b><p>Six events. Sixty seconds. Drop a flag for each one.</p><button class="btn acc" id="startB"><svg class="ic"><use href="#i-flag"/></svg>Start the clock</button></div></div>`}
      </div>
      ${st.res ? '' : `<div class="actions"><button class="btn acc grow" id="go" ${Object.keys(st.y).length ? '' : 'disabled'}>Cross the line</button></div><p class="hint" id="hint">Pick a card, tap the timeline. Drag the flags to fine-tune.</p>`}`;
    first = false;
    if (st.res) return showResult(R);
    if (!st.t0) { $('#startB').addEventListener('click', () => { st.t0 = Date.now(); save(); render(); paintSectors(-1); startClock(); }); return; }
    bind();
  }
  function bind() {
    const road = $('#road');
    const yearAt = cx => { const r = road.getBoundingClientRect(); return Math.round(D.lo + Math.max(0, Math.min(1, (cx - r.left) / r.width)) * (D.hi - D.lo)); };
    const nextSel = () => { const free = perm.find(i => st.y[i] == null); if (free != null) sel = free; };
    road.addEventListener('pointerdown', e => {
      const pin = e.target.closest('.pin');
      if (pin) { // drag an existing flag
        const i = +pin.dataset.i; sel = i; pin.classList.add('drag'); road.setPointerCapture(e.pointerId);
        const mv = ev => { st.y[i] = yearAt(ev.clientX); pin.style.left = pct(st.y[i]) + '%'; pin.querySelector('.yr').textContent = st.y[i]; };
        const up = () => { road.removeEventListener('pointermove', mv); road.removeEventListener('pointerup', up); road.removeEventListener('pointercancel', up); save(); refresh(); };
        road.addEventListener('pointermove', mv); road.addEventListener('pointerup', up); road.addEventListener('pointercancel', up);
        return;
      }
      st.y[sel] = yearAt(e.clientX); save(); nextSel(); refresh();
    });
    card.querySelectorAll('.ev').forEach(el => {
      const i = +el.dataset.i;
      el.addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (b) { st.y[i] = Math.max(D.lo, Math.min(D.hi, st.y[i] + +b.dataset.d)); save(); } sel = i; refresh(); });
      el.addEventListener('keydown', e => { if (st.y[i] == null) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); st.y[i] = Math.max(D.lo, Math.min(D.hi, st.y[i] + d * (e.shiftKey ? 10 : 1))); sel = i; save(); refresh(); el.focus(); } });
    });
    $('#go').addEventListener('click', () => finish(false));
  }
  function paintSectors(flashIdx) { // one sector per event: green when placed, all purple when the lap is complete
    const sec = $('#sec'); if (!sec) return; const n = Object.keys(st.y).length;
    sec.innerHTML = D.e.map((e, i) => `<i class="${n === N ? 'p' : i < n ? 'g' : ''}${i === flashIdx ? ' flash' : ''}"></i>`).join('');
  }
  function refresh() {
    const before = $('#sec') ? $('#sec').querySelectorAll('.g,.p').length : 0; const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.i; render(); const n = Object.keys(st.y).length; paintSectors(n > before ? n - 1 : -1); if (f != null) { const el = card.querySelector(`.ev[data-i="${f}"]`); if (el) el.focus({ preventScroll: true }); } }

  function startClock() {
    clearInterval(tickT);
    const led = $('#led');
    const tick = () => {
      const l = left(); led.textContent = l.toFixed(1); led.classList.toggle('low', l <= 10 && !st.res);
      const rc = $('#racer'); if (rc) rc.style.left = Math.min(100, (SECS - l) / SECS * 100) + '%';
      if (l <= 0 && !st.res && !pausedAt) finish(true);
    };
    tick(); tickT = setInterval(tick, 100);
  }
  function finish(timeout) {
    if (st.res) return;
    clearInterval(tickT);
    const used = Math.min(SECS, +(SECS - left()).toFixed(1));
    const R = score(), pts = R.reduce((t, r) => t + r.pts, 0);
    st.res = { pts, used, timeout: !!timeout }; save();
    K.record(pts, R.every(r => r.pts >= CLOSE));
    $('#led').textContent = used.toFixed(1); $('#led').classList.remove('low');
    first = true; render(); afterFx(R, true);
  }
  function afterFx(R, fresh) {
    const pts = st.res.pts;
    $('#sec').innerHTML = R.map(r => `<i class="${r.pts >= CLOSE ? 'p' : r.pts > 0 ? 'g' : 'y'}"></i>`).join('');
    if (!fresh) return;
    if (pts >= 2400) K.confetti(); else if (pts < 900) { K.flash(); K.shake($('main')); }
  }
  function showResult(R) {
    $('#score').innerHTML = `${fmt(st.res.pts)}<small>points</small>`;
    const pts = st.res.pts, exact = R.filter(r => r.err === 0).length;
    const head = pts >= 2600 ? 'Purple lap!' : pts >= 2000 ? 'Green sectors' : pts >= 1200 ? 'Decent lap' : 'Spun off';
    card.insertAdjacentHTML('beforeend', `
      <p class="msg"><span class="v ${pts >= 2000 ? 'ok' : pts >= 1200 ? 'mid' : 'no'}">${head}</span><span class="s"><b>${fmt(pts)} pts</b> · ${st.res.timeout ? 'clock ran out' : `${st.res.used.toFixed(1)} s`}${exact ? ` · ${exact} spot on` : ''}</span></p>
      <div class="fin" id="fin"></div>`);
    done(R);
  }

  const emo = R => R.map(r => ({ ok: '🟩', mid: '🟨', no: '🟥' }[gradeOf(r)])).join('');
  const shareText = () => { const R = score(); return `⏱️ Time Trial #${K.n} · ${fmt(st.res.pts)} pts · ${st.res.timeout ? 'full 60 s' : st.res.used.toFixed(1) + ' s'}\n${emo(R)}\n${K.site()}`; };
  function done(R) {
    $('#fin').innerHTML = `
      <div class="big" style="margin-top:6px"><span class="pts" id="bigPts">${fmt(st.res.pts)}</span><span class="of">of ${fmt(MAX)} points</span></div>
      <p class="emo">${emo(R)}</p>
      ${R.every(r => r.pts >= CLOSE) ? `<div class="badge"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="26" r="17" fill="#b77bff" stroke="#5b2fa0" stroke-width="3"/><path d="M24 26V16" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M20 4h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg><div><b>Purple Lap badge</b><span>All six events scored at least 400.</span></div></div>` : ''}
      ${K.finButtons('/pitboard', 'Pit Board')}
      ${K.PREVIEW ? '<p class="next">Preview mode: nothing is saved and stats are not counted.</p>' : K.statsHTML('Purple laps')}
      ${K.countdown()}
      <p class="more">Think a year is wrong? Email <a href="mailto:redlinetrivia@gmail.com?subject=Time%20Trial%20%23${K.n}">redlinetrivia@gmail.com</a>.</p>`;
    K.bindFin(shareText, restart);
  }
  function restart(num) { K.n = num; D = K.dayOf(num); setup(); st = { t0: 0, y: {}, res: null }; save(); $('#no').textContent = '#' + num; $('#led').textContent = SECS.toFixed(1); render(); }
  function setup() { const r = K.seeded(K.n * 104729 + 17); perm = [0, 1, 2, 3, 4, 5]; for (let i = 5; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; } sel = perm[0]; }

  K.start(day => {
    D = day; setup(); st = K.S.get('p' + K.n, null) || { t0: 0, y: {}, res: null };
    if (st.res) { $('#led').textContent = st.res.used.toFixed(1); render(); afterFx(score(), false); return; }
    const fp = perm.find(i => st.y[i] == null); if (fp != null) sel = fp;
    render(); paintSectors(-1); if (st.t0) startClock();
  });
})();
