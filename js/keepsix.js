/* Keep Six (demo): every year has 12 songs, one per month. You may keep 6.
   Each month's song plays (its best part) and you decide right away: keep or pass. You never know
   what the next month brings, so play it smart. Once per year you can Rewind and grab back a song you passed.
   Music: YouTube's official embedded player (visible, never audio-only), started by the player's own click.
   Month facts come from the Billboard Hot 100 number-one lists, Wikipedia and Wikidata release dates.
   Photos: Unsplash (free licence). Streamer-safe mode loads no audio. Optional Twitch chat votes keep/pass. */
(function () {
  'use strict';
  const CLIP = 18, KEEP = 6;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const TAG = {
    n1: '#1 in the US', still: 'Still #1 in the US', back: 'Back at #1 in the US', climb: 'On its way to #1',
    out: 'Out this month', alb: 'The album drops this month', uk: 'Christmas #1 in the UK'
  };
  // per month: t title, a artist, v YouTube id, s start second (best part), k tag, g 1 = hidden gem
  const YEARS = [
    { y: 2000, p: '1514607243887-af0ec1d11c4d', m: [
      { t: 'Smooth', a: 'Santana ft. Rob Thomas', v: '6Whgn_iE5uc', s: 61, k: 'n1' },
      { t: 'I Knew I Loved You', a: 'Savage Garden', v: 'jjnmICxvoVY', s: 52, k: 'back' },
      { t: 'Say My Name', a: "Destiny's Child", v: 'sQgd6MccwZc', s: 58, k: 'n1' },
      { t: 'Maria Maria', a: 'Santana ft. The Product G&B', v: 'nPLV7lGbmT4', s: 48, k: 'n1' },
      { t: 'The Real Slim Shady', a: 'Eminem', v: 'eJO5HU_7_1w', s: 84, k: 'out' },
      { t: "It's Gonna Be Me", a: '*NSYNC', v: 'GQMlWwIXg3M', s: 43, k: 'out' },
      { t: 'Yellow', a: 'Coldplay', v: 'yKNxeF4KMsY', s: 33, k: 'alb' },
      { t: 'Frontier Psychiatrist', a: 'The Avalanches', v: 'eS3AZ12xf6s', s: 48, k: 'out', g: 1 },
      { t: 'Music', a: 'Madonna', v: 'Sdz2oW0NMFk', s: 63, k: 'n1' },
      { t: 'In the End', a: 'Linkin Park', v: 'eVTXPUF4Oz4', s: 54, k: 'alb' },
      { t: 'Stan', a: 'Eminem ft. Dido', v: 'gOMhN-hfMtY', s: 96, k: 'out' },
      { t: 'Independent Women Part I', a: "Destiny's Child", v: '0lPQZni7I18', s: 58, k: 'still' }] },
    { y: 2001, p: '1645730826845-cd2ddec9984f', m: [
      { t: 'Butterfly', a: 'Crazy Town', v: '6FEDrU85FLE', s: 45, k: 'climb' },
      { t: 'Ms. Jackson', a: 'Outkast', v: 'MYxAiK6VnXw', s: 100, k: 'n1' },
      { t: 'Clint Eastwood', a: 'Gorillaz', v: '1V_xRb0x9aw', s: 30, k: 'out', g: 1 },
      { t: "Fallin'", a: 'Alicia Keys', v: 'Urdlvw0SSEc', s: 58, k: 'out' },
      { t: 'Hash Pipe', a: 'Weezer', v: '_9BGLtqqkVI', s: 23, k: 'alb', g: 1 },
      { t: 'Lady Marmalade', a: "Christina Aguilera, Lil' Kim, Mýa & P!nk", v: 'RQa7SvVCdZk', s: 80, k: 'n1' },
      { t: 'Last Nite', a: 'The Strokes', v: 'TOypSnKFHrE', s: 25, k: 'alb', g: 1 },
      { t: 'Bootylicious', a: "Destiny's Child", v: 'IyYnnUcgeMc', s: 55, k: 'n1' },
      { t: 'Chop Suey!', a: 'System of a Down', v: 'CSvFpBOe8eY', s: 46, k: 'alb', g: 1 },
      { t: "Can't Get You Out of My Head", a: 'Kylie Minogue', v: 'c18441Eh_WE', s: 15, k: 'alb' },
      { t: 'Family Affair', a: 'Mary J. Blige', v: 'znlFu_lemsU', s: 20, k: 'n1' },
      { t: 'How You Remind Me', a: 'Nickelback', v: '1cQh1ccqu8M', s: 74, k: 'n1' }] },
    { y: 2002, p: '1708618480035-0b2e07c7add2', m: [
      { t: 'U Got It Bad', a: 'Usher', v: 'o3IWTfcks4k', s: 90, k: 'n1' },
      { t: 'A Thousand Miles', a: 'Vanessa Carlton', v: 'Cwkej79U3ek', s: 26, k: 'out' },
      { t: "Ain't It Funny (Murder Remix)", a: 'Jennifer Lopez ft. Ja Rule', v: 'tr-H8dR0HLo', s: 55, k: 'n1' },
      { t: 'Underneath Your Clothes', a: 'Shakira', v: 'uwBwKcQ1k84', s: 37, k: 'out' },
      { t: 'Without Me', a: 'Eminem', v: 'YVkUvmDQ3HY', s: 30, k: 'alb' },
      { t: 'Complicated', a: 'Avril Lavigne', v: '5NPBIwQyPWE', s: 52, k: 'alb' },
      { t: 'Hot in Herre', a: 'Nelly', v: 'GeZZr_p6vB8', s: 81, k: 'still' },
      { t: 'No One Knows', a: 'Queens of the Stone Age', v: 's88r_q7oufE', s: 63, k: 'alb', g: 1 },
      { t: 'Dilemma', a: 'Nelly ft. Kelly Rowland', v: '8WYHDfJDPDc', s: 42, k: 'still' },
      { t: 'A Moment Like This', a: 'Kelly Clarkson', v: 'S7b8ADhadJU', s: 46, k: 'n1' },
      { t: 'Cry Me a River', a: 'Justin Timberlake', v: 'DksSPZTZES0', s: 60, k: 'alb' },
      { t: 'Sound of the Underground', a: 'Girls Aloud', v: 'V9Wv4SCBiTE', s: 47, k: 'uk', g: 1 }] }
  ];
  const img = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=72&auto=format&fit=crop`;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rlsix1:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('rlsix1:' + k, JSON.stringify(v)); } catch (e) { /* no storage */ } }
  };
  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }

  let safe = store.get('safe', false) === true;
  // game state
  let yi = 0, mi = 0, state = [], rewind = 1, all = [], player = null, ready = false, queued = null, tick = null;
  const Y = () => YEARS[yi];
  const isKept = x => x === 'k' || x === 'r';
  const kept = () => state.filter(isKept).length;

  // ---------- YouTube ----------
  function loadAPI() {
    if (window.YT && window.YT.Player) { window.onYouTubeIframeAPIReady(); return; }
    if (loadAPI.busy) return; loadAPI.busy = true;
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { loadAPI.busy = false; const i = $('.idle'); if (i) i.innerHTML = '<b>YouTube didn\'t load</b>Check your connection or turn on Streamer-safe.'; };
    document.head.appendChild(s);
  }
  window.onYouTubeIframeAPIReady = function () {
    if (!$('#yt')) return;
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
        onError: e => { const s = $('.song'); if (s && !s.querySelector('.err')) s.insertAdjacentHTML('beforeend', `<p class="err">${e.data === 101 || e.data === 150 ? 'The label doesn\'t allow this video on other sites.' : 'This video can\'t play here.'}</p>`); }
      }
    });
  };
  function play(song) {
    if (safe) return;
    const idle = $('.idle'); if (idle) idle.remove();
    if (!ready) { queued = song; return; }
    player.loadVideoById({ videoId: song.v, startSeconds: song.s, endSeconds: song.s + CLIP });
  }
  function startTick() {
    clearInterval(tick);
    tick = setInterval(() => {
      const b = $('.song .bar i'), s = Y().m[mi]; if (!b || !player || !s) return;
      b.style.width = Math.max(0, Math.min(1, (player.getCurrentTime() - s.s) / CLIP)) * 100 + '%';
    }, 250);
  }
  function stopTick(done) { clearInterval(tick); if (done) { const b = $('.song .bar i'); if (b) b.style.width = '100%'; } }
  function stopVideo() { stopTick(); if (player && ready) try { player.stopVideo(); } catch (e) { /* ignore */ } }

  // ---------- screens ----------
  function intro() {
    stopVideo();
    $('#app').innerHTML = `
      <section class="scene hero" style="--img:url('${img(YEARS[rnd(3)].p, 1200)}')"><div class="cap"><small>2000 · 2001 · 2002</small><h2>12 songs a year.<br>You can keep 6.</h2></div></section>
      <section class="card intro">
        <ul class="rules">
          <li><b>Every month, one song plays.</b> Keep it or pass. Decide now: it won't come back.</li>
          <li><b>Only 6 spots per year.</b> Fill them too early and you'll miss what's coming. Wait too long and you're stuck with whatever's left.</li>
          <li><b>One Rewind per year.</b> Grab back one song you passed, if you still have a spot.</li>
        </ul>
        <div class="row"><button class="btn acc grow" id="go">Start in January 2000 ▶</button></div>
      </section>`;
    $('#go').addEventListener('click', () => { yi = 0; all = []; startYear(true); });
  }
  function startYear(playNow) {
    mi = 0; state = []; rewind = 1;
    month(playNow);
  }
  function slotsHTML() {
    const ks = Y().m.filter((_, i) => isKept(state[i]));
    let h = ''; for (let i = 0; i < KEEP; i++) h += ks[i] ? `<li class="on" title="${esc(ks[i].t)}"><b>${esc(ks[i].t)}</b></li>` : '<li></li>';
    return `<ol class="slots" aria-label="Your 6 spots">${h}</ol>`;
  }
  function dotsHTML() {
    return `<ol class="dots" aria-hidden="true">${MONTHS.map((m, i) => `<li class="${state[i] === 'k' ? 'k' : state[i] === 'p' ? 'p' : state[i] === 'r' ? 'k r' : i === mi ? 'cur' : ''}">${m[0]}</li>`).join('')}</ol>`;
  }
  function month(playNow) {
    const s = Y().m[mi], left = 12 - mi, spots = KEEP - kept();
    const mustKeep = spots >= left;            // every month from here on has to be kept
    const passed = Y().m.map((x, i) => state[i] === 'p' ? i : -1).filter(i => i >= 0);
    stopTick();
    $('#app').innerHTML = `
      <div class="yearbar" style="--img:url('${img(Y().p, 1000)}')"><div><small>${MONTHS[mi]}</small><b>${Y().y}</b></div>${dotsHTML()}</div>
      <div class="stage">
        <div class="screen">${safe ? '<div class="idle"><b>Streamer-safe is on</b>No audio. Chat, sing it!</div>' : '<div id="yt"></div><div class="idle"><b>Loading the song…</b></div>'}</div>
        <div class="now"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="nt">${safe ? 'Read it out loud. Chat does the rest.' : 'Best part, 18 seconds'}</span></div>
      </div>
      <div class="song"><span class="tag ${s.g ? 'gem' : ''}">${s.g ? 'Hidden gem · ' : ''}${esc(TAG[s.k])}</span><b>${esc(s.t)}</b><span>${esc(s.a)}</span>${safe ? '' : '<div class="bar"><i></i></div>'}</div>
      <div class="decide">
        <button class="btn ghost" id="pass" ${mustKeep ? 'disabled' : ''}>${mustKeep ? 'Must keep' : 'Pass'}</button>
        <button class="btn acc" id="keep">Keep it</button>
      </div>
      <p class="hint">${mustKeep ? `<b>${spots} ${spots === 1 ? 'spot' : 'spots'}, ${left} ${left === 1 ? 'month' : 'months'} left.</b> You have to keep the rest.` : `<b>${spots} of 6 spots left</b> · ${left - 1} ${left - 1 === 1 ? 'month' : 'months'} after this one`}${!safe ? ' · <button class="link" id="replay">Play again</button>' : ''}</p>
      ${slotsHTML()}
      <div class="row rw"><button class="btn ghost" id="rw" ${rewind && passed.length && spots > 0 && !mustKeep ? '' : 'disabled'}>⟲ Rewind (${rewind} left)</button></div>`;
    $('#keep').addEventListener('click', () => decide('k'));
    if (!mustKeep) $('#pass').addEventListener('click', () => decide('p'));
    const rp = $('#replay'); if (rp) rp.addEventListener('click', () => play(s));
    $('#rw').addEventListener('click', openRewind);
    if (!safe) {
      player = null; ready = false; loadAPI();
      if (playNow) play(s);
    }
    if (Chat.on) Chat.startRound();
  }
  function decide(d) {
    const s = Y().m[mi];
    const chat = Chat.on ? Chat.endRound(d) : '';
    if (chat) toast(chat);
    state[mi] = d;
    all.push({ y: Y().y, m: mi, s, d });
    if (kept() >= KEEP) return endYear();          // all 6 spots used: the rest of the year is gone
    mi++;
    if (mi >= 12) return endYear();
    month(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function openRewind() {
    const passed = Y().m.map((x, i) => state[i] === 'p' ? i : -1).filter(i => i >= 0);
    if (!rewind || !passed.length) return;
    const d = $('#rwD');
    d.querySelector('.list').innerHTML = passed.map(i => `<button class="pick" data-i="${i}"><small>${MONTHS[i]}</small><b>${esc(Y().m[i].t)}</b><span>${esc(Y().m[i].a)}</span></button>`).join('');
    d.querySelectorAll('.pick').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i; rewind = 0; state[i] = 'r';
      const a = all.find(x => x.y === Y().y && x.m === i); if (a) a.d = 'r';
      d.close(); toast(`Rewound: ${Y().m[i].t} is back`);
      if (kept() >= KEEP) return endYear();
      month(false);
    }));
    d.showModal ? d.showModal() : d.setAttribute('open', '');
  }
  function endYear() {
    stopVideo();
    const Yr = Y(), keeps = Yr.m.filter((_, i) => isKept(state[i])), passed = Yr.m.filter((_, i) => state[i] === 'p');
    const unheard = Yr.m.filter((_, i) => state[i] === undefined);
    const last = yi === YEARS.length - 1;
    $('#app').innerHTML = `
      <section class="scene" style="--img:url('${img(Yr.p, 1200)}')"><div class="cap"><small>Your ${Yr.y}</small><h2>${keeps.length} songs kept.</h2></div></section>
      <section class="card">
        <ol class="keeps">${keeps.map(s => `<li><b>${esc(s.t)}</b> <span>${esc(s.a)}</span>${s.g ? ' <i class="gemi">gem</i>' : ''}</li>`).join('')}</ol>
        ${unheard.length ? `<h3>You never heard these</h3><p class="sub">Your spots were full before ${MONTHS[12 - unheard.length]}.</p><ul class="gone">${unheard.map(s => `<li><b>${esc(s.t)}</b> · ${esc(s.a)}</li>`).join('')}</ul>` : ''}
        ${passed.length ? `<h3>You passed on</h3><ul class="gone">${passed.map(s => `<li><b>${esc(s.t)}</b> · ${esc(s.a)}</li>`).join('')}</ul>` : ''}
        <div class="row"><button class="btn acc grow" id="next">${last ? 'See your soundtrack' : `Start ${YEARS[yi + 1].y} ▶`}</button></div>
      </section>`;
    $('#next').addEventListener('click', () => { if (last) end(); else { yi++; startYear(true); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  }
  function end() {
    stopVideo();
    const keeps = all.filter(x => isKept(x.d)), gems = keeps.filter(x => x.s.g).length;
    const main = keeps.length ? Math.round((keeps.length - gems) / keeps.length * 100) : 0;
    const best = store.get('runs', 0) + 1; store.set('runs', best);
    $('#app').innerHTML = `<section class="card">
      <h2 style="margin:0;font:400 30px/1.1 var(--head)">Your 2000–2002</h2>
      <p class="sub">You're <b>${main}% mainstream</b>, ${100 - main}% hidden gems.</p>
      ${Chat.on ? Chat.summary() : ''}
      ${YEARS.map(Yr => `<h3>${Yr.y}</h3><ol class="keeps">${keeps.filter(x => x.y === Yr.y).map(x => `<li><small>${MONTHS[x.m].slice(0, 3)}</small> <b>${esc(x.s.t)}</b> <span>${esc(x.s.a)}</span></li>`).join('')}</ol>`).join('')}
      <div class="row"><button class="btn acc grow" id="again">Play again</button><button class="btn yel grow" id="share">Copy result</button></div></section>`;
    $('#again').addEventListener('click', () => { intro(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    $('#share').addEventListener('click', () => {
      const txt = `🎧 KEEP SIX · my 2000–2002 (${main}% mainstream)\n` + YEARS.map(Yr => Yr.y + ': ' + keeps.filter(x => x.y === Yr.y).map(x => x.s.t).join(', ')).join('\n') + '\nredlinetrivia.com';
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
      if ($('#keep')) this.startRound();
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
    if ($('#keep')) month(true);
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

  window.__K6 = { YEARS, Chat, get state() { return state; }, get yi() { return yi; }, get mi() { return mi; }, get all() { return all; } };
  intro();
  if (store.get('chan', '')) Chat.connect(store.get('chan', ''));
})();
