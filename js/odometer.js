/* Odometer: endless. Guess how many times the average person says a word in their whole life.
   Data: data/odometer.json {cats, w:[[word, lifetimeCount, catIdx]]}, built by dev/build/odometer/.
   Two games: "Guess the count" (3 engines, combo up to x3) and "More or less" (one mistake ends the run).
   Optional Twitch chat: reads public chat anonymously (read-only) so chat can play along. */
(function () {
  'use strict';
  const CFG = window.OD_CONFIG || {};
  const K = RLKit({ key: 'rlodo1:', name: 'Odometer', site: CFG.SITE_URL });
  const { $, esc, fmt, S, toast, flash, shake, fly, confetti, countUp, open } = K;
  const LO = 1, HI = 6;                      // gauge covers 10^1 .. 10^6
  const LIFE_YEARS = 75;
  const r2 = x => { if (x < 10) return Math.round(x); const d = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / d) * d; };
  const short = x => x >= 1e6 ? (x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : x >= 1e3 ? (x / 1e3).toFixed(x >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(x);
  const ratio = (g, a) => Math.max(g / a, a / g);
  const rx = r => (r < 100 ? r.toFixed(1) : fmt(Math.round(r))) + '×';
  const TIERS = [ // [max ratio, base points, label, emoji]
    [1.25, 1000, 'BULLSEYE!', '🟩'], [1.6, 800, 'SO CLOSE!', '🟩'], [2.5, 500, 'NICE!', '🟨'], [5, 250, 'OKAY', '🟧'], [10, 100, 'WAY OFF', '🟧']];
  const tierOf = r => { for (let i = 0; i < TIERS.length; i++) if (r <= TIERS[i][0]) return i; return 5; };

  let D, W = [], byVal = [];
  let mode = S.get('mode', 'odo');
  let G = null;                              // current run
  const recent = S.get('recent', []);
  const recentSet = new Set(recent);
  const remember = w => { recent.push(w); recentSet.add(w); while (recent.length > 1500) recentSet.delete(recent.shift()); S.set('recent', recent); };
  const stats = Object.assign({ runs: 0, best: 0, words: 0, bulls: 0, hlRuns: 0, hlBest: 0 }, S.get('stats', {}));
  const saveStats = () => S.set('stats', stats);

  function pick(filter) {
    for (let t = 0; t < 400; t++) {
      const x = W[Math.floor(Math.random() * W.length)];
      if (recentSet.has(x.w) && t < 300) continue;
      if (filter && !filter(x)) continue;
      return x;
    }
    return W[Math.floor(Math.random() * W.length)];
  }
  // a different word with about the same count, for "as often as" facts
  function twin(x) {
    let lo = 0, hi = byVal.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (byVal[m].n < x.n) lo = m + 1; else hi = m; }
    const near = [];
    for (let i = Math.max(0, lo - 6); i < Math.min(byVal.length, lo + 6); i++) { const y = byVal[i]; if (y.w !== x.w && y.c !== x.c && ratio(y.n, x.n) < 1.15) near.push(y); }
    return near.length ? near[Math.floor(Math.random() * near.length)] : null;
  }

  // ---------- gauge ----------
  const CX = 200, CY = 200, R = 168;
  const ang = v => 210 - (Math.min(HI, Math.max(LO, v)) - LO) / (HI - LO) * 240;  // degrees, math convention
  const pt = (a, r) => [CX + r * Math.cos(a * Math.PI / 180), CY - r * Math.sin(a * Math.PI / 180)];
  function arc(a0, a1, r) { const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a0 - a1 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; }
  function gaugeSVG() {
    const cols = ['#4aa8ff', '#3ee08b', '#ffd23f', '#ff8a1f', '#ff3b3b'];
    let s = `<svg class="gauge" viewBox="0 0 400 300" role="img" aria-label="Guess gauge from 10 to 1 million">`;
    s += `<path d="${arc(212, -32, R + 14)}" fill="none" stroke="#0d0a1c" stroke-width="34" stroke-linecap="round"/>`;
    for (let d = 0; d < 5; d++) s += `<path d="${arc(ang(LO + d) - 0.8, ang(LO + d + 1) + 0.8, R + 8)}" fill="none" stroke="${cols[d]}" stroke-width="12" opacity=".9"/>`;
    for (let d = LO; d <= HI; d++) {
      for (let m = 1; m < 10 && (d < HI || m === 1); m++) {
        const v = d + Math.log10(m), a = ang(v), major = m === 1, [x0, y0] = pt(a, R - (major ? 18 : 9)), [x1, y1] = pt(a, R);
        s += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${major ? '#fff' : '#6f689a'}" stroke-width="${major ? 4 : 2}" stroke-linecap="round"/>`;
      }
      const [tx, ty] = pt(ang(d), R - 38);
      s += `<text class="tl" x="${tx.toFixed(1)}" y="${(ty + 5).toFixed(1)}" text-anchor="middle">${short(Math.pow(10, d))}</text>`;
    }
    s += `<g class="needle ans" id="nA" style="opacity:0"><path d="M194 202 200 38 206 202z" fill="#3ee08b" stroke="#0d0a1c" stroke-width="2.5" style="filter:drop-shadow(0 0 6px #3ee08b)"/></g>`;
    s += `<g class="needle" id="nG"><path d="M195 204 200 40 205 204z" fill="#fff" stroke="#0d0a1c" stroke-width="2.5"/></g>`;
    s += `<circle cx="200" cy="200" r="15" fill="#2b2350" stroke="#0d0a1c" stroke-width="4"/><circle cx="200" cy="200" r="5" fill="#ff5e7e"/>`;
    return s + '</svg>';
  }
  const rot = (el, v) => { el.style.transform = `rotate(${(90 - ang(v)).toFixed(2)}deg)`; };

  // ---------- rolling digits ----------
  function odoHTML(n) {
    const s = fmt(n); let h = '<div class="odo" aria-hidden="true">', i = 0;
    for (const ch of s) {
      if (ch === ',') { h += '<div class="c sep">,</div>'; continue; }
      let col = ''; for (let k = 0; k < 30; k++) col += `<span>${k % 10}</span>`;
      h += `<div class="c${i === 0 ? ' hi' : ''}"><div class="s" data-d="${ch}" data-i="${i++}">${col}</div></div>`;
    }
    return h + `</div><span class="sr" style="position:absolute;left:-9999px">${fmt(n)}</span>`;
  }
  function rollOdo() {
    document.querySelectorAll('.odo .s').forEach(el => {
      const d = +el.dataset.d, i = +el.dataset.i;
      el.style.transitionDuration = (K.calm ? 0 : 1.1 + i * 0.22) + 's';
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translateY(${-(20 + d) / 30 * 100}%)`; }));
    });
  }

  // ---------- facts ----------
  function facts(x) {
    const out = [], perDay = x.n / (LIFE_YEARS * 365.25);
    if (perDay >= 1.5) out.push(['🗓️', `That's about <b>${fmt(Math.round(perDay))} times a day</b>.`]);
    else if (perDay >= 1 / 45) { const d = Math.round(1 / perDay); out.push(['🗓️', d <= 1 ? 'That\'s about <b>once a day</b>.' : `That's about <b>once every ${d} days</b>.`]); }
    else { const y = Math.round(x.n / LIFE_YEARS); out.push(['🗓️', y <= 1 ? 'That\'s about <b>once a year</b>.' : `That's about <b>${y} times a year</b>.`]); }
    const age = S.get('age', 0);
    if (age) {
      const f = (age - 1.5) / LIFE_YEARS;
      out.push(['🧍', f >= 1 ? `At ${age}, you've passed the lifetime average. Legend.` : `At ${age}, you've already said it about <b>${fmt(r2(x.n * Math.max(0, f)))}</b> times.`]);
    }
    const t = twin(x);
    if (t) out.push(['⚖️', `About as often as “<b>${esc(t.w)}</b>”.`]);
    return `<ul class="facts">${out.map(f => `<li><span class="em" aria-hidden="true">${f[0]}</span><span>${f[1]}</span></li>`).join('')}</ul>`;
  }

  // ---------- strip ----------
  function strip() {
    const lv = $('#lives');
    if (mode === 'odo') {
      $('#livesL').textContent = 'Engines';
      lv.innerHTML = [0, 1, 2].map(i => `<span class="life ${i < G.lives ? 'on' : 'dead'}" title="Engine"><svg style="color:${i < G.lives ? '#ff5e7e' : '#6f689a'}"><use href="#i-engine"/></svg></span>`).join('');
      $('#score').innerHTML = `${fmt(G.score)}<small>points</small>`;
      const c = $('#combo'); c.hidden = G.combo < 2; c.textContent = 'COMBO ×' + mult(G.combo).toString().replace('.5', '½');
    } else {
      $('#livesL').textContent = 'Best streak';
      lv.innerHTML = `<span class="combo" style="color:#fff;background:#0d0a1c;border-color:#2e2654">${fmt(stats.hlBest)}</span>`;
      $('#combo').hidden = true;
      $('#score').innerHTML = `${fmt(G.streak)}<small>streak</small>`;
    }
  }
  const mult = c => Math.min(3, c < 2 ? 1 : 1 + 0.5 * (c - 1));

  // ---------- guess the count ----------
  function newOdo() { G = { lives: 3, score: 0, combo: 0, hist: [], best: null }; strip(); nextOdo(); }
  function nextOdo() {
    const x = G.cur = pick(); G.phase = 'guess'; G.v = 3.5;
    if (Chat.on) Chat.startRound('odo');
    $('#card').innerHTML = `
      <div class="chips" style="justify-content:center"><span class="chip k">Word ${G.hist.length + 1}</span></div>
      <div class="word"><q>${esc(x.w)}</q></div>
      <p class="ask">How many times does the average person say this word in their <b>whole life</b>?</p>
      <div class="gaugewrap">${gaugeSVG()}<div class="readout"><b id="ro"></b><small>times</small></div></div>
      <div class="slide"><button class="nud" id="dn" aria-label="Lower">−</button><input type="range" id="sl" min="0" max="1000" step="1" aria-label="Your guess"><button class="nud" id="up" aria-label="Higher">+</button></div>
      <div class="row"><button class="btn acc grow" id="lock">Lock it in</button></div>
      <p class="hint">Tip: “dog” counts “dogs” too.</p>`;
    const sl = $('#sl');
    sl.value = Math.round((G.v - LO) / (HI - LO) * 1000);
    const upd = () => { G.v = LO + sl.value / 1000 * (HI - LO); G.guess = r2(Math.pow(10, G.v)); $('#ro').textContent = fmt(G.guess); rot($('#nG'), G.v); sl.setAttribute('aria-valuetext', fmt(G.guess) + ' times'); };
    sl.addEventListener('input', upd);
    $('#dn').addEventListener('click', () => { sl.value = Math.max(0, +sl.value - 10); upd(); });
    $('#up').addEventListener('click', () => { sl.value = Math.min(1000, +sl.value + 10); upd(); });
    $('#lock').addEventListener('click', lockOdo);
    upd();
  }
  function lockOdo() {
    if (G.phase !== 'guess') return;
    G.phase = 'reveal';
    const x = G.cur, g = G.guess, r = ratio(g, x.n), t = tierOf(r);
    remember(x.w);
    let pts = 0, lostLife = false;
    if (t <= 2) G.combo++; else G.combo = 0;
    if (t < 5) pts = Math.round(TIERS[t][1] * (t <= 2 ? mult(G.combo) : 1));
    else { G.lives--; lostLife = true; }
    G.score += pts;
    G.hist.push({ w: x.w, n: x.n, g, r, t });
    if (!G.best || r < G.best.r) G.best = { w: x.w, r };
    stats.words++; if (t === 0) stats.bulls++; saveStats();
    const chatLine = Chat.on ? Chat.endRound('odo', x.n) : '';
    const label = t < 5 ? TIERS[t][2] : (g > x.n ? 'ENGINE BLOWN!' : 'STALLED!');
    const how = r < 1.05 ? 'Spot on.' : `You were <b>${rx(r)}</b> too ${g > x.n ? 'high' : 'low'}.`;
    const nA = $('#nA'); nA.style.opacity = 1; rot(nA, LO); requestAnimationFrame(() => requestAnimationFrame(() => rot(nA, Math.log10(x.n))));
    document.querySelectorAll('#sl,#dn,#up').forEach(e => { e.disabled = true; });
    $('.hint').remove();
    const lock = $('#lock').closest('.row');
    lock.outerHTML = `${odoHTML(x.n)}
      <div class="verdict"><span class="v t${t}">${label}</span><span class="s">You said <b>${fmt(g)}</b>. ${how}${pts ? ` <b style="color:var(--yel)">+${fmt(pts)}</b>` : ''}</span></div>
      ${chatLine}${facts(x)}
      <div class="row"><button class="btn acc grow" id="next">${G.lives ? 'Next word' : 'See your run'}</button></div>`;
    rollOdo();
    $('#next').focus({ preventScroll: true });
    $('#next').addEventListener('click', () => G.lives ? nextOdo() : overOdo());
    setTimeout(() => {
      strip();
      if (pts) fly('+' + fmt(pts), t <= 1 ? 'var(--green)' : 'var(--yel)');
      if (t === 0) { confetti(); }
      if (lostLife) { flash(); shake($('#card')); const l = document.querySelectorAll('.life')[G.lives]; if (l) l.classList.add('boom'); }
      if (G.combo >= 2) $('#combo').classList.add('pop');
    }, K.calm ? 0 : 900);
  }
  function overOdo() {
    G.phase = 'over';
    stats.runs++;
    const nb = G.score > stats.best && G.score > 0; if (nb) stats.best = G.score; saveStats();
    const emo = G.hist.map(h => h.t < 5 ? TIERS[h.t][3] : '💥');
    $('#card').innerHTML = `<div class="fin">
      <h2>Run over</h2>
      <div class="big"><span class="pts" id="finPts">0</span><span class="of">points · ${G.hist.length} words</span>${nb ? '<span class="newbest">NEW BEST!</span>' : ''}</div>
      <p class="emo">${emo.join('')}</p>
      ${Chat.on ? Chat.summary() : ''}
      <ul class="review">${G.hist.map((h, i) => `<li class="${h.t <= 1 ? 'ok' : h.t <= 4 ? 'mid' : 'no'}"><span class="n">${i + 1}</span><span><b>${esc(h.w)}</b><span class="a">${fmt(h.n)} times · you said ${fmt(h.g)}</span></span><span class="p">${rx(h.r)}</span></li>`).join('')}</ul>
      <p class="next">Your best run: <b>${fmt(stats.best)}</b> points</p>
      <div class="row" style="margin-top:14px"><button class="btn acc grow" id="again">Play again</button><button class="btn yel grow" id="share">Share result</button></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="toHL">Try More or less</button></div></div>`;
    countUp($('#finPts'), G.score);
    if (nb) confetti();
    const row = emo.length > 24 ? emo.slice(0, 24).join('') + '…' : emo.join('');
    $('#again').addEventListener('click', newOdo);
    $('#toHL').addEventListener('click', () => setMode('hl'));
    $('#share').addEventListener('click', () => K.share(`⏱️ ODOMETER · ${fmt(G.score)} pts · ${G.hist.length} words\n${row}\nHow often do YOU say “${G.hist[0].w}”? ${K.site()}`));
    $('#again').focus({ preventScroll: true });
  }

  // ---------- more or less ----------
  const fair = (a, b) => { const r = ratio(a.n, b.n); return r >= 2.5 && r <= 300; };
  function newHL() { G = { streak: 0, hist: [] }; G.left = pick(); strip(); nextHL(); }
  function nextHL() {
    const L = G.left, R = G.right = pick(x => x.w !== L.w && fair(L, x)); G.phase = 'guess';
    if (Chat.on) Chat.startRound('hl');
    $('#card').innerHTML = `
      <p class="ask" style="margin:0 0 12px">Does the average person say the second word <b>more</b> or <b>less</b> often?</p>
      <div class="duel">
        <div class="side"><div class="w">${esc(L.w)}</div><div class="n">${fmt(L.n)}</div><small>times in a life</small></div>
        <div class="vs">VS</div>
        <div class="side" id="rs"><div class="w">${esc(R.w)}</div><div class="n q" id="rn">?</div><small>times in a life</small></div>
      </div>
      <div class="hl"><button class="btn more" id="more"><svg class="ic"><use href="#i-up"/></svg>More</button><button class="btn less" id="less"><svg class="ic"><use href="#i-dn"/></svg>Less</button></div>
      <p class="hint"><span class="kbd">↑</span> more · <span class="kbd">↓</span> less</p>`;
    $('#more').addEventListener('click', () => answerHL(true));
    $('#less').addEventListener('click', () => answerHL(false));
  }
  function answerHL(more) {
    if (G.phase !== 'guess') return;
    G.phase = 'reveal';
    const L = G.left, R = G.right, ok = (R.n > L.n) === more;
    remember(R.w);
    const chatLine = Chat.on ? Chat.endRound('hl', R.n > L.n) : '';
    const rn = $('#rn'); rn.classList.remove('q'); countUp(rn, R.n, 800);
    document.querySelectorAll('#more,#less').forEach(b => { b.disabled = true; });
    setTimeout(() => {
      $('#rs').classList.add(ok ? 'ok' : 'no');
      const r = ratio(L.n, R.n);
      $('.hint').outerHTML = `<div class="verdict"><span class="v ${ok ? 't0' : 't5'}">${ok ? 'CORRECT!' : 'WRONG!'}</span><span class="s">“${esc(R.w)}” is said about <b>${rx(r)}</b> ${R.n > L.n ? 'more' : 'less'} often than “${esc(L.w)}”.</span></div>${chatLine}
        <div class="row" style="margin-top:12px"><button class="btn acc grow" id="next">${ok ? 'Next word' : 'See your run'}</button></div>`;
      G.hist.push({ L: L.w, R: R.w, ok });
      if (ok) { G.streak++; if (G.streak > stats.hlBest) { stats.hlBest = G.streak; saveStats(); } fly('+1', 'var(--green)'); if (G.streak % 10 === 0) confetti(); }
      else { flash(); shake($('#card')); }
      strip();
      $('#next').focus({ preventScroll: true });
      $('#next').addEventListener('click', () => { if (ok) { G.left = R; nextHL(); } else overHL(); });
    }, K.calm ? 0 : 850);
  }
  function overHL() {
    G.phase = 'over'; stats.hlRuns++; saveStats();
    const nb = G.streak > 0 && G.streak === stats.hlBest;
    $('#card').innerHTML = `<div class="fin"><h2>Run over</h2>
      <div class="big"><span class="pts" id="finPts">0</span><span class="of">in a row</span>${nb ? '<span class="newbest">BEST STREAK!</span>' : ''}</div>
      <p class="emo">${'🟩'.repeat(Math.min(G.streak, 30))}${G.streak > 30 ? '…' : ''}🟥</p>
      ${Chat.on ? Chat.summary() : ''}
      <p class="next">Your best streak: <b>${fmt(stats.hlBest)}</b></p>
      <div class="row" style="margin-top:14px"><button class="btn acc grow" id="again">Play again</button><button class="btn yel grow" id="share">Share result</button></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="toO">Try Guess the count</button></div></div>`;
    countUp($('#finPts'), G.streak, 600);
    $('#again').addEventListener('click', newHL);
    $('#toO').addEventListener('click', () => setMode('odo'));
    $('#share').addEventListener('click', () => K.share(`⏱️ ODOMETER · More or less\n${G.streak} in a row 🔥\nDo you say “${G.hist[0].R}” more than “${G.hist[0].L}”? ${K.site()}`));
    $('#again').focus({ preventScroll: true });
  }

  // ---------- Twitch chat (read-only, anonymous) ----------
  const Chat = {
    on: false, ws: null, ch: '', guesses: new Map(), votes: new Map(), open: false, kind: '', you: 0, them: 0, streak: 0, best: 0, retry: 0,
    parse(t) {
      t = t.toLowerCase().replace(/(\d)[ _](?=\d{3}\b)/g, '$1');
      const m = t.match(/(\d+(?:[.,]\d+)*)\s*(k|m|mil|million|thousand|grand)?\b/);
      if (!m) return 0;
      let s = m[1], u = m[2] || '';
      if (/^\d{1,3}([.,]\d{3})+$/.test(s) && !u) s = s.replace(/[.,]/g, ''); else s = s.replace(/,(?=\d{3}\b)/g, '').replace(',', '.');
      let v = parseFloat(s); if (!isFinite(v)) return 0;
      if (u === 'k' || u === 'thousand' || u === 'grand') v *= 1e3; else if (u) v *= 1e6;
      return v >= 1 && v <= 1e9 ? v : 0;
    },
    vote(t) {
      const w = t.trim().toLowerCase().split(/\s+/)[0].replace(/[!.?]+$/, '');
      if (['more', 'higher', 'high', 'h', 'up', '+', 'm', '⬆', '⬆️', '↑', '👆'].includes(w)) return 'm';
      if (['less', 'lower', 'low', 'l', 'down', '-', '⬇', '⬇️', '↓', '👇'].includes(w)) return 'l';
      return '';
    },
    connect(ch) {
      ch = (ch || '').trim().toLowerCase().replace(/^.*twitch\.tv\//, '').replace(/[^a-z0-9_]/g, '');
      this.close();
      if (!ch) { this.status(''); return; }
      this.ch = ch; S.set('chan', ch); this.on = true; this.status('Connecting to #' + ch + '…');
      let ws;
      try { ws = this.ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); } catch (e) { this.status('Could not reach Twitch.'); return; }
      ws.onopen = () => { ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); ws.send('JOIN #' + ch); };
      ws.onmessage = e => String(e.data).split('\r\n').forEach(l => this.line(l));
      ws.onclose = () => { if (this.ws !== ws) return; this.status('Chat disconnected. Reconnecting…'); this.render(); setTimeout(() => { if (this.ws === ws) this.connect(this.ch); }, Math.min(30000, 2000 * ++this.retry)); };
      this.render();
    },
    close() { if (this.ws) { const w = this.ws; this.ws = null; try { w.close(); } catch (e) { /* ignore */ } } this.on = false; this.render(); },
    line(l) {
      if (!l) return;
      if (l.startsWith('PING')) { this.ws.send('PONG' + l.slice(4)); return; }
      if (/ 366 /.test(l) || / JOIN #/.test(l)) { this.retry = 0; this.live = true; this.status('Connected to #' + this.ch + '. Chat can play!'); this.render(); return; }
      const m = l.match(/^:([^!]+)![^ ]+ PRIVMSG #[^ ]+ :(.*)$/);
      if (m) this.msg(m[1], m[2]);
    },
    msg(user, text) {
      if (!this.open) return;
      if (this.kind === 'odo') { const v = this.parse(text); if (v) { this.guesses.set(user, v); this.render(); } }
      else { const v = this.vote(text); if (v) { this.votes.set(user, v); this.render(); } }
    },
    startRound(kind) { this.kind = kind; this.open = true; this.guesses.clear(); this.votes.clear(); this.result = ''; this.render(); },
    median() { const a = [...this.guesses.values()].sort((x, y) => x - y); if (!a.length) return 0; const m = a.length >> 1; return a.length % 2 ? a[m] : Math.sqrt(a[m - 1] * a[m]); },
    endRound(kind, ans) {
      this.open = false;
      if (kind === 'odo') {
        const n = this.guesses.size; if (!n) { this.render(); return ''; }
        const med = r2(this.median()), r = ratio(med, ans), t = tierOf(r), pts = t < 5 ? TIERS[t][1] : 0;
        this.them += pts; this.you = G.score;
        this.result = `Chat said <b>${fmt(med)}</b> (${n} ${n === 1 ? 'guess' : 'guesses'}) · ${rx(r)} off${pts ? ' · +' + fmt(pts) : ''}`;
        this.render();
        return `<p class="src" style="color:var(--tw);font-size:14px">💬 ${this.result}</p>`;
      }
      const m = [...this.votes.values()].filter(v => v === 'm').length, n = this.votes.size; if (!n) { this.render(); return ''; }
      const chatMore = m * 2 >= n, ok = chatMore === ans;
      this.streak = ok ? this.streak + 1 : 0; this.best = Math.max(this.best, this.streak);
      this.result = `Chat went <b>${chatMore ? 'more' : 'less'}</b> (${Math.round((chatMore ? m : n - m) / n * 100)}% of ${n}) · ${ok ? 'right!' : 'wrong!'} Chat streak ${this.streak}`;
      this.render();
      return `<p class="src" style="color:var(--tw);font-size:14px">💬 ${this.result}</p>`;
    },
    summary() {
      if (mode === 'odo') return `<p class="src" style="color:var(--tw);font-size:15px">💬 You <b>${fmt(G.score)}</b> vs chat <b>${fmt(this.them)}</b>: ${G.score >= this.them ? 'you beat chat!' : 'chat wins this one.'}</p>`;
      return `<p class="src" style="color:var(--tw);font-size:15px">💬 Chat's best streak this session: <b>${this.best}</b></p>`;
    },
    status(t) { const el = $('#chanSt'); if (el) el.textContent = t; },
    render() {
      const el = $('#chat'); if (!el) return;
      if (!this.on) { el.hidden = true; return; }
      el.hidden = false; el.classList.toggle('live', !!this.live);
      let mid = '';
      if (this.open && this.kind === 'odo') { const n = this.guesses.size; mid = n ? `<span>${n} ${n === 1 ? 'guess' : 'guesses'} · middle guess <b>${fmt(r2(this.median()))}</b></span>` : '<span>Chat: type a number, like 5000 or 5k</span>'; }
      else if (this.open) { const n = this.votes.size, m = [...this.votes.values()].filter(v => v === 'm').length, pm = n ? Math.round(m / n * 100) : 50;
        mid = `<span>${n ? n + ' votes' : 'Chat: type more or less'}</span>${n ? `<div class="bar"><i style="width:${pm}%">${pm ? 'MORE ' + pm + '%' : ''}</i><i style="width:${100 - pm}%">${pm < 100 ? 'LESS ' + (100 - pm) + '%' : ''}</i></div>` : ''}`; }
      else if (this.result) mid = `<span>${this.result}</span>`;
      const vsc = mode === 'odo' ? `<span class="vsc">YOU ${short(G ? G.score : 0)} · CHAT ${short(this.them)}</span>` : `<span class="vsc">CHAT STREAK ${this.streak}</span>`;
      el.innerHTML = `<span class="dot"></span><b>#${esc(this.ch)}</b>${mid}${vsc}`;
    }
  };

  // ---------- modes, dialogs, keys ----------
  function setMode(m) {
    mode = m; S.set('mode', m);
    $('#tabO').setAttribute('aria-selected', m === 'odo'); $('#tabH').setAttribute('aria-selected', m === 'hl');
    Chat.them = 0; Chat.streak = 0;
    m === 'odo' ? newOdo() : newHL();
  }
  $('#tabO').addEventListener('click', () => mode !== 'odo' && setMode('odo'));
  $('#tabH').addEventListener('click', () => mode !== 'hl' && setMode('hl'));
  $('#helpBtn').addEventListener('click', () => open($('#help')));
  $('#statsBtn').addEventListener('click', () => {
    $('#statsBody').innerHTML = `<div class="stats"><div class="stat"><b>${fmt(stats.best)}</b><span>Best run</span></div><div class="stat"><b>${fmt(stats.runs)}</b><span>Runs</span></div>
      <div class="stat"><b>${fmt(stats.bulls)}</b><span>Bullseyes</span></div><div class="stat"><b>${fmt(stats.hlBest)}</b><span>Best streak</span></div></div>
      <p class="next" style="margin-top:0">You've guessed <b>${fmt(stats.words)}</b> words out of ${fmt(W.length)}.</p>`;
    open($('#statsD'));
  });
  $('#setBtn').addEventListener('click', () => { $('#age').value = S.get('age', '') || ''; $('#chan').value = Chat.ch || S.get('chan', ''); $('#chanGo').textContent = Chat.on ? 'Disconnect' : 'Connect'; open($('#setD')); });
  $('#ageSave').addEventListener('click', () => { const a = Math.round(+$('#age').value); if (a >= 3 && a <= 110) { S.set('age', a); toast('Saved. Facts now include you!'); } else { S.set('age', 0); toast('Age cleared.'); } });
  $('#chanGo').addEventListener('click', () => { const v = $('#chan').value; if (Chat.on && v.trim().toLowerCase() === Chat.ch) { Chat.close(); S.set('chan', ''); Chat.status('Disconnected.'); $('#chanGo').textContent = 'Connect'; return; } Chat.connect(v); $('#chanGo').textContent = Chat.on ? 'Disconnect' : 'Connect'; });
  $('#chan').addEventListener('keydown', e => { if (e.key === 'Enter') $('#chanGo').click(); });
  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input[type=text],input[type=number],dialog[open]')) return;
    if (!G || e.altKey || e.ctrlKey || e.metaKey) return;
    if (mode === 'odo' && G.phase === 'guess') {
      const sl = $('#sl');
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement !== sl) { e.preventDefault(); sl.value = +sl.value + (e.key === 'ArrowRight' ? 10 : -10); sl.dispatchEvent(new Event('input')); }
      if (e.key === 'Enter' && document.activeElement === document.body) { e.preventDefault(); lockOdo(); }
    }
    if (mode === 'hl' && G.phase === 'guess') { if (e.key === 'ArrowUp') { e.preventDefault(); answerHL(true); } if (e.key === 'ArrowDown') { e.preventDefault(); answerHL(false); } }
  });

  fetch('data/odometer.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    D = d; W = d.w.map(([w, n, c]) => ({ w, n, c })); byVal = W.slice().sort((a, b) => a.n - b.n);
    window.__OD = { W, Chat, get G() { return G; } };   // handle for tests
    setMode(mode === 'hl' ? 'hl' : 'odo');
    if (S.get('chan', '')) Chat.connect(S.get('chan', ''));
    if (!S.get('seen', false)) { S.set('seen', true); open($('#help')); }
  }).catch(e => { console.error(e); $('#card').innerHTML = '<div class="loading">We couldn\'t load the words. Check your connection and <a href="">try again</a>.</div>'; });
})();
