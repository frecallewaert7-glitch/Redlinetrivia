/* Keep Three (demo): pick a decade and a run (1 year, 3 years or the whole decade). Every year is 12 songs, one per month, shown as one board (Jan–Jun on top, Jul–Dec below).
   The songs play left to right. Each month you keep it or pass, without knowing what's next. You can keep 3.
   Once your 3 spots are full the year still plays on, so you hear what you missed. One Rewind per year.
   Music: YouTube's official embedded player (visible, never audio-only), each song started by the player's own click.
   Month facts: Billboard Hot 100 number-one lists and release dates (Wikipedia / Wikidata).
   Photos: Unsplash (free licence). Streamer-safe mode loads no audio. Optional Twitch chat votes keep/pass. */
(function () {
  'use strict';
  const CLIP = 18, KEEP = 3;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const TAG = {
    n1: '#1 in the US', still: 'Still #1 in the US', back: 'Back at #1 in the US',
    out: 'Out this month', alb: 'The album drops this month', climb: 'On its way to #1',
    uk: '#1 in the UK', xmas: 'Christmas #1 in the UK'
  };
  // years come from data/keepsix.json: {y, p (photo, optional), m: 12 × {t title, a artist, v YouTube id, s start second, k, c, pk}}
  // k 'peak' = peaked this month at #pk on chart c (US or UK), k 'in' = in the c top 10 this month; older keys use TAG
  const tagOf = s => s.c ? (s.k === 'in' ? `In the ${s.c} top 10` : s.pk === 1 ? `#1 in the ${s.c}` : `Peaked at #${s.pk} in the ${s.c}`) : (TAG[s.k] || '');
  const isNo1 = s => s.c ? s.k === 'peak' && s.pk === 1 : /^(n1|still|back|uk|xmas)$/.test(s.k);
  let ALL = [], YEARS = [];
  // film photos (Unsplash) per decade, used when a year has no photo of its own
  const DEC_P = {
    1970: ['1497942304796-b8bc2cc898f3', '1747746475794-fd3d19455db2', '1636792555214-50774e9ee4cd'],
    2000: ['1514607243887-af0ec1d11c4d', '1645730826845-cd2ddec9984f', '1708618480035-0b2e07c7add2']
  };
  const DECADES = [1970, 1980, 1990, 2000, 2010, 2020];
  const decOf = y => Math.floor(y / 10) * 10;
  const photo = Yr => Yr.p || (DEC_P[decOf(Yr.y)] || DEC_P[2000])[Yr.y % 3];
  const img = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=72&auto=format&fit=crop`;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rlsix1:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('rlsix1:' + k, JSON.stringify(v)); } catch (e) { /* no storage */ } }
  };
  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2400); }

  let safe = store.get('safe', false) === true;
  // state per month: undefined = not reached yet, k = kept, p = passed, r = rewound (kept later), m = missed (spots were full)
  let yi = 0, mi = 0, state = [], rewind = 1, done = false, all = [];
  let player = null, ready = false, queued = null, tick = null;
  const Y = () => YEARS[yi];
  const isKept = x => x === 'k' || x === 'r';
  const kept = () => state.filter(isKept).length;
  const full = () => kept() >= KEEP;

  // ---------- YouTube ----------
  function loadAPI() {
    if (window.YT && window.YT.Player) { makePlayer(); return; }
    window.onYouTubeIframeAPIReady = makePlayer;
    if (loadAPI.busy) return; loadAPI.busy = true;
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { loadAPI.busy = false; const i = $('.idle'); if (i) i.innerHTML = '<b>YouTube didn\'t load</b>Check your connection or turn on Streamer-safe.'; };
    document.head.appendChild(s);
  }
  function makePlayer() {
    if (!$('#yt') || player) return;
    player = new YT.Player('yt', {
      host: 'https://www.youtube-nocookie.com',
      playerVars: { playsinline: 1, rel: 0, controls: 1, fs: 0 },
      events: {
        onReady: () => { ready = true; if (queued) { const q = queued; queued = null; play(q); } },
        onStateChange: e => {
          const now = $('.now');
          if (e.data === YT.PlayerState.PLAYING) { now && now.classList.add('on'); startTick(); }
          else { now && now.classList.remove('on'); if (e.data === YT.PlayerState.ENDED) stopTick(true); }
        },
        onError: e => toast(e.data === 101 || e.data === 150 ? 'The label doesn\'t allow this song on other sites.' : 'This song can\'t play here.')
      }
    });
  }
  function play(song) {
    if (safe || !song) return;
    const idle = $('.idle'); if (idle) idle.remove();
    const nt = $('.now .nt'); if (nt) nt.innerHTML = `<b>${esc(song.t)}</b> · ${esc(song.a)}`;
    if (!ready) { queued = song; return; }
    player.loadVideoById({ videoId: song.v, startSeconds: song.s, endSeconds: song.s + CLIP });
  }
  function startTick() {
    clearInterval(tick);
    tick = setInterval(() => {
      const s = Y() && Y().m[mi], b = $('.tile.cur .bar i'); if (!b || !player || !s) return;
      b.style.width = Math.max(0, Math.min(1, (player.getCurrentTime() - s.s) / CLIP)) * 100 + '%';
    }, 250);
  }
  function stopTick(fin) { clearInterval(tick); if (fin) { const b = $('.tile.cur .bar i'); if (b) b.style.width = '100%'; } }
  function stopVideo() { stopTick(); if (player && ready) try { player.stopVideo(); } catch (e) { /* ignore */ } }
  function dropPlayer() { stopVideo(); if (player) try { player.destroy(); } catch (e) { /* ignore */ } player = null; ready = false; queued = null; }

  // ---------- screens ----------
  let pick = store.get('pick', null);       // {d decade, n years: 1 | 3 | 10, y start}
  const have = d => ALL.filter(Yr => decOf(Yr.y) === d);
  function runOf(p) {
    const ys = have(p.d);
    if (p.n >= 10) return ys;
    let i = ys.findIndex(Yr => Yr.y === p.y); if (i < 0) i = 0;
    i = Math.min(i, Math.max(0, ys.length - p.n));
    return ys.slice(i, i + p.n);
  }
  const span = ys => ys.length === 1 ? String(ys[0].y) : `${ys[0].y}–${ys[ys.length - 1].y}`;
  function intro() {
    dropPlayer();
    const open = DECADES.filter(d => have(d).length);
    if (!pick || !have(pick.d).length) pick = { d: open[open.length - 1], n: 3, y: 0 };
    const ys = have(pick.d);
    if (!ys.some(Yr => Yr.y === pick.y)) pick.y = ys[rnd(Math.max(1, ys.length - Math.min(pick.n, ys.length) + 1))].y;
    const run = runOf(pick), hero = run[rnd(run.length)];
    $('#app').innerHTML = `
      <section class="scene hero" style="--img:url('${img(photo(hero), 1200)}')"><div class="cap"><small>${span(run)}</small><h2>12 songs a year.<br>You can keep ${KEEP}.</h2></div></section>
      <section class="card intro">
        <p class="ask">Pick your decade</p>
        <div class="chips" id="decs">${DECADES.map(d => `<button class="chip${d === pick.d ? ' on' : ''}" data-d="${d}" ${have(d).length ? '' : 'disabled'}>${String(d).slice(2)}s${have(d).length ? '' : '<small>soon</small>'}</button>`).join('')}</div>
        <p class="ask">How long</p>
        <div class="chips" id="lens">${[[1, '1 year'], [3, '3 years'], [10, 'The whole decade']].map(([n, l]) => `<button class="chip${n === pick.n ? ' on' : ''}" data-n="${n}" ${n > 1 && ys.length < 2 ? 'disabled' : ''}>${l}</button>`).join('')}</div>
        ${pick.n < 10 ? `<p class="ask">Start in</p><div class="chips yrs" id="yrs">${ys.map(Yr => `<button class="chip${run[0].y === Yr.y ? ' on' : ''}" data-y="${Yr.y}">${Yr.y}</button>`).join('')}</div>` : ''}
        <ul class="rules">
          <li><b>The year plays left to right, one month at a time.</b> Keep the song or pass. You never know what the next month brings.</li>
          <li><b>Only ${KEEP} spots per year.</b> Fill them early and the year still plays on, so you hear exactly what you missed.</li>
          <li><b>One Rewind per year.</b> Tap ⟲ on a song you passed to take it back, if you still have a spot.</li>
        </ul>
        <div class="row"><button class="btn acc grow" id="go">Start in January ${run[0].y} ▶</button></div>
      </section>`;
    const set = ch => { Object.assign(pick, ch); store.set('pick', pick); intro(); };
    document.querySelectorAll('#decs .chip').forEach(b => b.addEventListener('click', () => set({ d: +b.dataset.d, y: 0 })));
    document.querySelectorAll('#lens .chip').forEach(b => b.addEventListener('click', () => set({ n: +b.dataset.n })));
    document.querySelectorAll('#yrs .chip').forEach(b => b.addEventListener('click', () => set({ y: +b.dataset.y })));
    $('#go').addEventListener('click', () => { YEARS = runOf(pick); yi = 0; all = []; game(); startYear(); });
  }
  function game() {
    $('#app').innerHTML = `
      <div class="yearbar" id="yb"></div>
      <div class="stage">
        <div class="screen">${safe ? '<div class="idle"><b>Streamer-safe is on</b>No audio. Chat, sing it!</div>' : '<div id="yt"></div><div class="idle"><b>Loading…</b></div>'}</div>
        <div class="now"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="nt">${safe ? 'Read it out loud. Chat does the rest.' : 'Best part, 18 seconds'}</span></div>
      </div>
      <div class="board" id="board" aria-live="polite"></div>
      <div id="panel"></div>`;
    if (!safe) { player = null; ready = false; loadAPI(); }
  }
  function startYear() {
    mi = 0; state = []; rewind = 1; done = false;
    render();
    play(Y().m[0]);
    if (Chat.on) Chat.startRound();
  }
  function tileHTML(s, i) {
    const st = state[i], cur = !done && i === mi;
    const show = st !== undefined || cur;
    let cls = 'tile', body = '', foot = '';
    if (!show) { cls += ' lock'; body = '<span class="q">?</span>'; }
    else {
      body = `<b class="tt">${esc(s.t)}</b><span class="ta">${esc(s.a)}</span>`;
      if (cur && st === undefined) {
        cls += ' cur';
        if (full()) { cls += ' miss'; foot = '<span class="stamp">Too late</span>'; }
        else {
          const must = KEEP - kept() >= 12 - mi;
          foot = `<div class="kp"><button class="btn acc sm keep">Keep</button><button class="btn ghost sm pass" ${must ? 'disabled title="You have to keep the rest"' : ''}>Pass</button></div>`;
        }
        foot += safe ? '' : '<div class="bar"><i></i></div>';
      } else if (isKept(st)) { cls += ' kept'; foot = `<span class="stamp">${st === 'r' ? 'Rewound' : 'Kept'}</span>`; }
      else if (st === 'p') {
        cls += ' passed';
        const canRw = !done && rewind && !full();
        foot = `<span class="stamp">Passed</span>${canRw ? `<button class="rwb" data-i="${i}" aria-label="Rewind: take back ${esc(s.t)}">⟲</button>` : ''}`;
      } else if (st === 'm') { cls += ' miss'; foot = '<span class="stamp">Missed</span>'; }
      if (s.g) cls += ' gem';
    }
    return `<div class="${cls}" data-i="${i}"><small>${MON[i]}</small>${body}${foot}</div>`;
  }
  function render() {
    const left = 12 - mi, spots = KEEP - kept(), s = Y().m[mi];
    const yb = $('#yb'); yb.style.setProperty('--img', `url('${img(photo(Y()), 1000)}')`);
    yb.innerHTML = `<div><small>${done ? 'Your year' : MONTHS[mi]}</small><b>${Y().y}</b></div>
      <div class="spots" aria-label="${kept()} of ${KEEP} kept">${Array.from({ length: KEEP }, (_, i) => `<i class="${i < kept() ? 'on' : ''}"></i>`).join('')}<span>${kept()}/${KEEP} kept</span></div>
      <div class="rwi">⟲ ${rewind ? '1 Rewind left' : 'Rewind used'}</div>`;
    $('#board').innerHTML = Y().m.map(tileHTML).join('');
    let p = '';
    if (done) p = yearSummary();
    else if (full()) p = `<p class="hint"><b>Your ${KEEP} spots are full.</b> The year plays on, so you hear what you missed.</p>
        <div class="row"><button class="btn acc grow" id="nextM">${mi < 11 ? `Next: ${MONTHS[mi + 1]} ▶` : 'Finish the year'}</button><button class="btn ghost" id="skip">Skip to the end</button></div>`;
    else p = `<p class="hint">${spots >= left ? `<b>${spots} ${spots === 1 ? 'spot' : 'spots'} and ${left} ${left === 1 ? 'month' : 'months'} left:</b> you have to keep the rest.` : `<b>${MONTHS[mi]} ${Y().y}</b> · ${esc(tagOf(s))}`}${safe ? '' : ' · <button class="link" id="replay">Play again</button>'}</p>`;
    $('#panel').innerHTML = p;
    document.querySelectorAll('.keep').forEach(b => b.addEventListener('click', () => decide('k')));
    document.querySelectorAll('.pass').forEach(b => b.addEventListener('click', () => decide('p')));
    document.querySelectorAll('.rwb').forEach(b => b.addEventListener('click', () => doRewind(+b.dataset.i)));
    const rp = $('#replay'); if (rp) rp.addEventListener('click', () => play(Y().m[mi]));
    const nx = $('#nextM'); if (nx) nx.addEventListener('click', nextMissed);
    const sk = $('#skip'); if (sk) sk.addEventListener('click', skipRest);
    const ny = $('#nextY'); if (ny) ny.addEventListener('click', () => { if (yi === YEARS.length - 1) end(); else { yi++; startYear(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  }
  function decide(d) {
    const s = Y().m[mi];
    if (Chat.on) { const c = Chat.endRound(d); if (c) toast(c); }
    state[mi] = d;
    all.push({ y: Y().y, m: mi, s, d });
    if (mi === 11) return finishYear();
    mi++;
    render();
    play(Y().m[mi]);                       // started by the player's own click
    if (Chat.on && !full()) Chat.startRound();
  }
  function nextMissed() {
    state[mi] = 'm'; all.push({ y: Y().y, m: mi, s: Y().m[mi], d: 'm' });
    if (mi === 11) return finishYear();
    mi++; render(); play(Y().m[mi]);
  }
  function skipRest() {
    for (let i = mi; i < 12; i++) if (state[i] === undefined) { state[i] = 'm'; all.push({ y: Y().y, m: i, s: Y().m[i], d: 'm' }); }
    finishYear();
  }
  function doRewind(i) {
    if (!rewind || full() || done || state[i] !== 'p') return;
    rewind = 0; state[i] = 'r';
    const a = all.find(x => x.y === Y().y && x.m === i); if (a) a.d = 'r';
    toast(`⟲ ${Y().m[i].t} is back in`);
    render();          // the current song keeps playing; if your spots are now full, it becomes "too late"
  }
  function finishYear() {
    done = true; stopVideo(); render();
    const b = $('#board'); if (b) window.scrollTo({ top: Math.max(0, b.offsetTop - 90), behavior: 'smooth' });
  }
  function yearSummary() {
    const missed = Y().m.filter((_, i) => state[i] === 'm');
    const last = yi === YEARS.length - 1;
    return `<section class="card sum">
      <h3>Your ${Y().y}: ${kept()} songs kept</h3>
      ${missed.length ? `<p class="sub">You missed <b>${missed.length}</b> because your spots were full: ${missed.map(s => esc(s.t)).join(', ')}.</p>` : '<p class="sub">You made it to December with spots to spare. No regrets… right?</p>'}
      <div class="row"><button class="btn acc grow" id="nextY">${last ? 'See your soundtrack' : `Start ${YEARS[yi + 1].y} ▶`}</button></div></section>`;
  }
  function end() {
    dropPlayer();
    const keeps = all.filter(x => isKept(x.d)).sort((a, b) => a.y - b.y || a.m - b.m), gems = keeps.filter(x => x.s.g).length;
    const main = keeps.length ? Math.round((keeps.length - gems) / keeps.length * 100) : 0;
    const n1 = keeps.filter(x => isNo1(x.s)).length, sp = span(YEARS);
    const line = `<b>${n1}</b> of your ${keeps.length} keeps were number one hits.`;
    const tagline = `${n1}/${keeps.length} number ones`;
    $('#app').innerHTML = `<section class="card">
      <h2 style="margin:0;font:400 30px/1.1 var(--head)">Your ${sp}</h2>
      <p class="sub">${line}</p>
      ${Chat.on ? Chat.summary() : ''}
      ${YEARS.map(Yr => `<h3>${Yr.y}</h3><ol class="keeps">${keeps.filter(x => x.y === Yr.y).map(x => `<li><small>${MON[x.m]}</small> <b>${esc(x.s.t)}</b> <span>${esc(x.s.a)}</span></li>`).join('')}</ol>`).join('')}
      <div class="row"><button class="btn acc grow" id="again">Play again</button><button class="btn yel grow" id="share">Copy result</button></div></section>`;
    $('#again').addEventListener('click', () => { intro(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    $('#share').addEventListener('click', () => {
      const txt = `🎧 KEEP THREE · my ${sp} (${tagline})\n` + YEARS.map(Yr => Yr.y + ': ' + keeps.filter(x => x.y === Yr.y).map(x => x.s.t).join(', ')).join('\n') + '\nredlinetrivia.com';
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied!'), () => toast('Copy failed, sorry'));
    });
  }

  // ---------- Twitch chat (read-only, anonymous): chat votes keep or pass ----------
  const Chat = {
    on: false, live: false, ws: null, ch: '', votes: new Map(), open: false, agree: 0, rounds: 0, result: '', retry: 0,
    vote(t) {
      const w = t.trim().toLowerCase().split(/\s+/)[0].replace(/[!.?]+$/, '');
      if (['keep', 'k', '1', 'yes', 'y', '✅', '👍'].includes(w)) return 'k';
      if (['pass', 'p', '2', 'no', 'n', 'skip', '❌', '👎'].includes(w)) return 'p';
      return '';
    },
    connect(ch) {
      ch = (ch || '').trim().toLowerCase().replace(/^.*twitch\.tv\//, '').replace(/[^a-z0-9_]/g, '');
      this.close();
      if (!ch) { this.status(''); store.set('chan', ''); return; }
      this.ch = ch; store.set('chan', ch); this.on = true; this.live = false; this.status('Connecting to #' + ch + '…');
      let ws;
      try { ws = this.ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); } catch (e) { this.status('Could not reach Twitch.'); return; }
      ws.onopen = () => { ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + (10000 + rnd(80000))); ws.send('JOIN #' + ch); };
      ws.onmessage = e => String(e.data).split('\r\n').forEach(l => this.line(l));
      ws.onclose = () => { if (this.ws !== ws) return; this.live = false; this.status('Chat disconnected. Reconnecting…'); this.render(); setTimeout(() => { if (this.ws === ws) this.connect(this.ch); }, Math.min(30000, 2000 * ++this.retry)); };
      if ($('.keep')) this.startRound();
      this.render();
    },
    close() { if (this.ws) { const w = this.ws; this.ws = null; try { w.close(); } catch (e) { /* ignore */ } } this.on = false; this.live = false; this.render(); },
    line(l) {
      if (!l) return;
      if (l.startsWith('PING')) { this.ws.send('PONG' + l.slice(4)); return; }
      if (/ 366 /.test(l) || / JOIN #/.test(l)) { this.retry = 0; this.live = true; this.status('Connected to #' + this.ch + '. Chat can vote!'); this.render(); return; }
      const m = l.match(/^:([^!]+)![^ ]+ PRIVMSG #[^ ]+ :(.*)$/);
      if (m) this.msg(m[1], m[2]);
    },
    msg(user, text) { if (!this.open) return; const v = this.vote(text); if (v) { this.votes.set(user, v); this.render(); } },
    counts() { let k = 0, p = 0; this.votes.forEach(v => v === 'k' ? k++ : p++); return [k, p]; },
    startRound() { this.open = true; this.votes.clear(); this.result = ''; this.render(); },
    endRound(d) {
      this.open = false;
      const [k, p] = this.counts(), n = k + p;
      if (!n) { this.result = ''; this.render(); return ''; }
      const want = k >= p ? 'k' : 'p'; this.rounds++;
      if (want === d) this.agree++;
      this.result = `Chat wanted to ${want === 'k' ? 'keep' : 'pass'} (${Math.round(Math.max(k, p) / n * 100)}% of ${n})${want === d ? ', same as you' : ''}`;
      this.render();
      return '💬 ' + this.result;
    },
    summary() { return `<p class="sub" style="color:var(--tw)">💬 You and chat agreed on <b>${this.agree}</b> of ${this.rounds} months.</p>`; },
    status(t) { const el = $('#chanSt'); if (el) el.textContent = t; },
    render() {
      const el = $('#chat'); if (!el) return;
      if (!this.on) { el.hidden = true; return; }
      el.hidden = false; el.classList.toggle('live', this.live);
      let mid = '';
      if (this.open) {
        const [k, p] = this.counts(), n = k + p;
        mid = n ? `<span>${n} ${n === 1 ? 'vote' : 'votes'}</span><div class="bar"><i style="width:${k / n * 100}%">${k ? 'KEEP ' + Math.round(k / n * 100) + '%' : ''}</i><i style="width:${p / n * 100}%">${p ? 'PASS ' + Math.round(p / n * 100) + '%' : ''}</i></div>` : '<span>Chat: type <b>keep</b> or <b>pass</b></span>';
      } else if (this.result) mid = `<span>${this.result}</span>`;
      el.innerHTML = `<span class="dot"></span><b>#${esc(this.ch)}</b>${mid}`;
    }
  };

  // ---------- switches & dialogs ----------
  const tog = $('#safe');
  tog.setAttribute('aria-checked', safe);
  tog.addEventListener('click', () => {
    safe = !safe; tog.setAttribute('aria-checked', safe); store.set('safe', safe);
    if ($('#board')) { dropPlayer(); game(); render(); if (!done) play(Y().m[mi]); }
    toast(safe ? 'Streamer-safe on: no audio' : 'Audio on');
  });
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close ? d.close() : d.removeAttribute('open'); }));
  $('#chatBtn').addEventListener('click', () => { const d = $('#setD'); $('#chan').value = Chat.ch || store.get('chan', ''); $('#chanGo').textContent = Chat.on ? 'Disconnect' : 'Connect'; d.showModal ? d.showModal() : d.setAttribute('open', ''); });
  $('#chanGo').addEventListener('click', () => {
    const v = $('#chan').value.trim().toLowerCase();
    if (Chat.on && (!v || v === Chat.ch)) { Chat.close(); store.set('chan', ''); Chat.status('Disconnected.'); $('#chanGo').textContent = 'Connect'; return; }
    Chat.connect(v); $('#chanGo').textContent = Chat.on ? 'Disconnect' : 'Connect';
  });
  $('#chan').addEventListener('keydown', e => { if (e.key === 'Enter') $('#chanGo').click(); });

  window.__K6 = { get YEARS() { return YEARS; }, get ALL() { return ALL; }, get pick() { return pick; }, Chat, get state() { return state; }, get yi() { return yi; }, get mi() { return mi; }, get all() { return all; }, get done() { return done; } };
  $('#app').innerHTML = '<section class="card"><p class="sub">Loading the years…</p></section>';
  fetch('data/keepsix.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { ALL = d.years.filter(Yr => Yr.m && Yr.m.length === 12).sort((a, b) => a.y - b.y); intro(); })
    .catch(() => { $('#app').innerHTML = '<section class="card"><p class="sub">The songs didn\'t load. Refresh the page to try again.</p></section>'; });
  if (store.get('chan', '')) Chat.connect(store.get('chan', ''));
})();
