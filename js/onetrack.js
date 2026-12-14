/* One Track (demo): every scene of your film gets one song. 3 songs per scene, keep one.
   Music streams from YouTube's official embedded player (visible, never audio-only), which plays
   only the best part: loadVideoById with startSeconds/endSeconds. Videos are album-timed uploads
   (official audio / "Provided to YouTube"), so start times match synced-lyrics timestamps.
   Scene photos: Unsplash (free licence, no Unsplash+), hotlinked from images.unsplash.com.
   Streamer-safe mode loads no audio at all. Optional Twitch chat votes A/B/C (read-only, anonymous). */
(function () {
  'use strict';
  const CLIP = 18; // seconds per best part
  // p = Unsplash photo id (film / analog look), text = a short film-still caption
  const SCENES = [
    { p: '1761473573747-91840566ef1c', text: '3:12 AM. Nobody else on the road.', songs: [
      { t: 'Blinding Lights', a: 'The Weeknd', y: 2019, v: 'fHI8X4OXluQ', s: 59 },
      { t: 'Midnight City', a: 'M83', y: 2011, v: 'K8v_DaCcORQ', s: 56 },
      { t: 'Blue Monday', a: 'New Order', y: 1983, v: 'c1GxjzHm5us', s: 127 } ] },
    { p: '1642603195143-aa88cb9f86c9', text: 'You still know their number by heart.', songs: [
      { t: 'Torn', a: 'Natalie Imbruglia', y: 1997, v: 'VV1XWJN3nJo', s: 56 },
      { t: "Don't Speak", a: 'No Doubt', y: 1995, v: 'TR3Vdo5etCQ', s: 73 },
      { t: 'Somebody That I Used to Know', a: 'Gotye ft. Kimbra', y: 2011, v: '8UVNT4wvIGY', s: 92 } ] },
    { p: '1573757747798-62adbde0f981', text: "Everyone's home for Christmas. Almost everyone.", songs: [
      { t: 'Driving Home for Christmas', a: 'Chris Rea', y: 1986, v: 'DrOAoNPdBb4', s: 53 },
      { t: 'Last Christmas', a: 'Wham!', y: 1984, v: 'GJvGf_ifiKw', s: 17 },
      { t: 'Fairytale of New York', a: 'The Pogues ft. Kirsty MacColl', y: 1987, v: 'OC68TSowvio', s: 112 } ] },
    { p: '1596641532299-7cf6455a1363', text: 'Their name just lit up your phone.', songs: [
      { t: 'The One That Got Away', a: 'Katy Perry', y: 2010, v: 'Ahha3Cqe_fk', s: 48 },
      { t: 'The Less I Know the Better', a: 'Tame Impala', y: 2015, v: 'sBzrzS1Ag_g', s: 139 },
      { t: 'Do I Wanna Know?', a: 'Arctic Monkeys', y: 2013, v: 'bpOSxM0rNPM', s: 73 } ] },
    { p: '1547669270-e1a9dcd106b6', text: "Shoes off. Nobody's going home yet.", songs: [
      { t: "Let's Dance", a: 'David Bowie', y: 1983, v: 'VbD_kBJc_gI', s: 25 },
      { t: 'Get Lucky', a: 'Daft Punk ft. Pharrell Williams', y: 2013, v: '5NV6Rdv1a3I', s: 32 },
      { t: 'I Wanna Dance with Somebody', a: 'Whitney Houston', y: 1987, v: '6xzN8Nt0Pok', s: 62 } ] },
    { p: '1695561324569-5e47c76dc0a3', text: 'Small town. Full tank. No plan.', songs: [
      { t: 'Dancing in the Dark', a: 'Bruce Springsteen', y: 1984, v: '129kuDCQtHs', s: 38 },
      { t: 'Fast Car', a: 'Tracy Chapman', y: 1988, v: 'IJ8i49EqgYI', s: 124 },
      { t: 'Dreams', a: 'Fleetwood Mac', y: 1977, v: '5oWyMakvQew', s: 59 } ] },
    { p: '1645730826845-cd2ddec9984f', text: "Somebody's parents are away for the weekend.", songs: [
      { t: 'Mr. Brightside', a: 'The Killers', y: 2004, v: 'm2zUrruKjDQ', s: 50 },
      { t: 'Hey Ya!', a: 'Outkast', y: 2003, v: 'ubk1skSE9OA', s: 33 },
      { t: 'Seven Nation Army', a: 'The White Stripes', y: 2003, v: 'D_QLxj8jCF0', s: 51 } ] },
    { p: '1623720676213-af134f1fd22b', text: 'Empty parking lot. Bass up.', songs: [
      { t: 'Still D.R.E.', a: 'Dr. Dre ft. Snoop Dogg', y: 1999, v: '_CL6n0FJZpk', s: 61 },
      { t: 'In Da Club', a: '50 Cent', y: 2003, v: '5qm8PH4xAss', s: 45 },
      { t: 'HUMBLE.', a: 'Kendrick Lamar', y: 2017, v: 'tvTRZJ-4EyI', s: 67 } ] },
    { p: '1701521586305-1625bb8dd738', text: 'Golden hour. Nowhere to be.', songs: [
      { t: 'No Scrubs', a: 'TLC', y: 1999, v: 'FrLequ6dUdM', s: 71 },
      { t: 'Crazy in Love', a: 'Beyoncé ft. JAY-Z', y: 2003, v: 'ViwtNLUqkMY', s: 17 },
      { t: 'Pink + White', a: 'Frank Ocean', y: 2016, v: 'uzS3WG6__G4', s: 81 } ] },
    { p: '1783172189389-045b1d008637', text: 'Front row. Ears ringing.', songs: [
      { t: 'Smells Like Teen Spirit', a: 'Nirvana', y: 1991, v: 'hTWKbfoikeg', s: 42 },
      { t: 'Last Nite', a: 'The Strokes', y: 2001, v: 'TOypSnKFHrE', s: 25 },
      { t: 'Song 2', a: 'Blur', y: 1997, v: 'SSbBvKaM6sk', s: 17 } ] },
    { p: '1656401992374-5ce15b9a11fa', text: 'Last song of the festival.', songs: [
      { t: 'Wonderwall', a: 'Oasis', y: 1995, v: 'bx1Bh8ZvH84', s: 107 },
      { t: 'Bitter Sweet Symphony', a: 'The Verve', y: 1997, v: '1lyu1KKwC74', s: 33 },
      { t: 'Common People', a: 'Pulp', y: 1995, v: 'yuTMWgOduFM', s: 108 } ] },
    { p: '1747746475794-fd3d19455db2', text: "Your mum's old records.", songs: [
      { t: 'Dancing Queen', a: 'ABBA', y: 1976, v: 'xFrGuyw1V8s', s: 16 },
      { t: 'Heart of Glass', a: 'Blondie', y: 1978, v: 'WGU_4-5RaxU', s: 50 },
      { t: 'September', a: 'Earth, Wind & Fire', y: 1978, v: '3cKtSlsYVEU', s: 47 } ] },
    { p: '1708618480035-0b2e07c7add2', text: "Back seat. Somebody's older brother is driving.", songs: [
      { t: 'What Is Love', a: 'Haddaway', y: 1993, v: 'HEXWRTEbj1I', s: 57 },
      { t: 'Blue (Da Ba Dee)', a: 'Eiffel 65', y: 1998, v: '68ugkg9RePc', s: 33 },
      { t: 'Lady (Hear Me Tonight)', a: 'Modjo', y: 2000, v: 'mMfxI3r_LyA', s: 83 } ] },
    { p: '1560385036-049a4e1b5542', text: 'The swings you grew up on.', songs: [
      { t: 'Where Is My Mind?', a: 'Pixies', y: 1988, v: '49FB9hhoO6c', s: 45 },
      { t: 'Space Song', a: 'Beach House', y: 2015, v: 'RBtlPT23PTM', s: 110 },
      { t: 'Somewhere Only We Know', a: 'Keane', y: 2004, v: '0LuignGmX_0', s: 44 } ] },
    { p: '1769837375176-d216857cf2d8', text: 'Nobody saw anything.', songs: [
      { t: 'Smooth Criminal', a: 'Michael Jackson', y: 1987, v: 'wkJTd_wKl0k', s: 46 },
      { t: 'bad guy', a: 'Billie Eilish', y: 2019, v: 'ZD6rXLXZOEI', s: 41 },
      { t: 'Sweet Dreams (Are Made of This)', a: 'Eurythmics', y: 1983, v: 'i5_asj1BGFs', s: 8 } ] },
    { p: '1497942304796-b8bc2cc898f3', text: "Old photos. Everyone's so young.", songs: [
      { t: 'Take On Me', a: 'a-ha', y: 1985, v: 'djV11Xbc914', s: 49 },
      { t: 'West End Girls', a: 'Pet Shop Boys', y: 1985, v: 'p3j2NYZ8FKs', s: 65 },
      { t: 'Everybody Wants to Rule the World', a: 'Tears for Fears', y: 1985, v: 'aGCdLKXNF3w', s: 86 } ] },
    { p: '1720623784273-f9388b9aa535', text: 'Watching them leave with someone else.', songs: [
      { t: 'Dancing On My Own', a: 'Robyn', y: 2010, v: 'CcNo07Xp8aQ', s: 51 },
      { t: 'Green Light', a: 'Lorde', y: 2017, v: 'dMK_npDG12Q', s: 75 },
      { t: 'Good Luck, Babe!', a: 'Chappell Roan', y: 2024, v: '1RKqOmSkGgM', s: 94 } ] },
    { p: '1542411702-f4a33029283d', text: 'Their side of the bed is still made.', songs: [
      { t: 'Purple Rain', a: 'Prince', y: 1984, v: 'edDiY323768', s: 48 },
      { t: 'Wish You Were Here', a: 'Pink Floyd', y: 1975, v: 'nFs6M4Ay8Co', s: 95 },
      { t: 'Nothing Compares 2 U', a: "Sinéad O'Connor", y: 1990, v: '0-EF60neguk', s: 75 } ] },
    { p: '1514695307237-bfad60f67684', text: "Thunder. The power's out.", songs: [
      { t: 'Running Up That Hill', a: 'Kate Bush', y: 1985, v: 'wp43OdtAAkM', s: 46 },
      { t: 'Enter Sandman', a: 'Metallica', y: 1991, v: 'igeDca78qOA', s: 100 },
      { t: 'Teardrop', a: 'Massive Attack', y: 1998, v: 'u7K72X4eo_s', s: 42 } ] },
    { p: '1636792555214-50774e9ee4cd', text: 'Last day of summer. Nobody says it.', songs: [
      { t: 'Summertime', a: 'DJ Jazzy Jeff & The Fresh Prince', y: 1991, v: 'Kr0tTbTbmVA', s: 14 },
      { t: 'Electric Feel', a: 'MGMT', y: 2008, v: 'MmZexg8sxyk', s: 60 },
      { t: 'As It Was', a: 'Harry Styles', y: 2022, v: 'nujn6wbr-e8', s: 37 } ] }
  ];
  const img = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=72&auto=format&fit=crop`;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rlone1:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('rlone1:' + k, JSON.stringify(v)); } catch (e) { /* no storage */ } }
  };
  // random per player: crypto shuffle, and scenes seen recently go to the back of the queue
  const rnd = n => { const a = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(a); return a[0] % n; };
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const sv0 = store.get('safe', false); let safe = sv0 === true || sv0 === 1;
  let film = [], sc = 0, order = [], picks = [], player = null, ready = false, cur = -1, tick = null, queued = null;

  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }

  function newFilm(len) {
    const recent = store.get('recent', []);
    const fresh = shuffle(SCENES.map((_, i) => i).filter(i => !recent.includes(i)));
    const old = recent.filter(i => i < SCENES.length);              // oldest first
    film = fresh.concat(old).slice(0, len);
    store.set('recent', recent.filter(i => !film.includes(i)).concat(film).slice(-SCENES.length + 4));
    sc = 0; picks = [];
  }

  // ---------- YouTube player ----------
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
        onReady: () => { ready = true; if (queued !== null) { const q = queued; queued = null; play(q); } },
        onStateChange: e => {
          const now = $('.now');
          if (e.data === YT.PlayerState.PLAYING) { now && now.classList.add('on'); startTick(); }
          else { now && now.classList.remove('on'); if (e.data === YT.PlayerState.ENDED) stopTick(true); }
        },
        onError: e => showErr(cur, e.data)
      }
    });
  };
  const songAt = i => SCENES[film[sc]].songs[order[i]];
  function play(i) {
    if (safe) return;
    const song = songAt(i);
    cur = i;
    document.querySelectorAll('.trk').forEach((el, k) => el.classList.toggle('playing', k === i));
    $('.now .nt').innerHTML = `Best part of <b>${esc(song.t)}</b> · ${esc(song.a)}`;
    const idle = $('.idle'); if (idle) idle.remove();
    if (!ready) { queued = i; return; }
    player.loadVideoById({ videoId: song.v, startSeconds: song.s, endSeconds: song.s + CLIP });
  }
  function startTick() {
    clearInterval(tick);
    tick = setInterval(() => {
      if (!player || cur < 0) return;
      const s = songAt(cur), p = Math.max(0, Math.min(1, (player.getCurrentTime() - s.s) / CLIP));
      const b = document.querySelectorAll('.trk .bar i')[cur]; if (b) b.style.width = (p * 100) + '%';
    }, 250);
  }
  function stopTick(done) { clearInterval(tick); if (done && cur >= 0) { const b = document.querySelectorAll('.trk .bar i')[cur]; if (b) b.style.width = '100%'; } }
  function showErr(i, code) {
    if (i < 0) return;
    const s = songAt(i), el = document.querySelectorAll('.trk')[i]; if (!el || el.querySelector('.err')) return;
    const why = code === 101 || code === 150 ? 'The label doesn\'t allow this video on other sites.' : 'This video can\'t play here.';
    el.insertAdjacentHTML('beforeend', `<p class="err">${why} <a href="https://www.youtube.com/watch?v=${esc(s.v)}&t=${s.s}s" target="_blank" rel="noopener">Open on YouTube</a></p>`);
  }

  // ---------- screens ----------
  function intro() {
    const bg = SCENES[rnd(SCENES.length)].p;
    $('#app').innerHTML = `<section class="scene hero" style="--img:url('${img(bg, 1200)}')"><div class="cap">
      <small>Your life is a film</small><h2>Every scene needs a soundtrack.</h2></div></section>
      <section class="card intro">
      <p>Each scene gets <b>3 songs</b>. Hear the best part of each, then keep <b>one</b>. The other two are gone for good.</p>
      <div class="row"><button class="btn acc grow" id="go">Short film · 10 scenes</button><button class="btn ghost grow" id="go2">Director's cut · all ${SCENES.length}</button></div></section>`;
    $('#go').addEventListener('click', () => { newFilm(10); scene(); });
    $('#go2').addEventListener('click', () => { newFilm(SCENES.length); scene(); });
  }
  function scene() {
    const S = SCENES[film[sc]]; cur = -1; stopTick();
    order = shuffle([0, 1, 2]);
    if (player && ready) try { player.stopVideo(); } catch (e) { /* ignore */ }
    $('#app').innerHTML = `
      <div class="scene" style="--img:url('${img(S.p, 1200)}')"><div class="cap"><small>Scene ${sc + 1} of ${film.length}</small><h2>${esc(S.text)}</h2></div></div>
      <div class="stage">
        <div class="screen">${safe ? '<div class="idle"><b>Streamer-safe is on</b>No audio. Chat, sing them!</div>' : '<div id="yt"></div><div class="idle"><b>Press play on a song</b>You\'ll hear the best part.</div>'}</div>
        <div class="now"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="nt">${safe ? 'Read the titles out loud. Chat does the rest.' : 'Nothing playing yet'}</span></div>
      </div>
      <p class="ask">Which one stays?</p>
      <div class="tracks">${order.map((o, i) => { const s = S.songs[o]; return `
        <div class="trk"><span class="n">${'ABC'[i]}</span><div class="t"><b>${esc(s.t)}</b><span>${esc(s.a)} · ${s.y}</span></div>
          <div class="act">${safe ? '' : `<button class="btn ghost pl" data-i="${i}" aria-label="Play the best part of ${esc(s.t)}"><svg class="ic" style="width:18px;height:18px"><use href="#i-play"/></svg></button>`}<button class="btn yel sv" data-i="${i}">Keep</button></div>
          ${safe ? '' : '<div class="bar"><i></i></div>'}</div>`; }).join('')}</div>`;
    document.querySelectorAll('.pl').forEach(b => b.addEventListener('click', () => play(+b.dataset.i)));
    document.querySelectorAll('.sv').forEach(b => b.addEventListener('click', () => keep(+b.dataset.i)));
    if (sc + 1 < film.length) new Image().src = img(SCENES[film[sc + 1]].p, 1200);   // preload next photo
    if (!safe) { player = null; ready = false; loadAPI(); }
    if (Chat.on) Chat.startRound();
  }
  function keep(i) {
    const S = SCENES[film[sc]], kept = songAt(i);
    if (player && ready) try { player.pauseVideo(); } catch (e) { /* ignore */ }
    stopTick();
    picks[sc] = order[i];
    const chatLine = Chat.on ? Chat.endRound(i) : '';
    document.querySelectorAll('.trk').forEach((el, k) => { el.classList.remove('playing'); el.classList.add(k === i ? 'saved' : 'gone'); });
    document.querySelectorAll('.trk .act').forEach(a => a.remove());
    const last = sc === film.length - 1;
    $('.tracks').insertAdjacentHTML('afterend', `<p style="text-align:center;color:var(--soft);margin:0 0 12px">You kept <b style="color:#fff">${esc(kept.t)}</b>. ${order.filter((_, k) => k !== i).map(o => esc(S.songs[o].t)).join(' and ')} are gone.</p>${chatLine}
      <div class="row"><button class="btn acc grow" id="next">${last ? 'See your soundtrack' : 'Next scene'}</button></div>`);
    $('#next').focus({ preventScroll: true });
    $('#next').addEventListener('click', () => { if (last) end(); else { sc++; scene(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  }
  function end() {
    if (player && ready) try { player.stopVideo(); } catch (e) { /* ignore */ }
    const rows = film.map((f, k) => ({ s: SCENES[f], p: SCENES[f].songs[picks[k]] }));
    const decades = {}; rows.forEach(r => { const d = Math.floor(r.p.y / 10) * 10; decades[d] = (decades[d] || 0) + 1; });
    const top = Object.entries(decades).sort((a, b) => b[1] - a[1])[0];
    const era = `${String(top[0]).slice(2)}s`;
    $('#app').innerHTML = `<section class="card">
      <h2 style="margin:0;font:400 30px/1.1 var(--head)">Your soundtrack</h2>
      <p style="margin:6px 0 0;color:var(--soft)">Your film sounds most like the <b style="color:#fff">${era}</b> (${top[1]} of ${rows.length} songs).</p>
      ${Chat.on ? Chat.summary(rows.length) : ''}
      <ul class="sound">${rows.map(r => `<li style="--img:url('${img(r.s.p, 300)}')"><div><small>${esc(r.s.text)}</small><b>${esc(r.p.t)}</b> <span style="color:var(--mute)">· ${esc(r.p.a)}</span></div></li>`).join('')}</ul>
      <div class="row"><button class="btn acc grow" id="again">New film</button><button class="btn yel grow" id="share">Copy result</button></div></section>`;
    $('#again').addEventListener('click', () => { intro(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    $('#share').addEventListener('click', () => {
      const txt = '🎬 ONE TRACK · my soundtrack (' + era + ' energy)\n' + rows.map((r, k) => `${k + 1}. ${r.p.t} (${r.p.a})`).join('\n') + '\nredlinetrivia.com';
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied!'), () => toast('Copy failed, sorry'));
    });
  }

  // ---------- Twitch chat (read-only, anonymous): chat votes A, B or C ----------
  const Chat = {
    on: false, live: false, ws: null, ch: '', votes: new Map(), open: false, agree: 0, result: '', retry: 0,
    vote(t) {
      const w = t.trim().toLowerCase().split(/\s+/)[0].replace(/[!.?]+$/, '');
      return { a: 0, '1': 0, b: 1, '2': 1, c: 2, '3': 2 }[w];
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
      if ($('.trk .sv')) this.startRound();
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
    msg(user, text) { if (!this.open) return; const v = this.vote(text); if (v !== undefined) { this.votes.set(user, v); this.render(); } },
    counts() { const c = [0, 0, 0]; this.votes.forEach(v => c[v]++); return c; },
    startRound() { this.open = true; this.votes.clear(); this.result = ''; if (!sc) this.agree = 0; this.render(); },
    endRound(i) {
      this.open = false;
      const c = this.counts(), n = c[0] + c[1] + c[2];
      if (!n) { this.result = ''; this.render(); return ''; }
      const w = c.indexOf(Math.max(...c)), same = c[i] === c[w];
      if (same) this.agree++;
      this.result = same ? `Chat agreed: <b>${'ABC'[i]}</b> (${Math.round(c[i] / n * 100)}% of ${n})` : `Chat wanted <b>${'ABC'[w]}</b>, ${esc(songAt(w).t)} (${Math.round(c[w] / n * 100)}% of ${n})`;
      this.render();
      return `<p style="text-align:center;color:var(--tw);font-size:15px;margin:-4px 0 12px">💬 ${this.result}</p>`;
    },
    summary(n) { return `<p style="margin:6px 0 0;color:var(--tw)">💬 You and chat agreed on <b>${this.agree}</b> of ${n} scenes.</p>`; },
    status(t) { const el = $('#chanSt'); if (el) el.textContent = t; },
    render() {
      const el = $('#chat'); if (!el) return;
      if (!this.on) { el.hidden = true; return; }
      el.hidden = false; el.classList.toggle('live', this.live);
      let mid = '';
      if (this.open) {
        const c = this.counts(), n = c[0] + c[1] + c[2];
        mid = n ? `<span>${n} ${n === 1 ? 'vote' : 'votes'}</span><div class="bar">${c.map((x, k) => `<i style="width:${x / n * 100}%">${x ? 'ABC'[k] + ' ' + Math.round(x / n * 100) + '%' : ''}</i>`).join('')}</div>` : '<span>Chat: type <b>A</b>, <b>B</b> or <b>C</b> to vote</span>';
      } else if (this.result) mid = `<span>${this.result}</span>`;
      el.innerHTML = `<span class="dot"></span><b>#${esc(this.ch)}</b>${mid}`;
    }
  };

  // ---------- switches & dialog ----------
  const tog = $('#safe');
  tog.setAttribute('aria-checked', safe);
  tog.addEventListener('click', () => {
    safe = !safe; tog.setAttribute('aria-checked', safe); store.set('safe', safe);
    if ($('.trk .sv')) scene();
    toast(safe ? 'Streamer-safe on: no audio' : 'Audio on');
  });
  const dlg = $('#setD');
  $('#chatBtn').addEventListener('click', () => { $('#chan').value = Chat.ch || store.get('chan', ''); $('#chanGo').textContent = Chat.on ? 'Disconnect' : 'Connect'; dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
  $('#chanGo').addEventListener('click', () => {
    const v = $('#chan').value.trim().toLowerCase();
    if (Chat.on && (!v || v === Chat.ch)) { Chat.close(); store.set('chan', ''); Chat.status('Disconnected.'); $('#chanGo').textContent = 'Connect'; return; }
    Chat.connect(v); $('#chanGo').textContent = Chat.on ? 'Disconnect' : 'Connect';
  });
  $('#chan').addEventListener('keydown', e => { if (e.key === 'Enter') $('#chanGo').click(); });

  window.__OT = { SCENES, Chat, get film() { return film; }, get sc() { return sc; }, get order() { return order; } };
  intro();
  if (store.get('chan', '')) Chat.connect(store.get('chan', ''));
})();
