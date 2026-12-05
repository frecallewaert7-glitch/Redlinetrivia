/* Red Flag: a daily trivia game. Five rounds, three statements each, one of them fake.
   Every right answer in a row doubles the round's points (100, 200, 400, 800, 1,600); a wrong one resets the multiplier.
   Data: data/redflag.json. Progress and stats stay in this browser (localStorage, prefix rlflag1:). */
(function () {
  'use strict';
  const CFG = window.RF_CONFIG || {};
  const TZ = CFG.RESET_TZ || 'Europe/Brussels';
  const KEY = 'rlflag1:';
  const ROUNDS = 5, MAXT = 20, BASE = 100, MAX = BASE * (Math.pow(2, ROUNDS) - 1);
  const $ = s => document.querySelector(s);
  const card = $('#card'), fx = $('#fx');
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = v => Math.round(v).toLocaleString('en-US');
  const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-flag"/></svg>';

  // ---------- storage ----------
  const params = new URLSearchParams(location.search);
  const PREVIEW = /^\d+$/.test(params.get('preview') || '') ? +params.get('preview') : 0; // ?preview=3 plays puzzle 3 without saving
  const S = {
    get(k, d) { if (PREVIEW && k !== 'relaxed') return d; try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { if (PREVIEW && k !== 'relaxed') return; try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  let relaxed = !!S.get('relaxed', false);

  // ---------- dates (Belgian midnight) ----------
  const ymd = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
  const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  function msToMidnight() {
    const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(x => { p[x.type] = +x.value; });
    return 864e5 - ((p.hour * 60 + p.minute) * 60 + p.second) * 1000;
  }
  const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

  // The three statements of a round in a fixed, shuffled order (the same for everyone that day). Index 2 is the fake.
  function order(num, k) {
    let s = (num * 1000 + k + 0x9e3779b9) >>> 0; // mulberry32
    const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const a = [0, 1, 2];
    for (let i = 2; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const texts = R => [R.t[0], R.t[1], R.f];

  // ---------- state ----------
  let D, P, n, st; // data, today's rounds, puzzle number, saved state {r:[{ok,pick,p}], t0, relax}
  let tickT = 0, pausedAt = 0, busy = false, keyH = null;
  const save = () => S.set('p' + n, st);
  const total = () => st.r.reduce((t, x) => t + x.p, 0);
  const multNow = () => st.r.reduce((m, x) => x.ok ? m * 2 : 1, 1);
  const elapsed = () => st.t0 ? ((pausedAt || Date.now()) - st.t0) / 1000 : 0;

  // ---------- gantry ----------
  const lights = $('#lights');
  lights.innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<div class="pod"><span class="lamp"></span><small>${i + 1}</small></div>`).join('');
  const pods = [...lights.children];
  function paint(cur, lit) {
    pods.forEach((p, i) => { const r = st.r[i]; p.className = 'pod' + (r ? (r.ok ? ' ok' : ' no') : i === cur ? ' cur' : '') + (i === lit ? ' lit' : ''); });
    $('#score').innerHTML = `${fmt(total())}<small> pts</small>`;
    const m = multNow(), me = $('#mult'); me.textContent = '×' + m; me.classList.toggle('m1', m === 1);
  }
  function bumpMult(up) {
    const me = $('#mult'); me.classList.remove('bump', 'drop'); void me.offsetWidth; me.classList.add(up ? 'bump' : 'drop');
  }
  function fly(text) {
    if (calm) return;
    const g = $('.gantry'), t = document.createElement('div'); t.className = 'fly'; t.textContent = text; g.appendChild(t);
    t.animate([{ transform: 'translateY(30px) scale(.6)', opacity: 0 }, { transform: 'translateY(0) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-26px)', opacity: 0 }], { duration: 1200, easing: 'ease-out', fill: 'forwards' })
      .addEventListener('finish', () => t.remove());
  }
  function redFlash() {
    if (calm) return;
    const f = document.createElement('div'); f.className = 'flash'; document.body.appendChild(f);
    f.animate([{ opacity: 0.22 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).addEventListener('finish', () => f.remove());
    $('main').animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,2px)' }, { transform: 'translate(5px,-2px)' }, { transform: 'translate(-3px,1px)' }, { transform: 'translate(0,0)' }], { duration: 340 });
  }
  function confetti() {
    if (calm || !fx.animate) return;
    const cols = ['#ffd23f', '#ff3b3b', '#3ee08b', '#fff', '#b77bff'], w = innerWidth;
    for (let k = 0; k < 60; k++) {
      const c = document.createElement('i'); c.style.background = cols[k % 5]; c.style.left = (w / 2) + 'px'; c.style.top = '30%'; fx.appendChild(c);
      const ang = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
      c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d * 0.6 + 260}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
        { duration: 1400 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).addEventListener('finish', () => c.remove());
    }
  }

  // ---------- a round ----------
  function ask(user) {
    busy = false;
    const k = st.r.length, R = P[k], m = multNow(), ord = order(n, k), tx = texts(R);
    paint(k);
    if (!relaxed && !st.t0) { st.t0 = Date.now(); save(); }
    card.innerHTML = `
      <div class="chips"><span class="chip">Round ${k + 1} of ${ROUNDS}</span><span class="chip k">${esc(R.c)}</span><span class="chip w">Worth ${fmt(BASE * m)}</span></div>
      ${relaxed ? '' : `<div class="timer" id="timer" role="timer" aria-label="Time left"><i id="tBar"></i><span id="tNum">${MAXT}</span></div>`}
      <p class="q">Two are true. Which one is the <b>fake</b>?</p>
      <div class="opts" id="opts">${ord.map((si, j) => `<button class="opt" data-s="${si}" style="animation-delay:${j * 90}ms"><span class="l">${'ABC'[j]}</span><span class="tx">${esc(tx[si])}</span></button>`).join('')}</div>
      <p class="hint">${relaxed ? 'Relaxed mode: no clock. Take your time.' : 'Tap the statement you think is false.'}</p>`;
    const btns = [...card.querySelectorAll('.opt')];
    btns.forEach(b => b.addEventListener('click', () => choose(+b.dataset.s)));
    setKeys(e => { const j = { 1: 0, 2: 1, 3: 2, a: 0, b: 1, c: 2 }[e.key.toLowerCase()]; if (j != null && btns[j]) btns[j].click(); });
    if (!relaxed) startClock(); else clearInterval(tickT);
    if (user) btns[0].focus({ preventScroll: true });
  }
  function startClock() {
    clearInterval(tickT);
    const bar = $('#tBar'), num = $('#tNum'), box = $('#timer');
    const tick = () => {
      const left = Math.max(0, MAXT - elapsed());
      bar.style.width = (left / MAXT * 100).toFixed(2) + '%';
      num.textContent = Math.ceil(left);
      box.classList.toggle('low', left <= 5);
      if (left <= 0 && !pausedAt) choose(-1, true);
    };
    tick(); tickT = setInterval(tick, 100);
  }
  function setKeys(fn) { if (keyH) document.removeEventListener('keydown', keyH); keyH = fn ? e => { if (!e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]')) fn(e); } : null; if (keyH) document.addEventListener('keydown', keyH); }

  function choose(si, timeout) {
    if (busy) return; busy = true;
    clearInterval(tickT); setKeys(null);
    const k = st.r.length, R = P[k], m = multNow(), ok = si === 2, p = ok ? BASE * m : 0;
    st.r.push({ ok, pick: si, p }); st.t0 = 0; if (relaxed) st.relax = true; save();
    const t = $('#timer'); if (t) t.remove();
    card.querySelectorAll('.opt').forEach(b => {
      const s = +b.dataset.s; b.disabled = true;
      b.classList.add(s === 2 ? 'fake' : 'true');
      if (s === si) b.classList.add('picked');
      if (s !== 2 && s !== si) b.classList.add('dim');
      if (s === 2) b.insertAdjacentHTML('beforeend', `<span class="stamp">${FLAG}FAKE</span>`);
      if (s === si && !ok && !calm) b.classList.add('shake');
    });
    paint(-1, k);
    if (ok) { bumpMult(true); fly('+' + fmt(p)); } else { if (m > 1) bumpMult(false); redFlash(); }
    const last = st.r.length >= ROUNDS, nm = multNow();
    const head = ok ? (m >= 8 ? 'Unstoppable!' : m >= 4 ? 'Sharp eye!' : 'Spotted it!') : timeout ? "Time's up!" : 'Fooled you!';
    const sub = ok
      ? `<b>+${fmt(p)} pts</b>` + (last ? '' : ` · next round is worth <b>${fmt(BASE * nm)}</b>`)
      : (m > 1 ? `Your ×${m} streak is gone. ` : '') + (last ? '' : `Next round is worth ${fmt(BASE)}.`);
    $('.hint').outerHTML = `
      <p class="msg"><span class="v ${ok ? 'ok' : 'no'}">${head}</span><span class="s">${sub}</span></p>
      <p class="truth">${FLAG.replace('<svg', '<svg style="color:#ff3b3b"')}<span><b>The truth:</b> ${esc(R.fix)}</span></p>
      <div class="row"><button class="btn ${last ? 'yel' : 'red'} grow" id="next">${last ? 'See your result' : 'Next round'} <svg class="ic" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
    $('.q').innerHTML = ok ? 'You found the <b>fake</b>.' : 'This one was the <b>fake</b>.';
    const nx = $('#next');
    nx.addEventListener('click', () => last ? done(true) : ask(true));
    nx.focus({ preventScroll: true });
    setKeys(e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nx.click(); } });
    if (last) recordFinish();
  }

  // ---------- results ----------
  const blank = () => ({ played: 0, sweep: 0, streak: 0, best: 0, last: 0, sum: 0, top: 0, right: 0 });
  function recordFinish() {
    if (PREVIEW) return;
    const sc = total(), right = st.r.filter(x => x.ok).length;
    const t = Object.assign(blank(), S.get('stats', {}));
    if (t.last === n) return;
    t.streak = t.last === n - 1 ? t.streak + 1 : 1; t.best = Math.max(t.best, t.streak);
    t.played++; t.sum += sc; t.top = Math.max(t.top, sc); t.right += right; if (right === ROUNDS) t.sweep++; t.last = n;
    S.set('stats', t);
    S.set('today', { date: ymd(new Date()), n, done: true, score: fmt(sc) + ' pts' });
  }
  function statsHTML() {
    const t = Object.assign(blank(), S.get('stats', {}));
    const streak = t.last >= n - 1 ? t.streak : 0;
    return `<div class="stats">
      <div class="stat"><b>${t.played}</b><span>Played</span></div>
      <div class="stat"><b>${streak}</b><span>Day streak</span></div>
      <div class="stat"><b>${t.best}</b><span>Best streak</span></div>
      <div class="stat"><b>${t.sweep}</b><span>Clean sweeps</span></div></div>
      ${t.played ? `<p class="next" style="margin-top:0">Average <b>${fmt(t.sum / t.played)}</b> pts · best <b>${fmt(t.top)}</b> pts · fakes found <b>${t.right}</b> of ${t.played * ROUNDS}</p>` : ''}`;
  }
  const emo = () => st.r.map(x => x.ok ? '🟩' : '🟥').join('');
  function shareText() {
    const sweep = st.r.every(x => x.ok);
    return `🚩 Red Flag #${n} · ${fmt(total())} pts${sweep ? ' · Clean sweep 🏆' : ''}${st.relax ? ' · relaxed' : ''}\n${emo()}\n${CFG.SITE_URL || location.host + location.pathname}`;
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
    clearInterval(tickT); setKeys(null); paint(-1);
    const sc = total(), right = st.r.filter(x => x.ok).length, sweep = right === ROUNDS;
    if (fresh && sweep) confetti();
    const head = sweep ? 'Clean sweep!' : right === 4 ? 'So close!' : right >= 2 ? 'Not bad' : 'Tricky day';
    card.innerHTML = `<div class="fin">
      <div class="chips"><span class="chip">Red Flag #${n}${PREVIEW ? ' · preview' : ''}</span><span class="chip">${right} of ${ROUNDS} fakes found</span></div>
      <h2>${head}</h2>
      <div class="big"><span class="pts" id="bigPts">${fmt(fresh && !calm ? 0 : sc)}</span><span class="of">of ${fmt(MAX)} points</span></div>
      <p class="emo" aria-label="Your rounds">${emo()}</p>
      ${sweep ? `<div class="badge"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="26" r="17" fill="#ffd23f" stroke="#a77c00" stroke-width="3"/><path d="M19 36V15" stroke="#2a1d00" stroke-width="3" stroke-linecap="round"/><path d="M20 16h12l-3 4.5 3 4.5H20z" fill="#ff3b3b" stroke="#2a1d00" stroke-width="2" stroke-linejoin="round"/><path d="M16 3l5 10M32 3l-5 10" stroke="#ff3b3b" stroke-width="4"/></svg><div><b>Clean Sweep badge</b><span>All 5 fakes found in a row.</span></div></div>` : ''}
      ${CFG.REPLAY ? `<div class="row" style="margin-bottom:10px"><button class="btn red grow" id="again">Play again</button><button class="btn ghost" id="other">Another day</button></div>` : ''}
      <div class="row"><button class="btn yel grow" id="share">Share result</button><a class="btn ghost" href="/staircase">Play Staircase</a></div>
      ${PREVIEW ? '<p class="next">Preview mode: nothing is saved and stats are not counted.</p>' : statsHTML()}
      <p class="next">New statements in <b id="cd">${hms(msToMidnight())}</b></p>
      <ul class="review">${P.map((R, i) => { const r = st.r[i]; return `<li class="${r.ok ? 'ok' : 'no'}"><span class="n">${i + 1}</span><div>Fake: <s>${esc(R.f)}</s><span class="a">${esc(R.fix)}</span></div></li>`; }).join('')}</ul>
      <p class="more">Think one of these is wrong? Email <a href="mailto:redlinetrivia@gmail.com?subject=Red%20Flag%20%23${n}">redlinetrivia@gmail.com</a>.</p></div>`;
    $('#share').addEventListener('click', share);
    if (CFG.REPLAY) { $('#again').addEventListener('click', () => restart(n)); $('#other').addEventListener('click', () => restart(n % D.puzzles.length + 1)); }
    if (fresh && !calm) { const b = $('#bigPts'), t0 = performance.now(); const step = now => { const q = Math.min(1, (now - t0) / 900); b.textContent = fmt(sc * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    if (fresh) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    clearInterval(cdT);
    cdT = setInterval(() => { const ms = msToMidnight(), c = $('#cd'); if (c) c.textContent = hms(ms); if (ms < 1000 && !PREVIEW && !CFG.REPLAY) setTimeout(() => location.reload(), 1500); }, 1000);
  }
  // Replays (only when RF_CONFIG.REPLAY is on, as in the private preview)
  function restart(num) {
    clearInterval(cdT);
    n = num; P = D.puzzles[(n - 1) % D.puzzles.length];
    st = { r: [], t0: 0 }; save();
    $('#no').textContent = '#' + n;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    ask(true);
  }

  // ---------- timer switch (relaxed mode for families) ----------
  const clockBtn = $('#clockBtn');
  const showClock = () => { clockBtn.classList.toggle('off', relaxed); clockBtn.setAttribute('aria-pressed', String(!relaxed)); clockBtn.title = relaxed ? 'Timer is off' : 'Timer is on'; };
  showClock();
  clockBtn.addEventListener('click', () => {
    relaxed = !relaxed; S.set('relaxed', relaxed); showClock();
    toast(relaxed ? 'Timer off: take your time.' : `Timer on: ${MAXT} seconds a round.`);
    if (st && st.r.length < ROUNDS && !busy && D) { st.t0 = 0; save(); ask(); }
  });

  // ---------- dialogs (the clock pauses while one is open) ----------
  const open = d => { if (st && st.t0 && !pausedAt) pausedAt = Date.now(); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); };
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close ? d.close() : d.removeAttribute('open'); });
    d.addEventListener('close', () => { if (pausedAt && st && st.t0) { st.t0 += Date.now() - pausedAt; save(); } pausedAt = 0; });
  });
  $('#helpBtn').addEventListener('click', () => open($('#help')));
  $('#statsBtn').addEventListener('click', () => { $('#statsBody').innerHTML = statsHTML(); open($('#statsD')); });

  // ---------- start ----------
  fetch('data/redflag.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(data => {
    D = data;
    const live = dayNum(ymd(new Date())) - dayNum(D.start) + 1;
    n = PREVIEW || Math.max(1, live);
    P = D.puzzles[(n - 1) % D.puzzles.length];
    $('#no').textContent = (PREVIEW ? 'Preview ' : '') + '#' + n;
    st = S.get('p' + n, null) || { r: [], t0: 0 };
    if (st.r.length >= ROUNDS) return done(false);
    ask();
    if (!S.get('seen', false) && !PREVIEW) { S.set('seen', true); open($('#help')); }
  }).catch(() => {
    card.innerHTML = '<div class="loading">We couldn\'t load today\'s statements. Check your connection and <a href="">try again</a>.</div>';
  });
})();
