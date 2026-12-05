/* Pole Position: three grids a day, five contenders each, line them up biggest to smallest.
   Right box 200 points, one box off 80. Data: data/pole.json (items are stored biggest first). Storage prefix rlpole1:. */
(function () {
  'use strict';
  const CFG = window.PP_CONFIG || {};
  const ROUNDS = 3, SLOTS = 5, PTS = [200, 80], MAX = ROUNDS * SLOTS * PTS[0];
  const K = RLKit({ key: 'rlpole1:', data: 'data/pole.json', site: CFG.SITE_URL, max: MAX, unit: 'grids', perfect: 'Front rows', replay: CFG.REPLAY });
  const { $, esc, fmt, calm } = K;
  const card = $('#card'), pipsEl = $('#pips');
  const COLORS = ['#ff5a52', '#ffd23f', '#4aa8ff', '#b77bff', '#ff8a1f'];
  let G, st; // today's grids, saved state {r:[{place:[...], pts}], cur:[slot -> item index or null]}
  const save = () => K.S.set('p' + K.n, st);
  const total = () => st.r.reduce((t, x) => t + x.pts, 0);
  const order = k => { const r = K.seeded(K.n * 7919 + k * 31 + 5); const a = [0, 1, 2, 3, 4]; for (let i = 4; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (a.every((x, i) => x === i)) a.reverse(); return a; };
  const grade = (slot, item) => { const d = Math.abs(slot - item); return d === 0 ? 'ok' : d === 1 ? 'mid' : 'no'; };
  const ptsOf = place => place.reduce((t, it, s) => t + (Math.abs(s - it) === 0 ? PTS[0] : Math.abs(s - it) === 1 ? PTS[1] : 0), 0);

  function paint(cur, pop) {
    pipsEl.innerHTML = Array.from({ length: ROUNDS }, (_, i) => { const r = st.r[i]; const c = r ? (r.pts === 1000 ? 'ok' : r.pts >= 400 ? 'mid' : 'no') : i === cur ? 'cur' : ''; return `<span class="pip ${c}${i === pop ? ' pop' : ''}">${r ? fmt(r.pts) : 'G' + (i + 1)}</span>`; }).join('');
    $('#score').innerHTML = `${fmt(total())}<small>points</small>`;
  }
  const carHTML = (k, it, extra = '') => { const x = G[k].items[it]; return `<div class="car" data-it="${it}" role="button" tabindex="0" aria-label="${esc(x.n)}"><svg class="nose" style="color:${COLORS[it % 5]}"><use href="#i-car"/></svg><span class="tx"><b>${esc(x.n)}</b>${x.d ? `<small>${esc(x.d)}</small>` : ''}</span>${extra}</div>`; };

  function ask() {
    const k = st.r.length, g = G[k];
    if (!st.cur) { st.cur = Array(SLOTS).fill(null); save(); }
    paint(k);
    card.innerHTML = `
      <div class="chips"><span class="chip">Grid ${k + 1} of ${ROUNDS}</span><span class="chip k">${esc(g.c)}</span></div>
      <div class="head"><h2>${esc(g.w)}</h2><span class="crit"><svg class="ic"><use href="#i-down"/></svg>${esc(g.k)}</span></div>
      <div class="arena">
        <div class="asphalt"><span class="kerb-l"></span><span class="kerb-r"></span><div class="stand" aria-hidden="true"><svg viewBox="0 0 600 58" preserveAspectRatio="none"><rect width="600" height="58" fill="#1c1638"/><path d="M0 10H600" stroke="#a6e22e" stroke-width="3" opacity=".6"/>${Array.from({ length: 4 }, (_, r) => Array.from({ length: 50 }, (_, i) => `<circle cx="${6 + i * 12 + (r % 2) * 6}" cy="${20 + r * 10}" r="3.3" fill="${['#ff5a52', '#ffd23f', '#4aa8ff', '#e9e6f7', '#a6e22e', '#b77bff'][(i * 5 + r * 3) % 6]}" opacity="${0.35 + ((i * 11 + r * 7) % 7) / 14}"/>`).join('')).join('')}</svg></div><div class="gantry" id="gantry"><small>BIGGEST FIRST</small>${'<span></span>'.repeat(5)}</div><div class="grid" id="grid">${Array.from({ length: SLOTS }, (_, s) => `<div class="slot s${s}" data-s="${s}" data-p="P${s + 1}"></div>`).join('')}</div></div>
        <div><div class="tray" id="tray"></div>
          <div class="actions"><button class="btn acc grow" id="go" disabled>Lights out</button><button class="btn ghost" id="clr">Clear</button></div></div>
      </div>
      <p class="hint" id="hint">Tap a contender to put it in the next free box, or drag it into place.</p>`;
    render(k);
    $('#go').addEventListener('click', () => lightsOut(k));
    $('#clr').addEventListener('click', () => { st.cur = Array(SLOTS).fill(null); save(); render(k); });
  }
  function render(k) {
    const placed = new Set(st.cur.filter(x => x != null));
    const tray = $('#tray');
    tray.innerHTML = '<div class="lab">Contenders</div>' + order(k).filter(it => !placed.has(it)).map((it, j) => carHTML(k, it).replace('class="car"', `class="car" style="animation-delay:${j * 60}ms"`)).join('') || '';
    if (placed.size === SLOTS) tray.innerHTML = '<div class="lab">Contenders</div><p class="hint full" style="margin:0;text-align:left">Grid full. Happy with it? Lights out!</p>';
    document.querySelectorAll('.slot').forEach(sl => { const s = +sl.dataset.s, it = st.cur[s]; sl.innerHTML = it == null ? '<span class="empty">empty</span>' : carHTML(k, it); });
    $('#go').disabled = placed.size !== SLOTS;
    document.querySelectorAll('#gantry span').forEach((l, i) => l.classList.toggle('on', i < placed.size));
    bindDrag(k);
  }
  function put(k, it, slot) { // slot null = first free; it already on the grid moves (swap if needed)
    const from = st.cur.indexOf(it);
    if (slot == null) slot = st.cur.indexOf(null);
    if (slot < 0) return;
    const there = st.cur[slot];
    if (from >= 0) st.cur[from] = there; // swap
    st.cur[slot] = it; save(); render(k);
  }
  function unplace(k, it) { const s = st.cur.indexOf(it); if (s >= 0) { st.cur[s] = null; save(); render(k); } }

  // pointer drag with a click fallback
  function bindDrag(k) {
    card.querySelectorAll('.car').forEach(el => {
      const it = +el.dataset.it, inSlot = !!el.closest('.slot');
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inSlot ? unplace(k, it) : put(k, it, null); } });
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        const x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null;
        const move = ev => {
          if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
          if (!ghost) { const r = el.getBoundingClientRect(); ghost = el.cloneNode(true); ghost.classList.add('dragging'); ghost.style.width = r.width + 'px'; document.body.appendChild(ghost); el.style.opacity = '.35'; }
          ghost.style.left = (ev.clientX - 40) + 'px'; ghost.style.top = (ev.clientY - 22) + 'px';
          const t = document.elementFromPoint(ev.clientX, ev.clientY); const sl = t && t.closest('.slot');
          if (over && over !== sl) over.classList.remove('over'); over = sl; if (sl) sl.classList.add('over');
        };
        const up = ev => {
          document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
          if (over) over.classList.remove('over');
          if (!ghost) { inSlot ? unplace(k, it) : put(k, it, null); return; }
          ghost.remove(); el.style.opacity = '';
          const t = document.elementFromPoint(ev.clientX, ev.clientY);
          const sl = t && t.closest('.slot'), tr = t && t.closest('.tray');
          if (sl) put(k, it, +sl.dataset.s); else if (tr && inSlot) unplace(k, it); else render(k);
        };
        document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
      });
    });
  }

  function lightsOut(k) {
    const place = st.cur.slice(), pts = ptsOf(place);
    st.r.push({ place, pts }); st.cur = null; save();
    const g = G[k], last = st.r.length >= ROUNDS;
    $('#go').disabled = true; $('#clr').disabled = true;
    card.querySelectorAll('.car').forEach(c => { c.style.pointerEvents = 'none'; });
    const lights = $('#gantry'); const spans = [...lights.querySelectorAll('span')]; spans.forEach(x => x.classList.remove('on')); let i = 0;
    const step = () => {
      if (i < 5) { spans[i++].classList.add('on'); setTimeout(step, calm ? 0 : 260); return; }
      setTimeout(() => { lights.classList.add('go'); spans.forEach(s => s.classList.remove('on')); reveal(k, place, pts, last); }, calm ? 0 : 380);
    };
    step();
    if (last) recordFinish();
  }
  function reveal(k, place, pts, last) {
    const g = G[k];
    paint(-1, k);
    document.querySelectorAll('.slot').forEach(sl => {
      const s = +sl.dataset.s, it = place[s], gr = grade(s, it);
      sl.classList.add(gr);
      sl.innerHTML = carHTML(k, it, gr === 'ok' ? '' : `<span class="moved">really P${it + 1}</span>`);
    });
    const perfect = pts === SLOTS * PTS[0];
    if (perfect) { K.fly('+' + fmt(pts)); K.confetti(); } else if (pts >= 400) K.fly('+' + fmt(pts), '#ffd23f'); else { K.flash(); K.shake($('main')); }
    const head = perfect ? 'Perfect grid!' : pts >= 600 ? 'Front-row stuff' : pts >= 360 ? 'Midfield' : 'Back of the grid';
    $('.arena').insertAdjacentHTML('afterend', `
      <p class="msg"><span class="v ${perfect ? 'ok' : pts >= 360 ? 'mid' : 'no'}">${head}</span><span class="s"><b>+${fmt(pts)} pts</b> for this grid</span></p>
      <ol class="truth">${g.items.map((x, i) => `<li style="animation-delay:${i * 70}ms"><span class="pp">P${i + 1}</span><span>${esc(x.n)}${x.d ? ` <small>· ${esc(x.d)}</small>` : ''}</span><span class="vv">${esc(x.s)}</span></li>`).join('')}</ol>
      <p class="src">Source: ${esc(g.src)}</p>
      <div class="row"><button class="btn ${last ? 'yel' : 'acc'} grow" id="next">${last ? 'See your result' : 'Next grid'}</button></div>`);
    $('#hint').remove(); $('.actions').remove();
    $('#tray').innerHTML = '<div class="lab">The real grid is below</div>';
    const nx = $('#next'); nx.addEventListener('click', () => last ? done(true) : ask()); nx.focus({ preventScroll: true });
  }

  function recordFinish() { K.record(total(), st.r.every(x => x.pts === SLOTS * PTS[0])); }
  const emo = () => st.r.map(x => x.place.map((it, s) => ({ ok: '🟩', mid: '🟨', no: '🟥' }[grade(s, it)])).join('')).join('\n');
  const shareText = () => `🏎️ Pole Position #${K.n} · ${fmt(total())} pts${st.r.every(x => x.pts === 1000) ? ' · Front row 🏆' : ''}\n${emo()}\n${K.site()}`;
  function done(fresh) {
    paint(-1);
    const sc = total(), perfect = st.r.every(x => x.pts === 1000);
    if (fresh && perfect) K.confetti();
    const head = perfect ? 'Front row!' : sc >= 2400 ? 'Podium finish' : sc >= 1600 ? 'Solid race' : 'Tough grid today';
    card.innerHTML = `<div class="fin">
      <div class="chips"><span class="chip">Pole Position #${K.n}${K.PREVIEW ? ' · preview' : ''}</span></div>
      <h2>${head}</h2>
      <div class="big"><span class="pts" id="bigPts">${fmt(sc)}</span><span class="of">of ${fmt(MAX)} points</span></div>
      <p class="emo" aria-label="Your grids">${emo()}</p>
      ${perfect ? `<div class="badge"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#ffd23f" stroke="#a77c00" stroke-width="3"/><text x="24" y="31" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="20" fill="#2a1d00">P1</text></svg><div><b>Front Row badge</b><span>All three grids perfect.</span></div></div>` : ''}
      ${K.finButtons('/timetrial', 'Time Trial')}
      ${K.PREVIEW ? '<p class="next">Preview mode: nothing is saved and stats are not counted.</p>' : K.statsHTML('Front rows')}
      ${K.countdown()}
      <ul class="review">${G.map((g, i) => { const r = st.r[i]; const c = r.pts === 1000 ? 'ok' : r.pts >= 400 ? 'mid' : 'no'; return `<li class="${c}"><span class="n">${i + 1}</span><div>${esc(g.w)} · ${esc(g.k.toLowerCase())}<span class="a">${g.items.map((x, j) => `${j + 1}. ${esc(x.n)}`).join(' · ')}</span></div><span class="p">${fmt(r.pts)}</span></li>`; }).join('')}</ul>
      <p class="more">Think a grid is wrong? Email <a href="mailto:redlinetrivia@gmail.com?subject=Pole%20Position%20%23${K.n}">redlinetrivia@gmail.com</a>.</p></div>`;
    if (fresh) { K.countUp($('#bigPts'), sc); window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }
    K.bindFin(shareText, restart);
  }
  function restart(num) { K.n = num; G = K.dayOf(num); st = { r: [], cur: null }; save(); $('#no').textContent = '#' + num; ask(); }

  K.start(day => {
    G = day; st = K.S.get('p' + K.n, null) || { r: [], cur: null };
    if (st.r.length >= ROUNDS) return done(false);
    ask();
  });
})();
