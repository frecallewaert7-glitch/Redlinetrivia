/* Keep Six (demo): every year is 12 songs, one per month, shown as one board (Jan–Jun on top, Jul–Dec below).
   The songs play left to right. Each month you keep it or pass, without knowing what's next. You can keep 6.
   Once your 6 spots are full the year still plays on, so you hear what you missed. One Rewind per year.
   Music: YouTube's official embedded player (visible, never audio-only), each song started by the player's own click.
   Month facts: Billboard Hot 100 number-one lists and release dates (Wikipedia / Wikidata).
   Photos: Unsplash (free licence). Streamer-safe mode loads no audio. Optional Twitch chat votes keep/pass. */
(function () {
  'use strict';
  const CLIP = 18, KEEP = 6;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const TAG = {
    n1: '#1 in the US', still: 'Still #1 in the US', back: 'Back at #1 in the US',
    out: 'Out this month', alb: 'The album drops this month'
  };
  // per month: t title, a artist, v YouTube id, s start second (best part), k tag, g 1 = hidden gem
  const YEARS = [
    { y: 1973, p: '1497942304796-b8bc2cc898f3', m: [
      { t: 'Superstition', a: 'Stevie Wonder', v: 'ftdZ363R9kQ', s: 66, k: 'n1' },
      { t: 'Killing Me Softly with His Song', a: 'Roberta Flack', v: 'l2n167F0eBc', s: 71, k: 'n1' },
      { t: 'Money', a: 'Pink Floyd', v: '-0kcet4aPpQ', s: 20, k: 'alb' },
      { t: 'The Jean Genie', a: 'David Bowie', v: 'kMYg_Ra4cr8', s: 40, k: 'alb', g: 1 },
      { t: 'Frankenstein', a: 'The Edgar Winter Group', v: 'juVZ1dbn_t0', s: 0, k: 'n1', g: 1 },
      { t: 'My Love', a: 'Paul McCartney & Wings', v: 'PA9XLa2ARfs', s: 58, k: 'n1' },
      { t: 'Bad, Bad Leroy Brown', a: 'Jim Croce', v: '01pQgdIfhAM', s: 38, k: 'n1' },
      { t: 'Free Bird', a: 'Lynyrd Skynyrd', v: '3mExcPmReUM', s: 297, k: 'alb' },
      { t: "Let's Get It On", a: 'Marvin Gaye', v: '54LgyqSPfsQ', s: 40, k: 'n1' },
      { t: 'Angie', a: 'The Rolling Stones', v: 'RcZn2-bGXqQ', s: 22, k: 'n1' },
      { t: 'Midnight Train to Georgia', a: 'Gladys Knight & the Pips', v: 'A0F9lh8TiSM', s: 80, k: 'still' },
      { t: 'Time in a Bottle', a: 'Jim Croce', v: 'gnrSpwb2Ax4', s: 53, k: 'n1' }] },
    { y: 1974, p: '1747746475794-fd3d19455db2', m: [
      { t: 'The Joker', a: 'Steve Miller Band', v: 'tYTgtsCm0DA', s: 50, k: 'n1' },
      { t: 'Rebel Rebel', a: 'David Bowie', v: '8jxhpOYNcDY', s: 82, k: 'out', g: 1 },
      { t: 'Waterloo', a: 'ABBA', v: 'Sj_9CiNkkn4', s: 31, k: 'out' },
      { t: 'Hooked on a Feeling', a: 'Blue Swede', v: 'wlMBJ5-Fepc', s: 0, k: 'n1' },
      { t: 'Rock Your Baby', a: 'George McCrae', v: '6Q15-kql1YE', s: 37, k: 'out', g: 1 },
      { t: 'Band on the Run', a: 'Paul McCartney & Wings', v: 'RjlvdcBAKdg', s: 154, k: 'n1' },
      { t: 'Rock the Boat', a: 'The Hues Corporation', v: '_SU__KLiPCc', s: 66, k: 'n1' },
      { t: "Feel Like Makin' Love", a: 'Roberta Flack', v: 'S_JeuGdXl5o', s: 20, k: 'n1' },
      { t: "Can't Get Enough of Your Love, Babe", a: 'Barry White', v: 'R67Prz3Ey1M', s: 42, k: 'n1' },
      { t: 'Killer Queen', a: 'Queen', v: '2ZBtPf7FOoM', s: 32, k: 'out', g: 1 },
      { t: "You Ain't Seen Nothing Yet", a: 'Bachman-Turner Overdrive', v: 'VJsMVSFzRSc', s: 43, k: 'n1' },
      { t: 'Kung Fu Fighting', a: 'Carl Douglas', v: 'it3E6vtExSE', s: 0, k: 'n1' }] },
    { y: 1975, p: '1636792555214-50774e9ee4cd', m: [
      { t: 'Lucy in the Sky with Diamonds', a: 'Elton John', v: '5EOFnnBQjp8', s: 73, k: 'n1' },
      { t: 'Kashmir', a: 'Led Zeppelin', v: 'gEYqSorzOZs', s: 4, k: 'alb', g: 1 },
      { t: 'Lady Marmalade', a: 'LaBelle', v: 'Bief-0SlcdA', s: 30, k: 'n1' },
      { t: "Lovin' You", a: 'Minnie Riperton', v: 'og-Gz2KeGyE', s: 43, k: 'n1' },
      { t: 'Shining Star', a: 'Earth, Wind & Fire', v: '0CS5G7lhg8c', s: 46, k: 'n1' },
      { t: 'Love Will Keep Us Together', a: 'Captain & Tennille', v: 'kqIXNxOeAgI', s: 33, k: 'n1' },
      { t: 'The Hustle', a: 'Van McCoy', v: '4Dp48Acl62E', s: 20, k: 'n1', g: 1 },
      { t: "Jive Talkin'", a: 'Bee Gees', v: 'SYVT-FMeFts', s: 24, k: 'n1' },
      { t: 'Wish You Were Here', a: 'Pink Floyd', v: 'nFs6M4Ay8Co', s: 95, k: 'alb' },
      { t: 'Fame', a: 'David Bowie', v: 'Ypgq0qdgVZA', s: 60, k: 'back' },
      { t: "That's the Way (I Like It)", a: 'KC and the Sunshine Band', v: 'IdfZUZ_rWCI', s: 16, k: 'n1' },
      { t: 'Fly, Robin, Fly', a: 'Silver Convention', v: '1HT9GG1jDQo', s: 20, k: 'still', g: 1 }] }
  ];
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
  function intro() {
    dropPlayer();
    $('#app').innerHTML = `
      <section class="scene hero" style="--img:url('${img(YEARS[rnd(3)].p, 1200)}')"><div class="cap"><small>1973 · 1974 · 1975</small><h2>12 songs a year.<br>You can keep 6.</h2></div></section>
      <section class="card intro">
        <ul class="rules">
          <li><b>The year plays left to right, one month at a time.</b> Keep the song or pass. You never know what the next month brings.</li>
          <li><b>Only 6 spots per year.</b> Fill them early and the year still plays on, so you hear exactly what you missed.</li>
          <li><b>One Rewind per year.</b> Tap ⟲ on a song you passed to take it back, if you still have a spot.</li>
        </ul>
        <div class="row"><button class="btn acc grow" id="go">Start in January 1973 ▶</button></div>
      </section>`;
    $('#go').addEventListener('click', () => { yi = 0; all = []; game(); startYear(); });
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
    const yb = $('#yb'); yb.style.setProperty('--img', `url('${img(Y().p, 1000)}')`);
    yb.innerHTML = `<div><small>${done ? 'Your year' : MONTHS[mi]}</small><b>${Y().y}</b></div>
      <div class="spots" aria-label="${kept()} of 6 kept">${Array.from({ length: KEEP }, (_, i) => `<i class="${i < kept() ? 'on' : ''}"></i>`).join('')}<span>${kept()}/6 kept</span></div>
      <div class="rwi">⟲ ${rewind ? '1 Rewind left' : 'Rewind used'}</div>`;
    $('#board').innerHTML = Y().m.map(tileHTML).join('');
    let p = '';
    if (done) p = yearSummary();
    else if (full()) p = `<p class="hint"><b>Your 6 spots are full.</b> The year plays on, so you hear what you missed.</p>
        <div class="row"><button class="btn acc grow" id="nextM">${mi < 11 ? `Next: ${MONTHS[mi + 1]} ▶` : 'Finish the year'}</button><button class="btn ghost" id="skip">Skip to the end</button></div>`;
    else p = `<p class="hint">${spots >= left ? `<b>${spots} ${spots === 1 ? 'spot' : 'spots'} and ${left} ${left === 1 ? 'month' : 'months'} left:</b> you have to keep the rest.` : `<b>${MONTHS[mi]} ${Y().y}</b> · ${esc(TAG[s.k])}${s.g ? ' · hidden gem' : ''}`}${safe ? '' : ' · <button class="link" id="replay">Play again</button>'}</p>`;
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
    $('#app').innerHTML = `<section class="card">
      <h2 style="margin:0;font:400 30px/1.1 var(--head)">Your 1973–1975</h2>
      <p class="sub">You're <b>${main}% mainstream</b>, ${100 - main}% hidden gems.</p>
      ${Chat.on ? Chat.summary() : ''}
      ${YEARS.map(Yr => `<h3>${Yr.y}</h3><ol class="keeps">${keeps.filter(x => x.y === Yr.y).map(x => `<li><small>${MON[x.m]}</small> <b>${esc(x.s.t)}</b> <span>${esc(x.s.a)}</span></li>`).join('')}</ol>`).join('')}
      <div class="row"><button class="btn acc grow" id="again">Play again</button><button class="btn yel grow" id="share">Copy result</button></div></section>`;
    $('#again').addEventListener('click', () => { intro(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    $('#share').addEventListener('click', () => {
      const txt = `🎧 KEEP SIX · my 1973–1975 (${main}% mainstream)\n` + YEARS.map(Yr => Yr.y + ': ' + keeps.filter(x => x.y === Yr.y).map(x => x.s.t).join(', ')).join('\n') + '\nredlinetrivia.com';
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

  window.__K6 = { YEARS, Chat, get state() { return state; }, get yi() { return yi; }, get mi() { return mi; }, get all() { return all; }, get done() { return done; } };
  intro();
  if (store.get('chan', '')) Chat.connect(store.get('chan', ''));
})();
