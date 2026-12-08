/* Radar Trap: five places a day. Tap the map to set a radar circle (Wide 800 km / Medium 300 km / Tight 100 km).
   Caught = the place is within the circle (plus the place's own size for countries, lakes, islands). Near miss = within twice the radius.
   Data: data/radar.json, map: data/worldmap.json (Natural Earth 1:10m, equirectangular, lat 84 to -58; dev/build/mkmap3.mjs). Storage prefix rlradar1:. */
(function () {
  'use strict';
  const CFG = window.RT_CONFIG || {};
  const ROUNDS = 5, NEAR = 100, ZMAX = 40; // ZMAX: deepest zoom, as a multiple of the whole-world view
  const SIZES = [{ id: 'w', name: 'Wide', r: 800, pts: 300 }, { id: 'm', name: 'Medium', r: 300, pts: 600 }, { id: 't', name: 'Tight', r: 100, pts: 1000 }];
  const MAX = ROUNDS * 1000;
  const K = RLKit({ key: 'rlradar1:', data: 'data/radar.json', site: CFG.SITE_URL, max: MAX, unit: 'targets', perfect: 'Tight sweeps', replay: CFG.REPLAY });
  const { $, esc, fmt, calm } = K;
  const card = $('#card'), pipsEl = $('#pips');
  let T, st, M, k2, SH = {}; // shapes of countries and US states (data/radarshapes.json), state {r:[{lat,lon,size,d,res,pts}], cur:{lat,lon}|null, size}, map, px per degree
  const save = () => K.S.set('p' + K.n, st);
  const total = () => st.r.reduce((t, x) => t + x.pts, 0);
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  function dist(a, b, c, d) { const R = 6371, p1 = rad(a), p2 = rad(c), dp = rad(c - a), dl = rad(d - b); const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }
  function dest(lat, lon, km, brg) { const dr = km / 6371, p1 = rad(lat), l1 = rad(lon), b = rad(brg); const p2 = Math.asin(Math.sin(p1) * Math.cos(dr) + Math.cos(p1) * Math.sin(dr) * Math.cos(b)); const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(dr) * Math.cos(p1), Math.cos(dr) - Math.sin(p1) * Math.sin(p2)); return [deg(p2), ((deg(l2) + 540) % 360) - 180]; }
  const xy = (lat, lon) => [(lon + 180) * k2, (M.N - lat) * k2];
  const ll = (x, y) => [M.N - y / k2, x / k2 - 180];
  function circlePath(lat, lon, km) {
    let d = '', px = null;
    for (let b = 0; b <= 360; b += 4) { const [a, o] = dest(lat, lon, km, b); let [x, y] = xy(a, o); if (px != null && Math.abs(x - px) > M.W / 2) x += x < px ? M.W : -M.W; d += (b ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); px = x; }
    return d + 'Z';
  }
  // Countries and US states score on their real outline: 0 km when the trap's centre is inside, else the distance to the border.
  function inShape(lat, lon, rings) { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c; } return c; }
  function shapeDist(lat, lon, rings) {
    if (inShape(lat, lon, rings)) return 0;
    const cx = Math.cos(rad(lat)) * 111.32, cy = 110.57, w = d => ((d + 540) % 360) - 180; let best = Infinity;
    for (const r of rings) for (let i = 1; i < r.length; i++) {
      const ax = w(r[i - 1][0] - lon) * cx, ay = (r[i - 1][1] - lat) * cy, bx = w(r[i][0] - lon) * cx, by = (r[i][1] - lat) * cy;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
    return best;
  }
  function shapePath(rings) { let d = ''; for (const r of rings) { let px = null; r.forEach(([lo, la], i) => { const [x, y] = xy(la, lo); d += (i === 0 || (px != null && Math.abs(x - px) > M.W / 2) ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1); px = x; }); d += 'Z'; } return d; }
  const resOf = (d, size, pad) => (d <= size.r + pad ? 'ok' : d <= 2 * size.r + pad ? 'mid' : 'no');
  const findHTML = t => t.k === 'country' ? `Find <b>${esc(t.p)}</b>` : t.k === 'capital' ? `Find <b>${esc(t.p)}</b>` : `Where is <b>${esc(t.p)}</b>?`;

  function paint(cur, pop) {
    pipsEl.innerHTML = Array.from({ length: ROUNDS }, (_, i) => { const r = st.r[i]; const c = r ? r.res : i === cur ? 'cur' : ''; return `<span class="pip ${c}${i === pop ? ' pop' : ''}">${r ? (r.pts ? fmt(r.pts) : '✕') : i + 1}</span>`; }).join('');
    $('#score').innerHTML = `${fmt(total())}<small>points</small>`;
  }

  // ---------- map view (viewBox follows the box's shape; pan and zoom) ----------
  let view, svg, vb0;
  function grat() { let d = ''; for (let lon = -150; lon <= 150; lon += 30) { const x = (lon + 180) * k2; d += `M${x} 0V${M.H}`; } for (let lat = -30; lat <= 60; lat += 30) { const y = (M.N - lat) * k2; d += `M0 ${y}H${M.W}`; } return d; }
  function fitView() {
    const r = svg.getBoundingClientRect(), asp = r.height / r.width;
    let w = M.W, h = w * asp; if (h > M.H) { h = M.H; w = h / asp; }
    vb0 = { w, h };
    return { x: Math.max(0, Math.min(M.W - w, 470 - w / 2)), y: Math.max(0, (M.H - h) / 2), w, h };
  }
  function clampView(v) { v.w = Math.min(vb0.w, Math.max(vb0.w / ZMAX, v.w)); v.h = v.w * (vb0.h / vb0.w); v.x = Math.max(0, Math.min(M.W - v.w, v.x)); v.y = Math.max(0, Math.min(M.H - v.h, v.y)); return v; }
  const apply = () => { svg.setAttribute('viewBox', `${view.x.toFixed(2)} ${view.y.toFixed(2)} ${view.w.toFixed(2)} ${view.h.toFixed(2)}`); svg.querySelectorAll('[data-k]').forEach(c => c.setAttribute('r', (view.w / c.dataset.k).toFixed(3))); placeLabel(); };
  function zoomAt(f, cx, cy) { const nw = view.w / f; const v = clampView({ x: cx - (cx - view.x) * (nw / view.w), y: cy - (cy - view.y) * (nw / view.w), w: nw, h: 0 }); view = v; apply(); }
  function tween(to, ms = 700) {
    if (calm) { view = clampView(to); apply(); return; }
    const from = Object.assign({}, view), t0 = performance.now(); to = clampView(Object.assign({}, to));
    const step = now => { const q = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - q, 3); view = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e }; apply(); if (q < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const toMap = (cx, cy) => { const r = svg.getBoundingClientRect(); return [view.x + (cx - r.left) / r.width * view.w, view.y + (cy - r.top) / r.height * view.h]; };
  let labelAt = null;
  function placeLabel() { const l = $('#lbl'); if (!l || !labelAt) return; const r = svg.getBoundingClientRect(), box = $('.scope').getBoundingClientRect(); const [x, y] = labelAt; l.style.left = ((x - view.x) / view.w * r.width + r.left - box.left) + 'px'; l.style.top = ((y - view.y) / view.h * r.height + r.top - box.top) + 'px'; }

  function bindMap(onTap) {
    const pts = new Map(); let moved = false, pinch0 = null;
    svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); if (pts.size === 1) moved = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), w: view.w }; moved = true; } });
    svg.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const r = svg.getBoundingClientRect();
      if (pts.size === 1) {
        if (!moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 7) moved = true;
        if (moved) { view.x -= (e.clientX - p.x) / r.width * view.w; view.y -= (e.clientY - p.y) / r.height * view.h; view = clampView(view); apply(); }
      }
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const [cx, cy] = toMap((a.x + b.x) / 2, (a.y + b.y) / 2); const target = pinch0.w * pinch0.d / Math.max(20, d); zoomAt(view.w / target, cx, cy); }
    });
    const end = e => { const had = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; if (had && !moved && pts.size === 0 && e.type === 'pointerup') { const [x, y] = toMap(e.clientX, e.clientY); onTap(x, y); } };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('wheel', e => { e.preventDefault(); const [cx, cy] = toMap(e.clientX, e.clientY); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, cx, cy); }, { passive: false });
    $('#zin').addEventListener('click', () => zoomAt(1.6, view.x + view.w / 2, view.y + view.h / 2));
    $('#zout').addEventListener('click', () => zoomAt(1 / 1.6, view.x + view.w / 2, view.y + view.h / 2));
    $('#zall').addEventListener('click', () => tween(fitView()));
  }

  // ---------- a target ----------
  const sizeOf = () => SIZES.find(s => s.id === st.size) || SIZES[1];
  function drawTrap() {
    const g = $('#trapG'); if (!g) return;
    if (!st.cur) { g.innerHTML = ''; return; }
    const [x, y] = xy(st.cur.lat, st.cur.lon);
    g.innerHTML = `<path class="trap" d="${circlePath(st.cur.lat, st.cur.lon, sizeOf().r)}"/><circle class="ctr" cx="${x}" cy="${y}" data-k="260" r="${(view.w / 260).toFixed(3)}"/>`;
    $('#lock').disabled = false;
  }
  function ask() {
    const k = st.r.length, t = T[k];
    paint(k);
    card.innerHTML = `
      <div class="chips"><span class="chip">Place ${k + 1} of ${ROUNDS}</span><span class="chip k">${esc(t.c)}</span></div>
      <p class="find">${findHTML(t)}</p>
      <div class="scope-wrap"><div class="scope"><svg id="map" viewBox="0 0 ${M.W} ${M.H}" role="img" aria-label="World map: tap to set your radar trap">
        <rect x="-10" y="-10" width="${M.W + 20}" height="${M.H + 20}" fill="#071820"/><path class="grat" d="${grat()}"/><g class="land">${[].concat(M.land).map(d => `<path d="${d}"/>`).join('')}</g><path class="borders" d="${M.borders}"/><g id="trapG"></g><g id="tgtG"></g></svg>
        <div class="rings"></div><div class="sweep" id="sweep"></div>
        <div class="zoom"><button id="zin" aria-label="Zoom in">+</button><button id="zout" aria-label="Zoom out">−</button><button id="zall" aria-label="Whole world" style="font-size:15px">⟲</button></div>
        <span class="tag">${st.cur ? 'TRAP SET' : 'TAP TO SET THE TRAP'}</span><span class="hud" id="hud">SCANNING<i></i></span><span class="brk a"></span><span class="brk b"></span><span class="brk c"></span><span class="brk d"></span></div></div>
      <div class="sizes" role="radiogroup" aria-label="Trap size">${SIZES.map(s => `<button class="size${s.id === st.size ? ' on' : ''}" data-z="${s.id}" role="radio" aria-checked="${s.id === st.size}">
        <svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="${s.id === 'w' ? 15 : s.id === 'm' ? 10.5 : 6}" fill="rgba(45,226,194,.18)" stroke="#2de2c2" stroke-width="2" stroke-dasharray="4 3"/><circle cx="17" cy="17" r="2" fill="#fff"/></svg>
        <b>${s.name}</b><small>${fmt(s.r)} km · ${fmt(s.pts)} pts</small></button>`).join('')}</div>
      <div class="row"><button class="btn acc grow" id="lock" disabled><svg class="ic"><use href="#i-lock"/></svg>Lock in</button></div>
      <p class="hint" id="hint">Drag to move, pinch or + to zoom. Tap to drop your trap.</p>`;
    svg = $('#map'); view = fitView(); apply();
    svg.addEventListener('pointermove', e => { const [x, y] = toMap(e.clientX, e.clientY), [la, lo] = ll(x, y); const h = $('#hud'); if (h) h.innerHTML = `${Math.abs(la).toFixed(1)}°${la >= 0 ? 'N' : 'S'} · ${Math.abs(lo).toFixed(1)}°${lo >= 0 ? 'E' : 'W'}<i></i>`; });
    bindMap((x, y) => { const [lat, lon] = ll(x, y); st.cur = { lat: +lat.toFixed(2), lon: +lon.toFixed(2) }; save(); drawTrap(); $('.tag').textContent = 'TRAP SET'; });
    card.querySelectorAll('.size').forEach(b => b.addEventListener('click', () => { st.size = b.dataset.z; save(); card.querySelectorAll('.size').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); }); drawTrap(); }));
    $('#lock').addEventListener('click', () => lock(k));
    drawTrap();
    if (!calm) { const s = $('#sweep'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); }
    addEventListener('resize', onResize);
  }
  function camera() { // speed-camera flash on a catch
    if (calm) return; const sc = $('.scope'); if (!sc) return;
    const f = document.createElement('div'); f.className = 'camflash'; f.innerHTML = '<svg viewBox="0 0 48 48"><rect x="6" y="14" width="36" height="24" rx="5" fill="#0d0a1c" stroke="#fff" stroke-width="3"/><circle cx="24" cy="26" r="7" fill="none" stroke="#2de2c2" stroke-width="3"/><rect x="16" y="9" width="12" height="6" rx="2" fill="#fff"/></svg><b>CAUGHT ON CAMERA</b>';
    sc.appendChild(f); setTimeout(() => f.remove(), 1500);
  }
  function onResize() { if (!svg || !document.body.contains(svg)) return; const v = view; fitView(); view = clampView(v); apply(); }

  function lock(k) {
    if (!st.cur) return;
    const t = T[k], size = sizeOf(), sh = SH[t.a] && t.k === 'country';
    const d = sh ? shapeDist(st.cur.lat, st.cur.lon, SH[t.a]) : dist(st.cur.lat, st.cur.lon, t.lat, t.lon), res = resOf(d, size, sh ? 0 : t.pad);
    const pts = res === 'ok' ? size.pts : res === 'mid' ? NEAR : 0, last = st.r.length + 1 >= ROUNDS;
    st.r.push({ lat: st.cur.lat, lon: st.cur.lon, size: size.id, d: Math.round(d), res, pts, sh: sh ? 1 : 0 }); st.cur = null; save();
    reveal(k, last, true);
    if (last) K.record(total(), st.r.every(x => x.res === 'ok' && x.size === 't'));
  }
  function reveal(k, last, fresh) {
    const t = T[k], r = st.r[k], size = SIZES.find(s => s.id === r.size);
    paint(-1, k);
    const [cx, cy] = xy(r.lat, r.lon), [tx, ty] = xy(t.lat, t.lon);
    $('#trapG').innerHTML = `<path class="trap ${r.res}" d="${circlePath(r.lat, r.lon, size.r)}"/><circle class="ctr" cx="${cx}" cy="${cy}" data-k="260" r="${(view.w / 260).toFixed(3)}"/>`;
    const shape = r.sh && SH[t.a];
    $('#tgtG').innerHTML = shape ? `<path class="shape ${r.res}" d="${shapePath(SH[t.a])}"/>${r.d ? `<line class="leg" x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty}"/>` : ''}<circle class="ping" cx="${tx}" cy="${ty}" data-k="166" r="${(view.w / 166).toFixed(3)}"/>`
      : `${t.pad ? `<path class="padc" d="${circlePath(t.lat, t.lon, t.pad)}"/>` : ''}<line class="leg" x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty}"/><circle class="ping" cx="${tx}" cy="${ty}" data-k="166" r="${(view.w / 166).toFixed(3)}"/><circle class="tgt" cx="${tx}" cy="${ty}" data-k="250" r="${(view.w / 250).toFixed(3)}"/>`;
    if (fresh && r.res === 'ok') camera();
    // zoom so both the trap and the place are in view
    const R = (size.r + (shape ? 0 : t.pad)) / 111 * k2;
    let x0 = Math.min(cx - R, tx - 4), x1 = Math.max(cx + R, tx + 4), y0 = Math.min(cy - R, ty - 4), y1 = Math.max(cy + R, ty + 4);
    if (shape) SH[t.a].forEach(rg => rg.forEach(([lo, la]) => { const [x, y] = xy(la, lo); if (Math.abs(x - tx) < M.W / 3) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
    const w = Math.max((x1 - x0) * 1.25, (y1 - y0) * 1.25 * vb0.w / vb0.h, vb0.w / 25);
    tween({ x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - w * vb0.h / vb0.w / 2, w, h: w * vb0.h / vb0.w });
    const scope = $('.scope'); scope.insertAdjacentHTML('beforeend', `<span class="label" id="lbl">${esc(t.a)}</span>`); labelAt = [tx, ty]; placeLabel();
    $('.tag').textContent = r.res === 'ok' ? 'CAUGHT' : r.res === 'mid' ? 'NEAR MISS' : 'ESCAPED';
    if (fresh) { if (r.res === 'ok') { K.fly('+' + fmt(r.pts)); if (r.size === 't') K.confetti(); } else if (r.res === 'mid') K.fly('+' + NEAR, '#ffd23f'); else { K.flash(); K.shake($('main')); } }
    const head = r.res === 'ok' ? (r.size === 't' ? 'Bullseye!' : 'Caught it!') : r.res === 'mid' ? 'Near miss' : 'It got away';
    $('.sizes').remove(); $('.row').remove();
    $('#hint').outerHTML = `
      <div class="result"><b>${esc(t.a)}</b><span class="stamp ${r.res}">${r.res === 'ok' ? 'CAUGHT' : r.res === 'mid' ? 'CLOSE' : 'ESCAPED'}</span></div>
      <p class="msg"><span class="v ${r.res}">${head}</span><span class="s">${shape ? (r.d === 0 ? 'Your trap landed <b>inside it</b>' : `Your trap was <b>${fmt(r.d)} km</b> from its border`) : `Your trap was <b>${fmt(r.d)} km</b> from it`} · ${size.name.toLowerCase()} trap · <b>+${fmt(r.pts)} pts</b></span></p>
      <div class="row"><button class="btn ${last ? 'yel' : 'acc'} grow" id="next">${last ? 'See your result' : 'Next place'}</button></div>`;
    const nx = $('#next'); nx.addEventListener('click', () => { labelAt = null; last ? done(true) : ask(); }); nx.focus({ preventScroll: true });
  }

  const emo = () => st.r.map(x => x.res === 'ok' ? (x.size === 't' ? '🎯' : '🟢') : x.res === 'mid' ? '🟡' : '🔴').join('');
  const shareText = () => `📡 Radar Trap #${K.n} · ${fmt(total())} pts\n${emo()}\n${K.site()}`;
  function done(fresh) {
    paint(-1); removeEventListener('resize', onResize);
    const sc = total(), caught = st.r.filter(x => x.res === 'ok').length, sweep = st.r.every(x => x.res === 'ok' && x.size === 't');
    if (fresh && caught === ROUNDS) K.confetti();
    const head = sweep ? 'Speed camera king!' : caught === 5 ? 'Clean sweep!' : caught >= 3 ? 'Good hunting' : caught >= 1 ? 'A few got away' : 'Radar on the blink';
    card.innerHTML = `<div class="fin">
      <div class="chips"><span class="chip">Radar Trap #${K.n}${K.PREVIEW ? ' · preview' : ''}</span><span class="chip">${caught} of ${ROUNDS} caught</span></div>
      <h2>${head}</h2>
      <div class="big"><span class="pts" id="bigPts">${fmt(sc)}</span><span class="of">of ${fmt(MAX)} points</span></div>
      <p class="emo" aria-label="Your targets">${emo()}</p>
      ${caught === ROUNDS ? `<div class="badge"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#071820" stroke="#ffd23f" stroke-width="3"/><circle cx="24" cy="24" r="10" fill="none" stroke="#2de2c2" stroke-width="3"/><circle cx="24" cy="24" r="3.5" fill="#ffd23f"/></svg><div><b>Full Radar badge</b><span>All five places caught.</span></div></div>` : ''}
      ${K.finButtons('/pole', 'Pole Position')}
      ${K.PREVIEW ? '<p class="next">Preview mode: nothing is saved and stats are not counted.</p>' : K.statsHTML('Tight sweeps')}
      ${K.countdown()}
      <ul class="review">${T.map((t, i) => { const r = st.r[i]; return `<li class="${r.res}"><span class="n">${i + 1}</span><div>${esc(t.a)}<span class="a">${r.sh ? (r.d ? fmt(r.d) + ' km from the border' : 'inside it') : fmt(r.d) + ' km away'} · ${SIZES.find(s => s.id === r.size).name.toLowerCase()} trap</span></div><span class="p">${fmt(r.pts)}</span></li>`; }).join('')}</ul>
      <p class="more">Think a place is in the wrong spot? Email <a href="mailto:redlinetrivia@gmail.com?subject=Radar%20Trap%20%23${K.n}">redlinetrivia@gmail.com</a>.</p></div>`;
    if (fresh) { K.countUp($('#bigPts'), sc); window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }
    K.bindFin(shareText, restart);
  }
  function restart(num) { K.n = num; T = K.dayOf(num); st = { r: [], cur: null, size: 'm' }; save(); $('#no').textContent = '#' + num; ask(); }

  const mapP = Promise.all([fetch('data/worldmap.json').then(r => r.json()), fetch('data/radarshapes.json').then(r => r.json()).catch(() => ({}))]).then(([m, sh]) => { SH = sh; return m; });
  K.start(day => {
    T = day; st = K.S.get('p' + K.n, null) || { r: [], cur: null, size: 'm' };
    mapP.then(m => {
      M = m; k2 = M.W / 360;
      if (st.r.length >= ROUNDS) return done(false);
      ask();
    }).catch(() => { card.innerHTML = '<div class="loading">We couldn\'t load the map. Check your connection and <a href="">try again</a>.</div>'; });
  });
})();
