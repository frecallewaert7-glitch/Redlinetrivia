/* Pit Board: three hidden numbers a day, six guesses each. Higher/lower plus a heat level (distance as a share of the range).
   A guess within the board's window (tol) scores 1,000 / 800 / 650 / 500 / 350 / 200 by lap; a miss scores up to 150 for closeness.
   Data: data/pitboard.json. Storage prefix rlpit1:. */
(function () {
  'use strict';
  const CFG = window.PB_CONFIG || {};
  const ROUNDS = 3, LAPS = 6, PTS = [1000, 800, 650, 500, 350, 200], MAX = ROUNDS * PTS[0];
  const HEAT = ['COLD', 'COOL', 'WARM', 'HOT', 'BOILING', 'IN THE WINDOW'];
  const K = RLKit({ key: 'rlpit1:', data: 'data/pitboard.json', site: CFG.SITE_URL, max: MAX, unit: 'boards', perfect: 'Lap-one hits', replay: CFG.REPLAY });
  const { $, esc, fmt, calm } = K;
  const card = $('#card'), pipsEl = $('#pips');
  let B, st; // today's boards, state {r:[{g:[...], hit, pts}], cur:[...]}
  const save = () => K.S.set('p' + K.n, st);
  const total = () => st.r.reduce((t, x) => t + x.pts, 0);
  const show = (q, v) => (q.yr ? String(v) : fmt(v, q.dec && v % 1 ? 1 : 0)) + (q.u ? ' ' + q.u : '');
  const heatOf = (q, g) => { if (Math.abs(g - q.a) <= q.tol) return 5; const e = Math.abs(g - q.a) / (q.hi - q.lo); return e <= 0.03 ? 4 : e <= 0.08 ? 3 : e <= 0.18 ? 2 : e <= 0.35 ? 1 : 0; };
  const missPts = (q, gs) => { const e = Math.min(...gs.map(g => Math.abs(g - q.a))) / (q.hi - q.lo); return Math.round(150 * Math.max(0, 1 - e / 0.1)); };
  const pct = (q, v) => Math.max(0, Math.min(100, (v - q.lo) / (q.hi - q.lo) * 100));
  const windowText = q => q.tol === 0 ? 'exact answer only' : `within ${q.yr ? q.tol + ' years' : show(q, q.tol)}`;

  function paint(cur, pop) {
    pipsEl.innerHTML = Array.from({ length: ROUNDS }, (_, i) => { const r = st.r[i]; const c = r ? (r.hit ? (r.g.length <= 2 ? 'ok' : 'mid') : 'no') : i === cur ? 'cur' : ''; return `<span class="pip ${c}${i === pop ? ' pop' : ''}">${r ? (r.hit ? 'L' + r.g.length : '✕') : 'B' + (i + 1)}</span>`; }).join('');
    $('#score').innerHTML = `${fmt(total())}<small>points</small>`;
  }
  function zone(q, gs) {
    let lo = q.lo, hi = q.hi;
    gs.forEach(g => { if (Math.abs(g - q.a) <= q.tol) return; if (g < q.a) lo = Math.max(lo, g); else hi = Math.min(hi, g); });
    return [lo, hi];
  }
  function lapsHTML(q, gs) {
    if (!gs.length) return `<li class="empty-laps">No laps yet. Your first guess goes on the board.</li>`;
    return gs.map((g, i) => { const h = heatOf(q, g), hit = h === 5; return `<li class="lap${hit ? ' hit' : ''}" style="animation-delay:${i === gs.length - 1 ? 0 : 0}ms"><span class="l">L${i + 1}</span><span>${esc(show(q, g))}</span>
      ${hit ? '<span class="dir">✓</span>' : `<span class="dir"><svg><use href="#i-${g < q.a ? 'up' : 'dn'}"/></svg>${g < q.a ? 'HIGHER' : 'LOWER'}</span>`}<span class="heat h${h}">${HEAT[h]}</span></li>`; }).join('');
  }
  function trackHTML(q, gs, reveal) {
    const [zl, zh] = zone(q, gs);
    return `<div class="track" aria-hidden="true"><div class="bar"><div class="zone" id="zone" style="left:${pct(q, zl)}%;width:${pct(q, zh) - pct(q, zl)}%"></div>
      ${gs.map((g, i) => `<span class="tick${i % 2 ? ' alt' : ''}" style="left:${pct(q, g)}%;background:var(--${['cold', 'cool', 'warm', 'hot', 'boil', 'green'][heatOf(q, g)]})"><span>${esc(q.yr ? String(g) : fmt(g, q.dec ? 1 : 0))}</span></span>`).join('')}
      ${reveal ? `<svg class="flagpin" style="left:${pct(q, q.a)}%" viewBox="0 0 22 30"><path d="M2 30V2" stroke="#fff" stroke-width="2.5"/><path d="M3 3h16l-4 5 4 5H3z" fill="#3ee08b" stroke="#0d0a1c" stroke-width="1.5"/></svg>` : ''}</div>
      <div class="ends"><span>${esc(q.yr ? String(q.lo) : fmt(q.lo))}</span><span>${esc(q.yr ? String(q.hi) : fmt(q.hi))}${q.u && !q.yr ? ' ' + esc(q.u) : ''}</span></div></div>`;
  }

  function ask(user) {
    const k = st.r.length, q = B[k];
    if (!st.cur) { st.cur = []; save(); }
    paint(k);
    card.innerHTML = `
      <div class="chips"><span class="chip">Board ${k + 1} of ${ROUNDS}</span><span class="chip k">${esc(q.c)}</span><span class="chip w">Window: ${esc(windowText(q))}</span></div>
      <div class="wall"><svg class="lane" viewBox="0 0 720 100" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
        <rect width="720" height="100" fill="#1a1533"/><rect width="720" height="8" fill="#241d47"/>
        ${[0, 1, 2, 3, 4].map(i => `<g transform="translate(${130 + i * 120} 14)"><rect width="106" height="58" rx="4" fill="#120e26" stroke="#2e2654" stroke-width="2"/>
          ${Array.from({ length: 6 }, (_, j) => `<path d="M6 ${9 + j * 8}H100" stroke="#211b40" stroke-width="3"/>`).join('')}
          <rect class="lt" x="8" y="-7" width="90" height="4" rx="2" fill="${['#ff8a1f', '#ffd23f', '#ff8a1f', '#4aa8ff', '#ff8a1f'][i]}"/>
          <rect x="37" y="18" width="32" height="17" rx="3" fill="#0b0a12"/><text x="53" y="31" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="12" fill="#9890c2">0${i + 1}</text></g>`).join('')}
        <rect y="74" width="720" height="26" fill="#26262e"/><path d="M0 77H720" stroke="#ffd23f" stroke-width="3" stroke-dasharray="18 12"/>
        <g transform="translate(682 30)"><ellipse cx="0" cy="44" rx="18" ry="5" fill="#0d0a1c"/>${[0, 14, 28].map(y => `<rect x="-18" y="${y}" width="36" height="15" rx="7" fill="#26222f" stroke="#0d0a1c" stroke-width="2"/><path d="M-18 ${y + 7}h36" stroke="#ff8a1f" stroke-width="2"/>`).join('')}</g>
        <g class="crew"><circle cx="34" cy="16" r="10" fill="#ff8a1f" stroke="#0d0a1c" stroke-width="2.5"/><path d="M27 14h14v5H27z" fill="#0d0a1c"/>
          <path d="M34 26v30M34 56l-9 16M34 56l9 16" stroke="#e9e6f7" stroke-width="5" stroke-linecap="round"/><rect x="26" y="28" width="16" height="20" rx="5" fill="#ff8a1f" stroke="#0d0a1c" stroke-width="2"/>
          <path class="arm" d="M37 34l13 17 6 7M37 34l16 22" stroke="#e9e6f7" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>
      </svg><div class="pole"></div><span class="hang a"></span><span class="hang b"></span>
        <div class="board" id="board"><span class="rivets"></span><p class="subj">${esc(q.s)}</p><p class="sub">${esc(q.sub)}</p><p class="q">${esc(q.q)}</p><ol class="laps" id="laps">${lapsHTML(q, st.cur)}</ol></div></div>
      <div id="trk">${trackHTML(q, st.cur)}</div>
      <form class="radio" id="radio" autocomplete="off"><label class="field"><input id="g" inputmode="${q.dec ? 'decimal' : 'numeric'}" placeholder="${q.yr ? 'Year' : 'Your guess'}" aria-label="Your guess"><span class="u">${esc(q.yr ? '' : q.u)}</span></label>
        <button class="btn acc" id="send"><svg class="ic"><use href="#i-radio"/></svg>Radio in</button></form>
      <div class="tyres" id="tyres" aria-label="Laps left">${Array.from({ length: LAPS }, (_, i) => `<i class="${i < st.cur.length ? 'used' : ''}"></i>`).join('')}</div>
      <p class="hint" id="hint">${st.cur.length ? `${LAPS - st.cur.length} laps left.` : 'Take a first guess anywhere on the track.'}</p>`;
    const inp = $('#g');
    $('#radio').addEventListener('submit', e => { e.preventDefault(); guess(k, inp.value); });
    if (user || !matchMedia('(pointer: coarse)').matches) inp.focus({ preventScroll: true });
  }
  function parse(q, s) {
    s = String(s).trim().replace(/\s/g, '');
    if (q.dec && /^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/[,']/g, '');
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    return +s;
  }
  function guess(k, raw) {
    const q = B[k], g = parse(q, raw);
    if (g == null) { K.toast(q.yr ? 'Type a year, like 1987.' : 'Type a number.'); K.shake($('#radio')); return; }
    if (st.cur.includes(g)) { K.toast('You already tried that one.'); return; }
    st.cur.push(g); save();
    const h = heatOf(q, g), hit = h === 5, out = hit || st.cur.length >= LAPS;
    $('#laps').innerHTML = lapsHTML(q, st.cur);
    const b = $('#board'); b.classList.remove('swing'); void b.offsetWidth; if (!calm) b.classList.add('swing');
    b.style.setProperty('--glow', ['rgba(74,168,255,.55)', 'rgba(127,214,255,.5)', 'rgba(255,210,63,.55)', 'rgba(255,138,31,.65)', 'rgba(255,59,59,.75)', 'rgba(62,224,139,.75)'][h]);
    if (h >= 4) sparks(b, h === 5 ? 26 : 12);
    $('#trk').innerHTML = trackHTML(q, st.cur, out);
    $('#tyres').innerHTML = Array.from({ length: LAPS }, (_, i) => `<i class="${i < st.cur.length ? 'used' : ''}"></i>`).join('');
    $('#g').value = '';
    if (!out) { $('#hint').textContent = `${LAPS - st.cur.length} lap${LAPS - st.cur.length === 1 ? '' : 's'} left. ${g < q.a ? 'Go higher.' : 'Go lower.'}`; if (h >= 3) K.fly(HEAT[h] + '!', h === 4 ? '#ff3b3b' : '#ff8a1f'); return; }
    finish(k, hit);
  }
  function sparks(el, n) {
    if (calm || !el.animate) return;
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('i'); sp.className = 'spark'; sp.style.left = (10 + Math.random() * 80) + '%'; sp.style.top = '0'; if (i % 3 === 0) sp.style.background = '#ff8a1f'; el.appendChild(sp);
      sp.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 120}px,${-30 - Math.random() * 60}px)`, opacity: 0 }], { duration: 600 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).addEventListener('finish', () => sp.remove());
    }
  }
  function finish(k, hit) {
    const q = B[k], gs = st.cur.slice(), pts = hit ? PTS[gs.length - 1] : missPts(q, gs), last = st.r.length + 1 >= ROUNDS;
    st.r.push({ g: gs, hit, pts }); st.cur = null; save();
    paint(-1, k);
    if (hit) { K.fly('+' + fmt(pts)); if (gs.length === 1) K.confetti(); } else { K.flash(); K.shake($('main')); }
    $('#radio').remove(); $('#tyres').remove();
    const head = hit ? (gs.length === 1 ? 'First lap! Unreal.' : gs.length <= 3 ? 'Right in the window!' : 'Got there!') : 'Out of laps';
    $('#hint').outerHTML = `
      <div class="answer"><span>The answer:</span><b>${esc(show(q, q.a))}</b><span class="stamp${hit ? '' : ' no'}">${hit ? 'BOXED' : 'MISSED'}</span></div>
      <p class="msg"><span class="v ${hit ? 'ok' : 'no'}">${head}</span><span class="s"><b>+${fmt(pts)} pts</b>${hit ? ` on lap ${gs.length}` : pts ? ' for getting close' : ''}</span></p>
      <p class="src">Source: ${esc(q.src)}</p>
      <div class="row"><button class="btn ${last ? 'yel' : 'acc'} grow" id="next">${last ? 'See your result' : 'Next board'}</button></div>`;
    const nx = $('#next'); nx.addEventListener('click', () => last ? done(true) : ask(true)); nx.focus({ preventScroll: true });
    if (last) K.record(total(), st.r.every(x => x.hit && x.g.length === 1));
  }

  const emo = () => st.r.map(r => r.hit ? '⬛'.repeat(r.g.length - 1) + '🟩' : '🟥'.repeat(LAPS)).join('\n');
  const shareText = () => `🏁 Pit Board #${K.n} · ${fmt(total())} pts\n${emo()}\n${K.site()}`;
  function done(fresh) {
    paint(-1);
    const sc = total(), hits = st.r.filter(x => x.hit).length, perfect = st.r.every(x => x.hit && x.g.length === 1);
    if (fresh && hits === ROUNDS) K.confetti();
    const head = perfect ? 'Mind reader!' : hits === 3 ? 'Perfect strategy' : hits === 2 ? 'Good stint' : hits === 1 ? 'Tricky numbers' : 'Rough day in the pits';
    card.innerHTML = `<div class="fin">
      <div class="chips"><span class="chip">Pit Board #${K.n}${K.PREVIEW ? ' · preview' : ''}</span><span class="chip">${hits} of ${ROUNDS} in the window</span></div>
      <h2>${head}</h2>
      <div class="big"><span class="pts" id="bigPts">${fmt(sc)}</span><span class="of">of ${fmt(MAX)} points</span></div>
      <p class="emo" aria-label="Your boards">${emo()}</p>
      ${hits === ROUNDS ? `<div class="badge"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="10" width="32" height="28" rx="4" fill="#0b0a12" stroke="#ffd23f" stroke-width="3"/><path d="M15 25l6 6 12-13" stroke="#3ee08b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><div><b>Clean Pit Stop badge</b><span>All three numbers found.</span></div></div>` : ''}
      ${K.finButtons('/radar', 'Radar Trap')}
      ${K.PREVIEW ? '<p class="next">Preview mode: nothing is saved and stats are not counted.</p>' : K.statsHTML('Lap-one hits')}
      ${K.countdown()}
      <ul class="review">${B.map((q, i) => { const r = st.r[i]; return `<li class="${r.hit ? (r.g.length <= 2 ? 'ok' : 'mid') : 'no'}"><span class="n">${i + 1}</span><div>${esc(q.s)}: <b>${esc(show(q, q.a))}</b><span class="a">${esc(q.q)} · ${r.hit ? 'lap ' + r.g.length : 'missed'}</span></div><span class="p">${fmt(r.pts)}</span></li>`; }).join('')}</ul>
      <p class="more">Think an answer is wrong? Email <a href="mailto:redlinetrivia@gmail.com?subject=Pit%20Board%20%23${K.n}">redlinetrivia@gmail.com</a>.</p></div>`;
    if (fresh) { K.countUp($('#bigPts'), sc); window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }
    K.bindFin(shareText, restart);
  }
  function restart(num) { K.n = num; B = K.dayOf(num); st = { r: [], cur: null }; save(); $('#no').textContent = '#' + num; ask(true); }

  K.start(day => {
    B = day; st = K.S.get('p' + K.n, null) || { r: [], cur: null };
    if (st.r.length >= ROUNDS) return done(false);
    ask();
  });
})();
