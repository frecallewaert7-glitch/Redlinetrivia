/* One Track (demo): 3 scenes, 3 songs each, keep one per scene.
   Music streams from YouTube's official embedded player (visible, never audio-only), which plays
   only the best part: loadVideoById with startSeconds/endSeconds. Videos are album-timed uploads
   (official audio / "Provided to YouTube"), so the start times match synced-lyrics timestamps.
   Streamer-safe mode loads no audio at all. */
(function () {
  'use strict';
  const CLIP = 18; // seconds per best part
  const SCENES = [
    { mood: '#1b2a6b', text: '3 AM. Empty highway. Just you and the streetlights.',
      art: '<circle cx="110" cy="30" r="16" fill="#fff8d6"/><path d="M0 110 60 60h30l60 50" fill="#0d1236"/><path d="M73 62v48" stroke="#ffd23f" stroke-width="3" stroke-dasharray="8 8"/>',
      songs: [
        { t: 'Blinding Lights', a: 'The Weeknd', v: 'fHI8X4OXluQ', s: 59 },
        { t: 'Nightcall', a: 'Kavinsky', v: 'MV_3Dpw-BRY', s: 31 },
        { t: 'Midnight City', a: 'M83', v: 'K8v_DaCcORQ', s: 56 } ] },
    { mood: '#0f4a2c', text: 'Last minute of the final. Your team is one goal down.',
      art: '<rect x="20" y="10" width="6" height="60" fill="#cfd6e6"/><rect x="120" y="10" width="6" height="60" fill="#cfd6e6"/><circle cx="23" cy="12" r="9" fill="#fff8d6"/><circle cx="123" cy="12" r="9" fill="#fff8d6"/><path d="M0 110 C40 80 110 80 150 110z" fill="#0a2e1c"/>',
      songs: [
        { t: 'Seven Nation Army', a: 'The White Stripes', v: 'D_QLxj8jCF0', s: 51 },
        { t: 'Eye of the Tiger', a: 'Survivor', v: 'btPJPFnesV4', s: 82 },
        { t: 'We Will Rock You', a: 'Queen', v: 'I7HR7Nd2FqU', s: 22 } ] },
    { mood: '#2b3340', text: 'They left you on read. It\'s raining. Of course it is.',
      art: '<path d="M30 40a22 22 0 0 1 42-8 18 18 0 0 1 30 14H30z" fill="#9aa6bd"/>' + [0, 1, 2, 3, 4, 5].map(i => `<path d="M${36 + i * 12} 56l-6 16" stroke="#7fb4ff" stroke-width="3" stroke-linecap="round"/>`).join(''),
      songs: [
        { t: 'Someone Like You', a: 'Adele', v: 'XqoanTj5pNY', s: 73 },
        { t: 'drivers license', a: 'Olivia Rodrigo', v: 'l0txe6yk8Kc', s: 143 },
        { t: 'Somebody That I Used to Know', a: 'Gotye ft. Kimbra', v: '8UVNT4wvIGY', s: 92 } ] }
  ];
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let safe = false; try { safe = localStorage.getItem('rlone1:safe') === '1'; } catch (e) { /* no storage */ }
  let sc = 0, picks = [], player = null, ready = false, cur = -1, tick = null, queued = null;

  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }

  // ---------- YouTube player ----------
  function loadAPI() {
    if (window.YT && window.YT.Player) { window.onYouTubeIframeAPIReady(); return; }
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { const i = $('.idle'); if (i) i.innerHTML = '<b>YouTube didn\'t load</b>Check your connection or turn on Streamer-safe.'; };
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
          else { now && now.classList.remove('on'); if (e.data === YT.PlayerState.ENDED) { stopTick(true); } }
        },
        onError: e => showErr(cur, e.data)
      }
    });
  };
  function play(i) {
    if (safe) return;
    const song = SCENES[sc].songs[i];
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
      const s = SCENES[sc].songs[cur], p = Math.max(0, Math.min(1, (player.getCurrentTime() - s.s) / CLIP));
      const b = document.querySelectorAll('.trk .bar i')[cur]; if (b) b.style.width = (p * 100) + '%';
    }, 250);
  }
  function stopTick(done) { clearInterval(tick); if (done && cur >= 0) { const b = document.querySelectorAll('.trk .bar i')[cur]; if (b) b.style.width = '100%'; } }
  function showErr(i, code) {
    if (i < 0) return;
    const s = SCENES[sc].songs[i], el = document.querySelectorAll('.trk')[i]; if (!el || el.querySelector('.err')) return;
    const why = code === 101 || code === 150 ? 'The label doesn\'t allow this video on other sites.' : 'This video can\'t play here.';
    el.insertAdjacentHTML('beforeend', `<p class="err">${why} <a href="https://www.youtube.com/watch?v=${esc(s.v)}&t=${s.s}s" target="_blank" rel="noopener">Open on YouTube</a></p>`);
  }

  // ---------- screens ----------
  function intro() {
    $('#app').innerHTML = `<section class="card intro">
      <h2 style="margin:0 0 6px;font:400 28px/1.1 var(--head)">Every scene needs a soundtrack.</h2>
      <p>You get <b>3 scenes</b>. Each one has <b>3 songs</b>. Hear the best part of each, then keep <b>one</b>. The other two are gone for good.</p>
      <div class="row"><button class="btn acc grow" id="go">Start the film</button></div></section>`;
    $('#go').addEventListener('click', () => { sc = 0; picks = []; scene(); });
  }
  function scene() {
    const S = SCENES[sc]; cur = -1; stopTick();
    if (player && ready) try { player.stopVideo(); } catch (e) { /* ignore */ }
    $('#app').innerHTML = `
      <div class="scene" style="--mood:${S.mood}"><small>Scene ${sc + 1} of ${SCENES.length}</small><h2>${esc(S.text)}</h2>
        <svg class="art" viewBox="0 0 150 110" aria-hidden="true">${S.art}</svg></div>
      <div class="stage">
        <div class="screen">${safe ? '<div class="idle"><b>Streamer-safe is on</b>No audio. Chat, sing them!</div>' : '<div id="yt"></div><div class="idle"><b>Press play on a song</b>You\'ll hear the best part.</div>'}</div>
        <div class="now"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="nt">${safe ? 'Read the titles out loud. Chat does the rest.' : 'Nothing playing yet'}</span></div>
      </div>
      <div class="tracks">${S.songs.map((s, i) => `
        <div class="trk"><span class="n">${'ABC'[i]}</span><div class="t"><b>${esc(s.t)}</b><span>${esc(s.a)}</span></div>
          <div class="act">${safe ? '' : `<button class="btn ghost pl" data-i="${i}" aria-label="Play the best part of ${esc(s.t)}"><svg class="ic" style="width:18px;height:18px"><use href="#i-play"/></svg></button>`}<button class="btn yel sv" data-i="${i}">Keep</button></div>
          ${safe ? '' : '<div class="bar"><i></i></div>'}</div>`).join('')}</div>`;
    document.querySelectorAll('.pl').forEach(b => b.addEventListener('click', () => play(+b.dataset.i)));
    document.querySelectorAll('.sv').forEach(b => b.addEventListener('click', () => keep(+b.dataset.i)));
    if (!safe) { player = null; ready = false; loadAPI(); }
  }
  function keep(i) {
    const S = SCENES[sc];
    if (player && ready) try { player.pauseVideo(); } catch (e) { /* ignore */ }
    stopTick();
    picks[sc] = i;
    document.querySelectorAll('.trk').forEach((el, k) => { el.classList.remove('playing'); el.classList.add(k === i ? 'saved' : 'gone'); });
    document.querySelectorAll('.trk .act').forEach(a => a.remove());
    const last = sc === SCENES.length - 1;
    $('.tracks').insertAdjacentHTML('afterend', `<p style="text-align:center;color:var(--soft);margin:0 0 12px">You kept <b style="color:#fff">${esc(S.songs[i].t)}</b>. ${S.songs.filter((_, k) => k !== i).map(s => esc(s.t)).join(' and ')} are gone.</p>
      <div class="row"><button class="btn acc grow" id="next">${last ? 'See your soundtrack' : 'Next scene'}</button></div>`);
    $('#next').focus({ preventScroll: true });
    $('#next').addEventListener('click', () => { if (last) end(); else { sc++; scene(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  }
  function end() {
    if (player && ready) try { player.stopVideo(); } catch (e) { /* ignore */ }
    const rows = SCENES.map((S, k) => ({ s: S.text, p: S.songs[picks[k]] }));
    $('#app').innerHTML = `<section class="card">
      <h2 style="margin:0;font:400 30px/1.1 var(--head)">Your soundtrack</h2>
      <ul class="sound">${rows.map(r => `<li><small>${esc(r.s)}</small><b>${esc(r.p.t)}</b> <span style="color:var(--mute)">· ${esc(r.p.a)}</span></li>`).join('')}</ul>
      <div class="row"><button class="btn acc grow" id="again">Play again</button><button class="btn yel grow" id="share">Copy result</button></div></section>`;
    $('#again').addEventListener('click', () => { sc = 0; picks = []; scene(); });
    $('#share').addEventListener('click', () => {
      const txt = '🎬 ONE TRACK · my soundtrack\n' + rows.map((r, k) => `${k + 1}. ${r.p.t} (${r.p.a})`).join('\n') + '\nredlinetrivia.com';
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied!'), () => toast('Copy failed, sorry'));
    });
  }

  const tog = $('#safe');
  tog.setAttribute('aria-checked', safe);
  tog.addEventListener('click', () => {
    safe = !safe; tog.setAttribute('aria-checked', safe);
    try { localStorage.setItem('rlone1:safe', safe ? '1' : '0'); } catch (e) { /* no storage */ }
    if ($('.scene') && !$('#next')) scene();
    toast(safe ? 'Streamer-safe on: no audio' : 'Audio on');
  });
  window.__OT = { SCENES, get sc() { return sc; } };
  intro();
})();
