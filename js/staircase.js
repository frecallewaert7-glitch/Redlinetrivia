/* Staircase: a daily trivia climb. Step k needs an answer of k letters or digits.
   Data: data/staircase.json. Progress and stats stay in this browser (localStorage, prefix rlstair1:). */
(function () {
  'use strict';
  const CFG = window.ST_CONFIG || {};
  const TZ = CFG.RESET_TZ || 'Europe/Brussels';
  const KEY = 'rlstair1:';
  const STEPS = 8;
  const $ = s => document.querySelector(s);
  const card = $('#card'), sceneSteps = $('#steps'), man = $('#man'), fx = $('#fx');
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const half = v => (v % 1 ? (Math.floor(v) || '') + '½' : String(v));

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

  // ---------- scene geometry ----------
  const X = i => 20 + i * 40, TOPY = i => 250 - i * 24;
  const foot = i => i >= STEPS ? [352, 58] : [X(i) + 20, TOPY(i)];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const stepEls = [];
  function buildScene() {
    const stars = $('#stars');
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 34; i++) { const x = rnd() * 340, y = 6 + rnd() * (220 - x * 0.45); el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (0.5 + rnd()).toFixed(2), opacity: (0.15 + rnd() * 0.5).toFixed(2) }, stars); }
    for (let i = 0; i < STEPS; i++) {
      const x = X(i), y = TOPY(i), h = 290 - y;
      const g = el('g', { class: 'step' }, sceneSteps);
      el('rect', { class: 'gap', x: x + 1, y: y + 1, width: 38, height: h - 2 }, g);
      const f = el('g', { class: 'fall' }, g);
      el('rect', { class: 'body', x, y, width: 40, height: h }, f);
      el('rect', { class: 'cap', x, y, width: 40, height: 6 }, f);
      el('path', { class: 'crack', d: `M${x + 8} ${y + 6}l7 9-5 7 9 8-4 9 7 10` }, f);
      el('rect', { class: 'glow', x: x + 1.5, y: y + 1.5, width: 37, height: h - 3, rx: 2 }, f);
      const t = el('text', { class: 'num', x: x + 20, y: y + 24 }, f); t.textContent = i + 1;
      stepEls.push(g);
    }
  }
  const anims = [];
  const track = a => { anims.push(a); a.addEventListener('finish', () => anims.splice(anims.indexOf(a), 1)); return a; };
  const skipAnims = () => anims.slice().forEach(a => { try { a.finish(); } catch (e) { /* */ } });
  const placeMan = (i, pose) => { const [x, y] = foot(i); man.style.transform = `translate(${x}px,${y}px)`; man.dataset.pose = pose || (i >= STEPS ? 'cheer' : 'stand'); };
  function hop(from, to, big) {
    const [x0, y0] = foot(from), [x1, y1] = foot(to), end = to >= STEPS ? 'cheer' : 'stand';
    if (calm || !man.animate) return placeMan(to, end);
    man.dataset.pose = 'jump';
    const top = Math.min(y0, y1) - (big ? 44 : 24), mx = (x0 + x1) / 2;
    const a = track(man.animate([
      { transform: `translate(${x0}px,${y0}px)`, easing: 'cubic-bezier(.3,.7,.5,1)' },
      { transform: `translate(${mx}px,${top}px)`, easing: 'cubic-bezier(.5,0,.7,.4)', offset: 0.5 },
      { transform: `translate(${x1}px,${y1}px)` }], { duration: big ? 720 : 520, delay: big ? 130 : 0, fill: 'backwards' }));
    placeMan(to, 'jump');
    a.addEventListener('finish', () => { man.dataset.pose = end; });
  }
  function crumble(i) {
    const g = stepEls[i]; g.classList.remove('cur'); g.classList.add('cracking');
    if (calm || !g.animate) { g.classList.add('gone'); return; }
    const f = g.querySelector('.fall');
    const a = track(f.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(4px,150px) rotate(11deg)', opacity: 0 }], { duration: 700, delay: 150, easing: 'cubic-bezier(.5,0,.9,.5)' }));
    for (let k = 0; k < 5; k++) {
      const r = el('rect', { x: X(i) + 6 + k * 7, y: TOPY(i) + 2, width: 4 + (k % 2) * 2, height: 4, fill: k % 2 ? '#fff' : '#ff3b3b' }, fx);
      track(r.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(k - 2) * 9}px,${60 + k * 14}px) rotate(${k * 40}deg)`, opacity: 0 }], { duration: 640, delay: 120, easing: 'ease-in', fill: 'forwards' }))
        .addEventListener('finish', () => r.remove());
    }
    a.addEventListener('finish', () => g.classList.add('gone'));
  }
  function confetti() {
    if (calm || !fx.animate) return;
    const cols = ['#ffd23f', '#ff3b3b', '#3ee08b', '#fff', '#b77bff'];
    for (let k = 0; k < 28; k++) {
      const r = el('rect', { x: 376, y: 30, width: 4, height: 7, fill: cols[k % 5] }, fx), ang = (k / 28) * Math.PI * 2, d = 40 + (k % 4) * 18;
      track(r.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d + 40}px) rotate(${k * 47}deg)`, opacity: 0 }], { duration: 1100, delay: 250, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }))
        .addEventListener('finish', () => r.remove());
    }
  }

  // ---------- game state ----------
  let D, P, n, st; // data, puzzle (8 steps), puzzle number, saved state {r:[], tries, hint}
  const kindOf = s => { const a = s.a.map(norm); return a.every(x => /^\d+$/.test(x)) ? 'digit' : a.some(x => /\d/.test(x)) ? 'character' : 'letter'; };
  const scoreOf = r => r.reduce((t, x) => t + (x.v === 'clean' ? 1 : x.v === 'half' ? 0.5 : 0), 0);
  const save = () => S.set('p' + n, st);
  function paintSteps(cur) {
    stepEls.forEach((g, i) => {
      const r = st.r[i];
      g.setAttribute('class', 'step' + (r ? (r.v === 'broken' ? ' gone' : ' ' + r.v) : i === cur ? ' cur' : ''));
    });
    $('#score').innerHTML = `${half(scoreOf(st.r))}<small>/8</small>`;
  }

  function ask(user) {
    const i = st.r.length, s = P[i], k = i + 1, kind = kindOf(s);
    paintSteps(i);
    const triesLeft = s.hard ? 2 - st.tries : 1;
    card.innerHTML = `
      <div class="chips"><span class="chip">Step ${k} of 8</span><span class="chip k">${k} ${kind}${k > 1 ? 's' : ''}</span>${s.hard ? `<span class="chip hard">Hard · ${triesLeft === 2 ? '2 guesses' : 'last guess'}</span>` : ''}</div>
      <p class="q" id="qText">${esc(s.q)}</p>
      <div class="boxwrap"><div class="boxes pop" id="boxes">${'<span class="box"></span>'.repeat(k)}</div>
        <input id="ans" type="text" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-labelledby="qText" aria-describedby="hintLine"></div>
      <p class="hint" id="hintLine">${st.hint ? hintText(s) : (st.tries ? 'Not quite. One more guess.' : `Type ${k} ${kind}${k > 1 ? 's' : ''}. Spaces don't count.`)}</p>
      <div class="row">
        <button class="btn red grow" id="go" disabled>Climb</button>
        <button class="btn ghost" id="rev" ${st.hint ? 'disabled' : ''}>Reveal a letter <small style="opacity:.7">(½)</small></button>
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
    draw();
    // Phones: only open the keyboard after a tap (Next step), so the first view shows the whole staircase
    if (user || matchMedia('(pointer: fine)').matches) inp.focus({ preventScroll: true });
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

  function finishStep(v, typed) {
    skipAnims();
    const i = st.r.length, s = P[i], k = i + 1;
    st.r.push({ v, t: typed }); st.tries = 0; st.hint = false; save();
    const g = stepEls[i];
    if (v === 'broken') { crumble(i); hop(i, i + 1, true); } else { g.setAttribute('class', 'step ' + v); hop(i, i + 1, false); }
    $('#score').innerHTML = `${half(scoreOf(st.r))}<small>/8</small>`;
    const hit = s.a.find(a => norm(a) === typed) || (s.x || []).find(a => norm(a) === typed);
    const others = s.a.filter(a => norm(a) !== typed);
    const verdict = v === 'clean' ? ['ok', 'Clean step!'] : v === 'half' ? ['half', 'Half a step'] : ['no', typed ? 'The step crumbled' : 'Leap of faith'];
    const sub = v === 'broken'
      ? `${s.a.length > 1 ? 'Possible answers' : 'Answer'}: <b>${s.a.map(esc).join(', ')}</b>`
      : others.length ? `Also right: ${others.map(esc).join(', ')}` : `${esc(hit || s.a[0])}: that's the one.`;
    const shown = typed || norm(s.a[0]);
    card.innerHTML = `
      <div class="chips"><span class="chip">Step ${k} of 8</span>${s.hard ? '<span class="chip hard">Hard</span>' : ''}</div>
      <p class="q">${esc(s.q)}</p>
      <div class="boxwrap"><div class="boxes ${verdict[0]}">${[...shown].map(c => `<span class="box">${esc(c)}</span>`).join('')}</div></div>
      <p class="msg"><span class="v ${verdict[0]}">${verdict[1]}</span><span class="s">${sub}</span></p>
      <div class="row"><button class="btn ${k === STEPS ? 'yel' : 'red'} grow" id="next">${k === STEPS ? 'See your climb' : 'Next step'} <svg class="ic" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
    const nx = $('#next');
    nx.addEventListener('click', () => { skipAnims(); st.r.length >= STEPS ? done(true) : ask(true); });
    nx.focus({ preventScroll: true });
    if (st.r.length >= STEPS) recordFinish();
  }

  function recordFinish() {
    if (PREVIEW) return;
    const sc = scoreOf(st.r), clean = st.r.every(x => x.v === 'clean');
    const t = S.get('stats', { played: 0, clean: 0, streak: 0, best: 0, last: 0, sum: 0 });
    if (t.last === n) return;
    t.streak = t.last === n - 1 ? t.streak + 1 : 1; t.best = Math.max(t.best, t.streak);
    t.played++; t.sum += sc; if (clean) t.clean++; t.last = n;
    S.set('stats', t);
    S.set('today', { date: ymd(new Date()), n, done: true, score: half(sc) });
  }
  function statsHTML() {
    const t = S.get('stats', { played: 0, clean: 0, streak: 0, best: 0, last: 0, sum: 0 });
    const streak = t.last >= n - 1 ? t.streak : 0;
    return `<div class="stats">
      <div class="stat"><b>${t.played}</b><span>Climbs</span></div>
      <div class="stat"><b>${streak}</b><span>Day streak</span></div>
      <div class="stat"><b>${t.best}</b><span>Best streak</span></div>
      <div class="stat"><b>${t.clean}</b><span>Clean climbs</span></div></div>
      ${t.played ? `<p class="next" style="margin-top:0">Average: <b>${(t.sum / t.played).toFixed(1).replace('.0', '')}</b> of 8 points</p>` : ''}`;
  }

  const EMO = { clean: '🟩', half: '🟨', broken: '🟥' };
  function shareText() {
    const sc = scoreOf(st.r), clean = st.r.every(x => x.v === 'clean');
    return `🪜 Staircase #${n} · ${half(sc)}/8${clean ? ' · Clean climb 🏆' : ''}\n${st.r.map(x => EMO[x.v]).join('')}\n${CFG.SITE_URL || location.host + location.pathname}`;
  }
  async function share() {
    const text = shareText();
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('Result copied. Paste it anywhere!'); }
    catch (e) { window.prompt('Copy your result:', text); }
  }
  let toastT;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

  let cdT;
  function done(fresh) {
    paintSteps(-1); placeMan(STEPS, 'cheer');
    const sc = scoreOf(st.r), clean = st.r.every(x => x.v === 'clean');
    if (fresh && clean) confetti();
    const head = clean ? 'Clean climb!' : sc >= 6 ? 'Great climb!' : sc >= 4 ? 'Good climb' : 'Tough staircase';
    card.innerHTML = `<div class="fin">
      <div class="chips"><span class="chip">Staircase #${n}${PREVIEW ? ' · preview' : ''}</span></div>
      <h2>${head}</h2>
      <div class="big"><span class="pts">${half(sc)}<small> / 8</small></span></div>
      <p class="emo" aria-label="Your steps">${st.r.map(x => EMO[x.v]).join('')}</p>
      ${clean ? `<div class="badge"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="26" r="17" fill="#ffd23f" stroke="#a77c00" stroke-width="3"/><path d="M15 33h5v-5h5v-5h5v-5h5" fill="none" stroke="#2a1d00" stroke-width="3.2" stroke-linejoin="round"/><path d="M16 3l5 10M32 3l-5 10" stroke="#ff3b3b" stroke-width="4"/></svg><div><b>Clean Climb badge</b><span>All 8 steps, no hints, first try.</span></div></div>` : ''}
      <div class="row"><button class="btn yel grow" id="share">Share result</button><a class="btn ghost" href="/brakepoint" style="text-decoration:none">Play Brake Point</a></div>
      ${PREVIEW ? '<p class="next">Preview mode: nothing is saved and stats are not counted.</p>' : statsHTML()}
      <p class="next">Next staircase in <b id="cd">${hms(msToMidnight())}</b></p>
      <ul class="review">${P.map((s, i) => { const r = st.r[i]; return `<li class="${r.v}"><span class="n">${i + 1}</span><div><q>${esc(s.q)}</q><span class="a">${r.v === 'broken' ? (r.t ? `You said ${esc(r.t)} · ` : '') : ''}${s.a.length > 1 ? 'Answers' : 'Answer'}: <b>${s.a.map(esc).join(', ')}</b></span></div></li>`; }).join('')}</ul>
      <p class="more">Spotted a wrong answer? Email <a href="mailto:redlinetrivia@gmail.com?subject=Staircase%20%23${n}">redlinetrivia@gmail.com</a>.</p></div>`;
    $('#share').addEventListener('click', share);
    clearInterval(cdT);
    cdT = setInterval(() => { const ms = msToMidnight(), c = $('#cd'); if (c) c.textContent = hms(ms); if (ms < 1000 && !PREVIEW) setTimeout(() => location.reload(), 1500); }, 1000);
  }

  // ---------- dialogs ----------
  const open = d => { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); };
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close ? d.close() : d.removeAttribute('open'); });
    d.addEventListener('close', () => { const a = $('#ans'); if (a) a.focus({ preventScroll: true }); });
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
    st = S.get('p' + n, null) || { r: [], tries: 0, hint: false };
    if (st.r.length >= STEPS) return done(false);
    paintSteps(st.r.length); placeMan(st.r.length);
    ask();
    if (!S.get('seen', false) && !PREVIEW) { S.set('seen', true); open($('#help')); }
  }).catch(() => {
    card.innerHTML = '<div class="loading">We couldn\'t load today\'s staircase. Check your connection and <a href="">try again</a>.</div>';
  });
})();
