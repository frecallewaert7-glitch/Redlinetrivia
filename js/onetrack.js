/* One Track (demo): every scene of your film gets one song. 3 songs per scene, keep one.
   Music streams from YouTube's official embedded player (visible, never audio-only), which plays
   only the best part: loadVideoById with startSeconds/endSeconds. Videos are album-timed uploads
   (official audio / "Provided to YouTube"), so start times match synced-lyrics timestamps.
   Scene photos: Unsplash (free licence, no Unsplash+), hotlinked from images.unsplash.com.
   Streamer-safe mode loads no audio at all. Optional Twitch chat votes A/B/C (read-only, anonymous). */
(function () {
  'use strict';
  const CLIP = 18; // seconds per best part
  // p = Unsplash photo id, pos = background-position for the crop
  const SCENES = [
    { p: '1706984189761-6e53a373d89a', text: '3 AM. Empty highway. Just you and the streetlights.', songs: [
      { t: 'Blinding Lights', a: 'The Weeknd', y: 2019, v: 'fHI8X4OXluQ', s: 59 },
      { t: 'Nightcall', a: 'Kavinsky', y: 2010, v: 'MV_3Dpw-BRY', s: 31 },
      { t: 'Midnight City', a: 'M83', y: 2011, v: 'K8v_DaCcORQ', s: 56 }] },
    { p: '1706675780107-7c43cc487928', text: 'Last minute of the final. Your team is one goal down.', songs: [
      { t: 'Seven Nation Army', a: 'The White Stripes', y: 2003, v: 'D_QLxj8jCF0', s: 51 },
      { t: 'Eye of the Tiger', a: 'Survivor', y: 1982, v: 'btPJPFnesV4', s: 82 },
      { t: 'We Will Rock You', a: 'Queen', y: 1977, v: '6eCIQSHY8UI', s: 22 }] },
    { p: '1643287146701-93c795880dda', text: 'They left you on read. It\'s raining. Of course it is.', songs: [
      { t: 'Someone Like You', a: 'Adele', y: 2011, v: 'XqoanTj5pNY', s: 73 },
      { t: 'drivers license', a: 'Olivia Rodrigo', y: 2021, v: 'l0txe6yk8Kc', s: 143 },
      { t: 'Somebody That I Used to Know', a: 'Gotye ft. Kimbra', y: 2011, v: '8UVNT4wvIGY', s: 92 }] },
    { p: '1562428247-1898424e2327', text: 'First day of summer break. Windows down.', songs: [
      { t: 'Mr. Blue Sky', a: 'Electric Light Orchestra', y: 1977, v: 'bJ8Sz8CJY5g', s: 48 },
      { t: 'Walking on Sunshine', a: 'Katrina & The Waves', y: 1985, v: 'HmR2IZjuMVc', s: 51 },
      { t: 'Levitating', a: 'Dua Lipa', y: 2020, v: 'OsfAnsMY21M', s: 41 }] },
    { p: '1708569177086-2710ef4b1620', text: 'Wedding reception. Last dance. Everyone\'s on the floor.', songs: [
      { t: 'September', a: 'Earth, Wind & Fire', y: 1978, v: '3cKtSlsYVEU', s: 47 },
      { t: 'I Wanna Dance with Somebody', a: 'Whitney Houston', y: 1987, v: '6xzN8Nt0Pok', s: 62 },
      { t: 'Uptown Funk', a: 'Mark Ronson ft. Bruno Mars', y: 2014, v: 'tYvFa2ARD24', s: 49 }] },
    { p: '1504123010103-b1f3fe484a32', text: 'Final boss. One HP left.', songs: [
      { t: 'Thunderstruck', a: 'AC/DC', y: 1990, v: 'lhg9bYNLvOg', s: 2 },
      { t: 'Believer', a: 'Imagine Dragons', y: 2017, v: 'Kx7B-XvmFtE', s: 55 },
      { t: 'The Final Countdown', a: 'Europe', y: 1986, v: 'u6NOYTXRJzA', s: 116 }] },
    { p: '1541339907198-e08756dedf3f', text: 'Graduation day. Caps in the air.', songs: [
      { t: 'Don\'t Stop Believin\'', a: 'Journey', y: 1981, v: 'mM3Vmn4pdog', s: 200 },
      { t: 'Good Riddance (Time of Your Life)', a: 'Green Day', y: 1997, v: 'X2TYH_qTGv8', s: 35 },
      { t: 'Hall of Fame', a: 'The Script ft. will.i.am', y: 2012, v: 'snx5qGUtVi8', s: 43 }] },
    { p: '1616864202566-fbc4c67e2174', text: 'Rooftop at midnight. The whole city below you.', songs: [
      { t: 'Empire State of Mind', a: 'JAY-Z ft. Alicia Keys', y: 2009, v: '_ydMlTassYc', s: 136 },
      { t: 'Starboy', a: 'The Weeknd ft. Daft Punk', y: 2016, v: '3_g2un5M350', s: 41 },
      { t: 'Purple Rain', a: 'Prince', y: 1984, v: 'edDiY323768', s: 48 }] },
    { p: '1517214179493-097cafdee65f', text: 'Road trip. Everyone screaming the chorus.', songs: [
      { t: 'Livin\' on a Prayer', a: 'Bon Jovi', y: 1986, v: 'YBdyc1WDlBQ', s: 202 },
      { t: 'Mr. Brightside', a: 'The Killers', y: 2004, v: 'm2zUrruKjDQ', s: 50 },
      { t: 'Africa', a: 'Toto', y: 1982, v: 'QAo_Ycocl1E', s: 79 }] },
    { p: '1483046521410-4a4232ddcacc', text: 'Snow falling outside. Christmas Eve.', songs: [
      { t: 'Last Christmas', a: 'Wham!', y: 1984, v: 'GJvGf_ifiKw', s: 17 },
      { t: 'All I Want for Christmas Is You', a: 'Mariah Carey', y: 1994, v: 'fRyhqobl0sk', s: 56 },
      { t: 'Fairytale of New York', a: 'The Pogues ft. Kirsty MacColl', y: 1987, v: 'OC68TSowvio', s: 112 }] },
    { p: '1598544919456-fcb105fa7a6f', text: 'Sunrise after an all-nighter.', songs: [
      { t: 'Wake Me Up', a: 'Avicii', y: 2013, v: '2NiyrtYegso', s: 38 },
      { t: 'Clocks', a: 'Coldplay', y: 2002, v: '8Xv_Hg8o1fw', s: 1 },
      { t: 'Dreams', a: 'Fleetwood Mac', y: 1977, v: '5oWyMakvQew', s: 59 }] },
    { p: '1608558259020-0ba7302dc3d1', text: 'The heist went perfectly. Walking away slow.', songs: [
      { t: 'Smooth Criminal', a: 'Michael Jackson', y: 1987, v: 'wkJTd_wKl0k', s: 46 },
      { t: 'bad guy', a: 'Billie Eilish', y: 2019, v: 'ZD6rXLXZOEI', s: 41 },
      { t: 'Sweet Dreams (Are Made of This)', a: 'Eurythmics', y: 1983, v: 'i5_asj1BGFs', s: 8 }] },
    { p: '1525170700600-2355220a3365', text: 'Slow dance at prom.', songs: [
      { t: 'I Don\'t Want to Miss a Thing', a: 'Aerosmith', y: 1998, v: 'GLFp_C0Zi3M', s: 71 },
      { t: 'Perfect', a: 'Ed Sheeran', y: 2017, v: 'ORrFJ63nlcA', s: 61 },
      { t: 'Take My Breath Away', a: 'Berlin', y: 1986, v: '_T7Mb3hj1Ls', s: 48 }] },
    { p: '1641337221253-fdc7237f6b61', text: 'Gym. Last rep. Everything is burning.', songs: [
      { t: 'Stronger', a: 'Kanye West', y: 2007, v: '2ulp_AMut14', s: 1 },
      { t: 'Can\'t Hold Us', a: 'Macklemore & Ryan Lewis', y: 2011, v: '96L5sV7rqX0', s: 84 },
      { t: 'Remember the Name', a: 'Fort Minor', y: 2005, v: 'MJD39Aja1Is', s: 21 }] },
    { p: '1638486071992-536e48c8fa3e', text: 'Leaving your hometown. Everything you own is in the car.', songs: [
      { t: 'Fast Car', a: 'Tracy Chapman', y: 1988, v: 'IJ8i49EqgYI', s: 124 },
      { t: 'Boulevard of Broken Dreams', a: 'Green Day', y: 2004, v: 'cstOSOIln3c', s: 42 },
      { t: 'Somewhere Only We Know', a: 'Keane', y: 2004, v: '0LuignGmX_0', s: 44 }] },
    { p: '1639715541854-04bcb1e9a4a5', text: 'House party. The neighbors just called.', songs: [
      { t: 'Hey Ya!', a: 'Outkast', y: 2003, v: 'ubk1skSE9OA', s: 33 },
      { t: 'Party Rock Anthem', a: 'LMFAO', y: 2011, v: 'fYfeu8nQAwY', s: 30 },
      { t: 'You Shook Me All Night Long', a: 'AC/DC', y: 1980, v: 'SP9t2Iq_zQ8', s: 57 }] },
    { p: '1771979407741-d2534777517b', text: 'Lights out. The race starts now.', songs: [
      { t: 'The Chain', a: 'Fleetwood Mac', y: 1977, v: 'FhgFtXESdPk', s: 180 },
      { t: 'Danger Zone', a: 'Kenny Loggins', y: 1986, v: 'AZIhqWF58og', s: 28 },
      { t: 'Tokyo Drift', a: 'Teriyaki Boyz', y: 2006, v: 'pS5d77DQHOI', s: 10 }] },
    { p: '1554123168-b400f9c806ca', text: 'Saying goodbye at the airport.', songs: [
      { t: 'See You Again', a: 'Wiz Khalifa ft. Charlie Puth', y: 2015, v: '9WU6AlwzdX4', s: 10 },
      { t: 'I Will Always Love You', a: 'Whitney Houston', y: 1992, v: 'tP0zj220CbQ', s: 188 },
      { t: 'Wish You Were Here', a: 'Pink Floyd', y: 1975, v: 'nFs6M4Ay8Co', s: 95 }] },
    { p: '1780802371034-203ae560f15f', text: 'Main character walk through the city.', songs: [
      { t: 'Stayin\' Alive', a: 'Bee Gees', y: 1977, v: 'tIkjGBJb0WQ', s: 44 },
      { t: 'Unwritten', a: 'Natasha Bedingfield', y: 2004, v: 'GwjlFDileSY', s: 48 },
      { t: 'As It Was', a: 'Harry Styles', y: 2022, v: 'nujn6wbr-e8', s: 37 }] },
    { p: '1524679166686-04237b4667b4', text: 'Storm at sea. The boat won\'t hold much longer.', songs: [
      { t: 'Riders on the Storm', a: 'The Doors', y: 1971, v: 'lJZTgynPGT8', s: 44 },
      { t: 'Enter Sandman', a: 'Metallica', y: 1991, v: 'igeDca78qOA', s: 100 },
      { t: 'Radioactive', a: 'Imagine Dragons', y: 2012, v: 'R_BO8C05XLA', s: 55 }] }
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
