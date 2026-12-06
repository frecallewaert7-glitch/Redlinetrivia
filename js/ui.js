/* REDLINE — interface v2: gauge, sound, race flow, results, modals. */
{
  'use strict';
  const RL = window.RL;
  const CONFIG = window.RL_CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const finePointer = (() => { try { return matchMedia('(pointer: fine)').matches; } catch (e) { return true; } })();
  const nf = n => Math.round(n).toLocaleString('en-US');
  const KEY = 'redline4:';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(KEY + k); } catch (e) { /* */ } }
  };
  // Daily #3 got a new set of questions on 1 Dec 2026: forget a saved run of the old one (once per device)
  if (!store.get('new3', false)) { store.del('d3'); store.set('new3', true); }
  if (CONFIG.ADS) document.body.classList.add('ads-on');

  /* ================= sound (synthesised, no files) ================= */
  const Snd = (() => {
    let ctx = null, on = store.get('sound', true), eng = null, vol = store.get('vol', 0.8), mg = null;
    const ac = () => {
      try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); mg = ctx.createGain(); mg.gain.value = vol; mg.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); }
      catch (e) { ctx = null; }
      return ctx;
    };
    function tone(f, t0, d, type, g, f2) {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
      a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(g || 0.08, t0 + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(a).connect(mg); o.start(t0); o.stop(t0 + d + 0.03);
    }
    return {
      get on() { return on && vol > 0; },
      get vol() { return vol; },
      setVol(v) { vol = Math.max(0, Math.min(1, v)); store.set('vol', vol); on = vol > 0; store.set('sound', on); if (mg) mg.gain.value = vol; if (!on) this.engineStop(true); else ac(); },
      toggle() { on = !on; store.set('sound', on); if (!on) this.engineStop(true); else ac(); return on; },
      unlock() { if (on) ac(); },
      engineStart() {
        if (!on || !ac()) return;
        try {
          this.engineStop(true);
          const t = ctx.currentTime, o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain();
          o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 40; o2.frequency.value = 60; o2.detune.value = 9;
          lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 5; g2.gain.value = 0.35;
          o1.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(mg);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.075, t + 0.08);
          o1.start(); o2.start(); eng = { o1, o2, lp, g };
        } catch (e) { eng = null; }
      },
      engineSet(fr) {
        if (!eng) return;
        const t = ctx.currentTime, f = 38 + Math.max(0, fr) * 210;
        eng.o1.frequency.setTargetAtTime(f, t, 0.035); eng.o2.frequency.setTargetAtTime(f * 1.5, t, 0.035);
        eng.lp.frequency.setTargetAtTime(300 + fr * 2800, t, 0.05);
      },
      engineStop(fast) {
        if (!eng) return; const e = eng; eng = null;
        try { const t = ctx.currentTime; e.g.gain.cancelScheduledValues(t); e.g.gain.setValueAtTime(Math.max(0.0002, e.g.gain.value), t);
          e.g.gain.exponentialRampToValueAtTime(0.0001, t + (fast ? 0.04 : 0.5)); e.o1.stop(t + 0.55); e.o2.stop(t + 0.55); } catch (er) { /* */ }
      },
      boom() {
        if (!on || !ac()) return;
        try {
          const t = ctx.currentTime, len = Math.floor(ctx.sampleRate * 1.5), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
          const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
          src.buffer = buf; lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(180, t + 1.3); g.gain.value = 0.55;
          src.connect(lp).connect(g).connect(mg); src.start(t);
          tone(95, t, 0.7, 'sine', 0.5, 28);
          [0.18, 0.36, 0.55, 0.7].forEach(dt => tone(200 + Math.random() * 260, t + dt, 0.05, 'square', 0.07, 70));
        } catch (e) { /* */ }
      },
      play(kind) {
        if (!on || !ac()) return;
        try {
          const t = ctx.currentTime;
          if (kind === 'ok') { tone(660, t, 0.12, 'triangle', 0.08); tone(990, t + 0.08, 0.16, 'triangle', 0.07); }
          else if (kind === 'err') tone(170, t, 0.16, 'square', 0.05, 110);
          else if (kind === 'bank') { tone(523, t, 0.1, 'triangle', 0.09); tone(784, t + 0.09, 0.22, 'triangle', 0.09); }
          else if (kind === 'pole') [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.075, 0.26, 'triangle', 0.08));
          else if (kind === 'nogain') { tone(440, t, 0.1, 'triangle', 0.06); tone(392, t + 0.09, 0.16, 'triangle', 0.06); }
          else if (kind === 'light') tone(880, t, 0.14, 'square', 0.04);
          else if (kind === 'go') { tone(1320, t, 0.35, 'square', 0.05); }
          else if (kind === 'whoosh') tone(300, t, 0.25, 'sawtooth', 0.03, 900);
        } catch (e) { /* */ }
      }
    };
  })();

  /* ================= the gauge ================= */
  const gauges = new Set();
  let gid = 0;
  function Gauge(host) {
    const id = 'g' + (++gid);
    host.insertAdjacentHTML('beforeend', `<div class="leds">${Array.from({ length: 15 }, (_, i) => `<i class="${i < 5 ? 'g' : i < 10 ? 'r' : 'b'}"></i>`).join('')}</div>` +
      `<svg class="g" viewBox="0 0 420 300" aria-hidden="true"></svg>` +
      `<div class="readout"><div class="ro-name"></div><div class="ro-val"></div><div class="ro-sub"></div></div><div class="stamp"></div>`);
    const ledBox = $('.leds', host), leds = [...ledBox.children], svg = $('svg', host);
    const roN = $('.ro-name', host), roV = $('.ro-val', host), roS = $('.ro-sub', host), stamp = $('.stamp', host);
    const CX = 210, CY = 200, A0 = -125, A1 = 125;
    const st = { r: null, th: A0, vel: 0, tgt: A0, idle: true, live: false, cb: null, revAt: 0, last: 0, sound: false, hide: false, lit: -1, marks: [] };
    const f1 = n => n.toFixed(1);
    const P = (a, rad) => [CX + rad * Math.sin(a * Math.PI / 180), CY - rad * Math.cos(a * Math.PI / 180)];
    const arc = (a0, a1, rad) => { const [x0, y0] = P(a0, rad), [x1, y1] = P(a1, rad); return `M${f1(x0)} ${f1(y0)}A${rad} ${rad} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f1(x1)} ${f1(y1)}`; };
    const ang = v => A0 + (A1 - A0) * (v - st.r.F) / (st.r.M - st.r.F);
    const valAt = th => st.r.F + (th - A0) / (A1 - A0) * (st.r.M - st.r.F);
    const UNIT = { pop: 'people', cpop: 'people', area: 'km²', km: 'km', len: 'km', m: 'metres', year: 'year', c: '°C', deg: 'degrees from equator', cap: 'people', dens: 'people per km²', kmh: 'km/h', msold: 'units sold', perf: 'performances', inh: 'inhabitants', usdbn: 'US dollars', usdm: 'US dollars', age: 'years old',
      yrs: 'years', usd: 'US dollars per person', mpax: 'passengers a year', bn: 'Spotify streams', mcop: 'copies sold', goals: 'goals', eurm: 'transfer fee', titles: 'titles', seats: 'seats', wcs: 'World Cups', golds: 'gold medals', dex: 'Pokédex number', laur: 'Nobel laureates', cm: 'centimetres', z: 'atomic number', gcm: 'grams per cm³', mfol: 'followers', msub: 'subscribers', bnv: 'views', musr: 'monthly users', locs: 'locations', mvis: 'visitors a year', mspk: 'speakers', wins: 'Grand Prix wins', weeks: 'weeks at No. 1', sbw: 'Super Bowl wins', wtitles: 'world titles', ev: 'electoral votes', mm: 'mm of rain a year', kids: 'children per woman', usdt: 'GDP in US dollars', cups: 'Stanley Cups', wins2: 'wins', pct: 'of land is forest', hdi: 'Human Development Index' };
    let needle = null, markG = null;
    const niceStep = (span, n) => { const raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
    function markSvg(m) {
      const a = Math.max(A0 - 3, Math.min(A1 + 4, ang(m.v)));
      const pts = [P(a, 161), P(a - 2.8, 178), P(a + 2.8, 178)].map(p => p.map(f1).join(',')).join(' ');
      const col = { safe: '#ffffff', over: '#ff3b3b', pole: '#b77bff', first: 'none' }[m.k];
      return `<polygon points="${pts}" fill="${col}" stroke="${m.k === 'first' ? '#ff3b3b' : '#0b0818'}" stroke-width="${m.k === 'first' ? 2 : 1.3}"/>`;
    }
    function draw() {
      const r = st.r, hide = st.hide, aR = ang(r.R);
      const step = niceStep(r.M - r.F, 6), minor = step / 5;
      let ticks = '', labels = '';
      const k0 = Math.ceil(r.F / minor - 1e-9);
      for (let k = k0; ; k++) {
        const v = +(k * minor).toPrecision(12); if (v > r.M + 1e-9) break;
        const a = ang(v), major = Math.abs(v / step - Math.round(v / step)) < 1e-6, red = v >= r.R;
        const [x0, y0] = P(a, major ? 144 : 153), [x1, y1] = P(a, 163);
        ticks += `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="${red ? '#ff7a7a' : major ? '#ffffff' : '#6c6596'}" stroke-width="${major ? 3.4 : 1.6}" stroke-linecap="round"/>`;
        if (major && !hide && Math.abs(v - r.R) > step * 0.6) { const [lx, ly] = P(a, 126); labels += `<text x="${f1(lx)}" y="${f1(ly)}" class="tl">${esc(RL.fmtTick(r.fmt, v))}</text>`; }
      }
      const [mx0, my0] = P(aR, 114), [mx1, my1] = P(aR, 173), [lx, ly] = P(aR, 192);
      svg.innerHTML = `<defs>
          <radialGradient id="${id}f" cx="50%" cy="58%" r="60%"><stop offset="0" stop-color="#241d45"/><stop offset=".75" stop-color="#140f2a"/><stop offset="1" stop-color="#0b0818"/></radialGradient>
          <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5fa6"/><stop offset=".45" stop-color="#2b2350"/><stop offset="1" stop-color="#0b0818"/></linearGradient>
          <linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0c4"/><stop offset=".35" stop-color="#ff3b3b"/><stop offset="1" stop-color="#9b0c12"/></linearGradient>
        </defs>
        <circle cx="${CX}" cy="${CY}" r="199" fill="url(#${id}r)"/>
        <circle cx="${CX}" cy="${CY}" r="187" fill="url(#${id}f)"/>
        <path d="${arc(A0, A1, 163)}" fill="none" stroke="#2d2654" stroke-width="2"/>
        <path d="${arc(aR, A1 + 4, 158)}" fill="none" stroke="#ff3b3b" stroke-opacity=".25" stroke-width="28"/>
        <path d="${arc(aR, A1 + 4, 158)}" fill="none" stroke="#ff3b3b" stroke-width="12"/>
        ${ticks}${labels}
        <text x="${CX}" y="146" class="unit">${hide ? 'limit hidden' : esc(UNIT[r.fmt] || UNIT[r.fmt.replace(/R$/, '')] || '')}</text>
        <line x1="${f1(mx0)}" y1="${f1(my0)}" x2="${f1(mx1)}" y2="${f1(my1)}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
        <g class="marks">${st.marks.map(markSvg).join('')}</g>
        <text x="${f1(lx)}" y="${f1(ly)}" class="lim">${hide ? '?' : esc(RL.fmtTick(r.fmt, r.R))}</text>
        <g class="needle" style="filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))"><path d="M${CX} 50 L${CX + 5} ${CY} L${CX + 2.6} ${CY + 26} L${CX - 2.6} ${CY + 26} L${CX - 5} ${CY}Z" fill="url(#${id}n)"/></g>
        <circle cx="${CX}" cy="${CY}" r="18" fill="#0b0818" stroke="#4d4282" stroke-width="3"/><circle cx="${CX}" cy="${CY}" r="6" fill="#ffd23f"/>
        <rect x="0" y="294" width="420" height="6" fill="#0b0818"/>`;
      needle = $('.needle', svg); markG = $('.marks', svg);
      apply();
    }
    function apply() { if (needle) needle.setAttribute('transform', `rotate(${st.th.toFixed(2)} ${CX} ${CY})`); }
    const api = {
      host,
      build(round, o = {}) { st.r = round; st.hide = !!o.hide; st.marks = []; st.idle = true; st.tgt = A0; st.cb = null; this.clearFx(); this.readout('', '', ''); draw(); },
      reveal() { if (st.hide) { st.hide = false; draw(); } },
      mark(v, k) { st.marks.push({ v, k }); if (markG) markG.insertAdjacentHTML('beforeend', markSvg({ v, k })); },
      readout(name, val, sub, cls) { roN.textContent = name; roV.textContent = val; roS.textContent = sub || ''; roS.className = 'ro-sub ' + (cls || ''); },
      sub(text, cls) { roS.textContent = text; roS.className = 'ro-sub ' + (cls || ''); },
      place(v) { st.idle = false; st.tgt = Math.min(ang(v), A1 + 5); st.th = st.tgt; st.vel = 0; apply(); },
      rev(v, name, silent) {
        return new Promise(res => {
          let to = 0;
          const done = () => { clearTimeout(to); st.cb = null; st.live = false; roV.textContent = RL.fmtVs(st.r.fmt, v, st.r.R); if (st.sound) { Snd.engineStop(); st.sound = false; } res(); };
          st.idle = false; st.live = true; roN.textContent = name; this.sub('');
          st.tgt = A0 + 1;
          setTimeout(() => {
            st.tgt = Math.min(ang(v), A1 + 5); st.revAt = performance.now();
            st.sound = !silent && Snd.on; if (st.sound) Snd.engineStart();
            st.cb = done; to = setTimeout(done, 2800);
          }, reduce ? 0 : 220);
        });
      },
      blowFx() {
        ledBox.classList.add('flash');
        if (!reduce) {
          host.classList.remove('shake'); void host.offsetWidth; host.classList.add('shake');
          for (let i = 0; i < 11; i++) {
            const p = document.createElement('div'); p.className = 'puff';
            p.style.left = (36 + Math.random() * 28) + '%'; p.style.top = (30 + Math.random() * 28) + '%';
            p.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px'); p.style.animationDelay = (i * 60) + 'ms';
            host.appendChild(p); setTimeout(() => p.remove(), 2400);
          }
        }
        stamp.textContent = 'BLOWN!'; stamp.className = 'stamp show';
      },
      poleFx(text) {
        stamp.textContent = text || 'PERFECT!'; stamp.className = 'stamp pole show';
        if (reduce) return;
        const cols = ['#ff3b3b', '#ffd23f', '#3ee08b', '#3ea6ff', '#b77bff', '#fff'];
        for (let i = 0; i < 34; i++) {
          const f = document.createElement('div'); f.className = i % 3 ? 'conf' : 'flag';
          if (i % 3) f.style.background = cols[i % cols.length];
          f.style.left = '50%'; f.style.top = '42%';
          const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 180;
          f.style.setProperty('--dx', Math.cos(a) * d + 'px'); f.style.setProperty('--dy', (Math.sin(a) * d * 0.7 + 80) + 'px'); f.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
          host.appendChild(f); setTimeout(() => f.remove(), 1700);
        }
      },
      popup(text) { if (reduce) return; const p = document.createElement('div'); p.className = 'popup'; p.textContent = text; host.appendChild(p); setTimeout(() => p.remove(), 1500); },
      clearFx() { ledBox.classList.remove('flash'); host.classList.remove('shake'); stamp.className = 'stamp'; },
      _step(t) {
        const dt = Math.min(0.034, (t - (st.last || t)) / 1000); st.last = t;
        if (!st.r || !host.offsetParent) return;
        let tgt = st.tgt; if (st.idle) tgt += Math.sin(t / 70) * 0.4 + Math.sin(t / 23) * 0.18;
        if (reduce) { st.th = tgt; st.vel = 0; }
        else { st.vel += (150 * (tgt - st.th) - 14 * st.vel) * dt; st.th += st.vel * dt; }
        if (st.th > A1 + 7) { st.th = A1 + 7; st.vel = -Math.abs(st.vel) * 0.35; }
        if (st.th < A0 - 3) { st.th = A0 - 3; st.vel = Math.abs(st.vel) * 0.3; }
        apply();
        const v = valAt(st.th), fr = (v - st.r.F) / (st.r.R - st.r.F);
        const n = fr <= 0.35 ? 0 : Math.min(15, Math.ceil((fr - 0.35) / 0.65 * 15));
        if (n !== st.lit) { leds.forEach((el, i) => el.classList.toggle('on', i < n)); st.lit = n; }
        if (st.sound) Snd.engineSet(Math.min(1.25, Math.max(0, (st.th - A0) / (A1 - A0))));
        if (st.live && !st.hide) roV.textContent = RL.fmt(st.r.fmt, st.r.fmt === 'year' ? Math.round(v) : Math.max(st.r.F, v));
        else if (st.live) roV.textContent = '···';
        if (st.cb && Math.abs(st.vel) < 3 && Math.abs(st.tgt - st.th) < 0.6 && t - st.revAt > 380) st.cb();
      }
    };
    gauges.add(api);
    return api;
  }
  function tickAll(t) { for (const g of gauges) g._step(t); requestAnimationFrame(tickAll); }
  requestAnimationFrame(tickAll);

  function miniGauge(fr, kind) {
    const P = (a, r) => [50 + r * Math.sin(a * Math.PI / 180), 52 - r * Math.cos(a * Math.PI / 180)].map(n => n.toFixed(1));
    const a0 = -115, a1 = 115, aR = a0 + (a1 - a0) * 0.76, an = a0 + (a1 - a0) * fr * 0.76;
    const arc = (x, y, r) => { const [p, q] = P(x, r), [s, t] = P(y, r); return `M${p} ${q}A${r} ${r} 0 ${y - x > 180 ? 1 : 0} 1 ${s} ${t}`; };
    const [nx, ny] = P(Math.min(an, a1 + 4), 34);
    const col = kind === 'over' ? '#ff3b3b' : kind === 'pole' ? '#b77bff' : '#ffffff';
    return `<svg viewBox="0 0 100 70" width="100%" aria-hidden="true"><circle cx="50" cy="52" r="47" fill="#140f2a" stroke="#4d4282" stroke-width="3"/>
      <path d="${arc(a0, a1, 40)}" fill="none" stroke="#3b3168" stroke-width="3"/><path d="${arc(aR, a1, 40)}" fill="none" stroke="#ff3b3b" stroke-width="6"/>
      <line x1="50" y1="52" x2="${nx}" y2="${ny}" stroke="${col}" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="52" r="5.5" fill="#ffd23f"/><rect x="0" y="66" width="100" height="4" fill="#1c1636"/></svg>`;
  }

  /* ================= helpers ================= */
  const today = () => RL.dayNumber();
  const dateStr = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  let resetAt = Date.now() + RL.msToReset();
  function msToMidnight() { let ms = resetAt - Date.now(); if (ms < -2000) { resetAt = Date.now() + RL.msToReset(); ms = resetAt - Date.now(); } return ms; }
  function hms(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return [s / 3600, (s % 3600) / 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':'); }
  setInterval(() => { document.querySelectorAll('[data-cd]').forEach(el => { el.textContent = hms(msToMidnight()); }); if (msToMidnight() < 1000 && msToMidnight() > 0) setTimeout(renderHome, 1500); }, 1000);
  const toastEl = $('#toast'); let toastT = 0;
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2200); }
  async function copy(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg || 'Copied'); }
    catch (e) {
      openModal(`<h2 id="mTitle">Copy this</h2><p>Your browser blocked the clipboard. Select the text below and copy it.</p><textarea class="field" style="width:100%;min-height:150px;font:500 15px var(--body)" readonly>${esc(text)}</textarea>`);
      const ta = $('#mBody textarea'); ta.focus(); ta.select();
    }
  }
  function siteUrl() { if (CONFIG.SITE_URL) return CONFIG.SITE_URL; try { return /^https?:/.test(location.protocol) ? location.href.split('#')[0] : ''; } catch (e) { return ''; } }
  const totalOf = laps => laps.reduce((a, l) => a + (l.score || 0), 0);
  const FIELD = { c: 'composer', a: 'artist', s: 'scientist', w: 'writer' };
  const noteOf = e => (e.f ? [[...e.f].map(k => FIELD[k]).join(' & '), e.note].filter(Boolean).join(' · ') : e.note ? e.note.split('|')[0] : '');

  /* ================= screens ================= */
  const screens = { home: $('#home'), race: $('#race'), results: $('#results') };
  function show(name) {
    for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
    try { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
  }

  /* ================= home ================= */
  const heroPod = $('#heroPod');
  heroPod.insertAdjacentHTML('afterbegin', `<p class="demo-q">Example lap: <b>Name a country with fewer than <em>50 million</em> people</b></p>`);
  const hero = Gauge(heroPod);
  const heroRound = { R: 50, F: 0, M: 66, S: 50, fmt: 'pop' };
  hero.build(heroRound);
  (async function heroLoop() {
    await RL.ensure('countries');
    const C = RL.ents('countries'), by = n => C.find(e => e.name === n);
    const seq = ['Canada', 'Spain', 'Kenya'].map(by);
    for (;;) {
      if (screens.home.hidden) { await sleep(600); continue; }
      for (const e of seq) {
        if (screens.home.hidden) break;
        const ep = e.pop[0];
        await hero.rev(ep, e.name, true);
        if (ep >= 50) { hero.sub('Over the limit!', 'tx'); hero.mark(ep, 'over'); hero.blowFx(); }
        else { const p = RL.basePts(heroRound, ep); hero.sub(`${RL.fmtGap('pop', 50 - ep)} short · ${nf(p)} pts`, p >= 850 ? 't2' : p >= 600 ? 't3' : 't4'); hero.mark(ep, 'safe'); }
        await sleep(2000);
      }
      hero.build(heroRound); await sleep(900);
    }
  })();
  $('#steps').innerHTML = [
    [0.55, 'safe', 'Read the limit', 'Each lap draws a line: fewer than, lower than, born before.'],
    [0.97, 'pole', 'Get close', 'Name something just under it. The smaller the gap, the more points.'],
    [1.12, 'over', "Don't cross it", 'Three tries per lap. Go over the line and that lap scores zero.']
  ].map(([f, k, h, p]) => `<div class="step">${miniGauge(f, k)}<div><h3>${h}</h3><p>${p}</p></div></div>`).join('');

  function renderHome() {
    const n = today(), d = store.get('d' + n, null);
    let meta = `<span>#<b>${n}</b> · ${esc(dateStr(new Date()))}</span>`;
    const btn = $('#dailyBtn');
    if (d && d.done) { meta += `<span>Your score: <b>${nf(totalOf(d.laps))}</b> ${d.laps.map(l => RL.lapTier(l).emoji).join('')}</span><span>Next race in <b data-cd>${hms(msToMidnight())}</b></span>`; btn.textContent = 'See your results'; $('#dailyBadge').textContent = 'FINISHED'; }
    else if (d) { meta += `<span>In progress: lap <b>${d.cur + 1}</b> of 5</span>`; btn.textContent = `Continue lap ${d.cur + 1}`; $('#dailyBadge').textContent = 'IN PROGRESS'; }
    else { meta += `<span>New track in <b data-cd>${hms(msToMidnight())}</b></span>`; btn.textContent = 'Start the race'; $('#dailyBadge').textContent = "TODAY'S RACE"; }
    $('#dailyMeta').innerHTML = meta;
    const eb = store.get('eBest', null);
    if ($('#endMeta')) $('#endMeta').innerHTML = eb ? `<span>Best: <b>${nf(eb.score)}</b> pts</span><span><b>${eb.laps}</b> laps</span>` : '<span>No runs yet</span>';
    if ($('#endBtn')) $('#endBtn').textContent = false ? `Continue · lap ${run.cur + 1}` : 'Start a run';
    const s = stats();
    $('#homeStats').innerHTML = s.played ? `<span>Streak<b>${s.streakNow}</b></span><span>Races<b>${s.played}</b></span><span>Best<b>${nf(s.best)}</b></span><span>Perfect laps<b>${s.p1}</b></span>` : '';
  }

  /* ================= stats ================= */
  function stats() {
    const s = store.get('stats', { played: 0, sum: 0, best: 0, streak: 0, max: 0, last: 0, p1: 0, blown: 0, hist: [0, 0, 0, 0, 0, 0, 0, 0] });
    s.streakNow = s.last >= today() - 1 ? s.streak : 0;
    return s;
  }
  function recordDaily(n, laps) {
    const s = stats(), tot = totalOf(laps);
    s.played++; s.sum += tot; s.best = Math.max(s.best, tot);
    s.streak = s.last === n - 1 ? s.streak + 1 : s.last === n ? s.streak : 1; s.last = n; s.max = Math.max(s.max, s.streak);
    s.p1 += laps.filter(l => RL.lapTier(l).k === 't1').length;
    s.blown += laps.filter(l => l.status === 'blown').length;
    s.hist[Math.min(7, Math.floor(tot / 1000))]++;
    delete s.streakNow; store.set('stats', s);
  }

  /* ================= splash (start lights, lap intro) ================= */
  const splash = $('#splash'), splashIn = $('#splashIn');
  let splashSkip = null;
  splash.addEventListener('click', () => splashSkip && splashSkip());
  async function runSplash(kind, round, lapNo) {
    if (reduce) return;
    let skipped = false; const skipP = new Promise(r => { splashSkip = () => { skipped = true; r(); }; });
    const wait = ms => Promise.race([sleep(ms), skipP]);
    splash.hidden = false;
    const cat = ''; // no theme name before the question: the question itself is the surprise
    if (kind === 'lights') {
      splashIn.innerHTML = `<div class="lights">${'<i></i>'.repeat(5)}</div><div class="lapbig anim" style="font-size:clamp(34px,7vw,60px)">Lap ${lapNo}</div>${cat}`;
      const ls = splashIn.querySelectorAll('.lights i');
      for (let i = 0; i < 5 && !skipped; i++) { await wait(380); ls[i].classList.add('on'); Snd.play('light'); }
      if (!skipped) { await wait(520); ls.forEach(l => l.classList.remove('on')); splashIn.insertAdjacentHTML('beforeend', '<div class="go anim">GO!</div>'); Snd.play('go'); await wait(650); }
    } else {
      splashIn.innerHTML = `<div class="lapbig anim">Lap ${lapNo}</div>${cat}${round.tag ? `<div class="tagx">${esc(round.tag)}</div>` : ''}`;
      Snd.play('whoosh'); await wait(1150);
    }
    splash.hidden = true; splashSkip = null;
  }

  /* ================= race state ================= */
  const race = Gauge($('#racePod'));
  let A = null;
  const blankLap = () => ({ answers: [], status: 'live', score: 0 });
  async function roundAt(i) {
    if (A.mode === 'daily') return A.rounds[i];
    const run = A; // serialise generation so a prefetch and a real request never double-add a lap
    run.gen = (run.gen || Promise.resolve()).catch(() => {}).then(async () => {
      while (run.rounds.length <= i) { const p = run.rounds[run.rounds.length - 1]; run.rounds.push(await RL.enduranceLap(run.seed, run.rounds.length, p ? p.tid : null)); }
    });
    await run.gen;
    return run.rounds[i];
  }
  const R = () => A.rounds[A.cur];
  function save() {
    if (!A) return;
    if (A.mode === 'daily') store.set('d' + A.n, { laps: A.laps, cur: A.cur, done: A.done, rival: A.rival || null });
    else store.set('erun', { seed: A.seed, laps: A.laps, cur: A.cur, engines: A.engines, done: A.done, rival: A.rival || null });
  }
  function loadingScreen(text) {
    screens.results.innerHTML = `<div class="loading"><div class="spin"></div><span>${esc(text)}</span></div>`;
    show('results');
  }
  async function startDaily(n, rival) {
    loadingScreen('Warming up the engine…');
    let rounds;
    try { rounds = await RL.dailyPlan(n); } catch (e) { loadFail(); return; }
    const saved = store.get('d' + n, null);
    A = { mode: 'daily', n, rounds, laps: saved ? saved.laps : [], cur: saved ? saved.cur : 0, done: saved ? !!saved.done : false,
      rival: rival || (saved && saved.rival) || null, archive: n !== today() };
    if (rival) save();
    if (A.done) return showResults();
    const fresh = !A.laps[A.cur];
    if (fresh) A.laps[A.cur] = blankLap();
    show('race'); await renderLap(fresh ? (A.cur === 0 ? 'lights' : 'intro') : null);
  }
  // Endurance was removed (Dec 2026): it could show questions that later come up in a Daily race
  async function startEndurance() { return goHome(); }
  async function oldEndurance(seed, rival) {
    loadingScreen('Warming up the engine…');
    const run = store.get('erun', null);
    if (!seed && run && !run.done) A = { mode: 'endurance', seed: run.seed, rounds: [], laps: run.laps, cur: run.cur, engines: run.engines, done: false, rival: run.rival };
    else { A = { mode: 'endurance', seed: seed || Math.random().toString(36).slice(2, 8), rounds: [], laps: [blankLap()], cur: 0, engines: 3, done: false, rival: rival || null }; save(); }
    try { await roundAt(A.cur); } catch (e) { loadFail(); return; }
    if (!A.laps[A.cur]) A.laps[A.cur] = blankLap();
    show('race'); await renderLap(A.laps[A.cur].answers.length ? null : (A.cur === 0 ? 'lights' : 'intro'));
  }
  function loadFail() { screens.results.innerHTML = `<div class="loading"><span>We couldn't load the answer data. Check your connection and try again.</span><button class="btn red" id="lfHome">Back home</button></div>`; $('#lfHome').addEventListener('click', goHome); }

  /* ================= cockpit rendering ================= */
  const el = { tower: $('#tower'), total: $('#total'), engines: $('#engines'), mode: $('#modeLabel'), cico: $('#cico'), catUse: $('#catUse'), catT: $('#catTitle'), lapN: $('#lapN'), tag: $('#catTag'),
    prompt: $('#prompt'), note: $('#note'), fuel: $('#fuel'), input: $('#ans'), form: $('#ansForm'), ask: $('#ask'), msg: $('#msg'), acts: $('#acts'),
    bank: $('#bankBtn'), skip: $('#skipBtn'), live: $('#live'), lapres: $('#lapres'), tele: $('#tele'), go: $('#goBtn') };
  let shownTotal = 0;
  function animateTotal(to) {
    const from = shownTotal; shownTotal = to;
    if (reduce || from === to) { el.total.textContent = nf(to); return; }
    const t0 = performance.now();
    const f = t => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); el.total.textContent = nf(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function rivalSoFar() {
    if (!A.rival || !A.rival.l) return null;
    let s = 0; for (let i = 0; i < A.laps.length && i < A.rival.l.length; i++) if (A.laps[i].status !== 'live') s += A.rival.l[i][1];
    return s;
  }
  function renderHud() {
    const rv = rivalSoFar();
    el.mode.innerHTML = (A.mode === 'daily' ? `Daily #${A.n}${A.archive ? ' <span class="chip">Replay</span>' : ''}` : 'Endurance') +
      (rv != null ? ` <span class="chip ghostc">${esc(A.rival.nm || 'Rival')}: ${nf(rv)}</span>` : '');
    let from = 0, to = 4;
    if (A.mode === 'endurance') { from = Math.max(0, A.cur - 7); to = A.cur; }
    let h = '';
    for (let i = from; i <= to; i++) {
      const l = A.laps[i]; let c = '';
      if (l && l.status !== 'live') c = RL.lapTier(l).k;
      if (i === A.cur && (!l || l.status === 'live')) c += ' cur';
      h += `<li class="${c}" title="Lap ${i + 1}">${i + 1}</li>`;
    }
    el.tower.innerHTML = h;
    el.engines.innerHTML = A.mode === 'endurance' ? [0, 1, 2].map(i => `<svg class="ic ${i < A.engines ? '' : 'dead'}" aria-label="${i < A.engines ? 'Engine' : 'Blown engine'}"><use href="#i-engine"/></svg>`).join('') : '';
    animateTotal(totalOf(A.laps));
  }
  async function renderLap(splashKind) {
    const r = await roundAt(A.cur), lap = A.laps[A.cur];
    renderHud();
    el.cico.hidden = true; el.catT.textContent = '';
    el.lapN.textContent = `Lap ${A.cur + 1}${A.mode === 'daily' ? ' of 5' : ''}`;
    el.tag.textContent = r.tag || ''; el.tag.className = 'chip';
    el.prompt.innerHTML = esc(r.prompt).replace('{R}', `<span class="rl">${esc(r.Rtext)}</span>`);
    el.note.innerHTML = `${esc(r.note)}<span class="nvalid">${nf(r.nUnder || r.under.length)} valid answer${(r.nUnder || r.under.length) === 1 ? '' : 's'} ${r.fmt === 'year' ? 'before' : 'under'} ${esc(r.Rtext)}</span>`;
    race.build(r);
    const E = RL.ents(r.ds);
    for (const a of lap.answers) race.mark(a.v, a.over ? 'over' : 'safe');
    const last = lap.answers[lap.answers.length - 1];
    if (last) { const t = RL.tier(last); race.place(last.v); race.readout(E[last.i].name, RL.fmtVs(r.fmt, last.v, r.R), last.over ? 'Over the limit' : `${t.label} · ${nf(last.pts)} pts`, t.k); }
    el.input.value = ''; hideAsk(); setMsg('');
    renderFuel(); renderTele();
    if (lap.status === 'live') {
      el.live.hidden = false; el.lapres.hidden = true; el.input.disabled = false; el.go.disabled = false;
      el.input.placeholder = lap.answers.length ? 'Something even closer…' : 'Type your answer…';
      updateActs();
      if (A.mode === 'endurance') roundAt(A.cur + 1).catch(() => {}); // prefetch next lap's data
      if (splashKind) await runSplash(splashKind, r, A.cur + 1);
      if (finePointer) setTimeout(() => el.input.focus(), 30);
    } else showLapPanel(false);
  }
  function renderFuel() {
    const lap = A.laps[A.cur], r = R();
    el.fuel.innerHTML = `<span>Tries</span>${Array.from({ length: 3 }, (_, i) => `<i class="${i < lap.answers.length ? 'used' : ''}"></i>`).join('')}<span class="better">${esc(r.better)}</span>`;
  }
  function renderTele() {
    const lap = A.laps[A.cur], r = R(), E = RL.ents(r.ds), best = RL.bestAnswer(lap);
    el.tele.innerHTML = lap.answers.map(a => {
      const e = E[a.i], t = RL.tier(a);
      return `<li class="${t.k}"><span class="nm">${esc(e.name)}${noteOf(e) ? `<small>${esc(noteOf(e))}</small>` : ''}</span><span class="v">${esc(RL.fmtVs(r.fmt, a.v, r.R))}</span><span class="tag">${a.over ? 'Blown' : (a === best && lap.answers.length > 1 ? '★ ' : '') + nf(a.pts)}</span></li>`;
    }).join('');
  }
  function updateActs() {
    const lap = A.laps[A.cur], r = R();
    if (!lap.answers.some(a => !a.over) || lap.status !== 'live') { el.acts.hidden = true; return; }
    const preview = RL.lapScore({ answers: lap.answers, status: 'banked' }, r.mult);
    el.bank.innerHTML = `<svg class="ic"><use href="#i-flag"/></svg> Bank ${nf(preview)} points`;
    el.acts.hidden = false;
  }
  function setMsg(t, cls) { el.msg.textContent = t; el.msg.className = 'msg ' + (cls || ''); }

  /* ================= answer input ================= */
  function hideAsk() { el.ask.hidden = true; el.ask.innerHTML = ''; }
  function bad(t) { setMsg(t, 'err'); Snd.play('err'); el.form.classList.remove('bad'); void el.form.offsetWidth; el.form.classList.add('bad'); }
  el.input.addEventListener('input', () => { el.form.classList.remove('bad'); if (!el.ask.hidden) hideAsk(); });
  el.form.addEventListener('submit', ev => {
    ev.preventDefault(); Snd.unlock();
    if (!A || busy) return;
    const text = el.input.value.trim();
    if (!text) { setMsg('Type an answer first.', 'err'); return; }
    const r = R(), res = RL.resolve(r.ds, text);
    if (res.kind === 'exact') return submit(res.e);
    if (res.kind === 'none') { bad(''); el.msg.innerHTML = `<b class="nr">NOT RECOGNISED</b> “${esc(text)}” isn't in our answer list, or the spelling is too far off. Check the spelling or try something else. <b>No try lost.</b>`; return; }
    setMsg('');
    if (res.kind === 'fuzzy') {
      el.ask.innerHTML = `<p>Did you mean <b>${esc(res.e.name)}</b>${noteOf(res.e) ? ` <span style="color:var(--mute)">(${esc(noteOf(res.e))})</span>` : ''}?</p><div class="opts"><button type="button" class="btn sm red" data-k="y">Yes, rev it</button><button type="button" class="btn sm ghost" data-k="n">No</button></div>`;
      el.ask.hidden = false;
      el.ask.querySelector('[data-k=y]').addEventListener('click', () => { hideAsk(); submit(res.e); });
      el.ask.querySelector('[data-k=n]').addEventListener('click', () => { hideAsk(); el.input.focus(); });
      el.ask.querySelector('[data-k=y]').focus();
    } else {
      el.ask.innerHTML = `<p>Which one do you mean?</p><div class="opts">${res.list.map((e, k) => `<button type="button" class="btn sm" data-k="${k}">${esc(e.name)}${noteOf(e) ? `<small>${esc(noteOf(e))}</small>` : ''}</button>`).join('')}</div>`;
      el.ask.hidden = false;
      el.ask.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { hideAsk(); submit(res.list[+b.dataset.k]); }));
      el.ask.querySelector('[data-k]').focus();
    }
  });

  let busy = false;
  async function submit(e) {
    if (!A || busy || !e) return;
    const r = R(), lap = A.laps[A.cur];
    if (lap.status !== 'live') return;
    if (lap.answers.some(a => a.i === e.i)) { bad(`You already tried ${e.name}.`); return; }
    const res = RL.judge(r, e);
    if (!res.ok) { bad(res.msg + ' No try used.'); return; }
    busy = true; Snd.unlock();
    const prev = RL.bestAnswer(lap);
    el.input.value = ''; hideAsk(); setMsg(''); el.input.disabled = true; el.go.disabled = true; el.acts.hidden = true;
    lap.answers.push({ i: e.i, v: res.v, over: res.over, pts: res.pts, perfect: !!res.perfect });
    save(); renderFuel();
    await race.rev(res.v, e.name);
    race.mark(res.v, res.over ? 'over' : 'safe');
    renderTele();
    if (res.over) {
      race.sub(`Over by ${RL.fmtGap(r.fmt, res.v - r.R)}`, 'tx');
      Snd.boom(); race.blowFx(); try { navigator.vibrate && navigator.vibrate([80, 40, 160]); } catch (er) { /* */ }
      lap.status = 'blown'; lap.score = 0;
      if (A.mode === 'endurance') A.engines--;
      save(); renderHud();
      await sleep(reduce ? 300 : 1500);
      busy = false; showLapPanel(true); return;
    }
    const t = RL.tier(lap.answers[lap.answers.length - 1]);
    race.sub(`${RL.fmtGap(r.fmt, r.R - res.v)} short · ${nf(res.pts)} pts`, t.k);
    if (res.perfect) { busy = false; return bank(true); }
    const gain = !prev || res.pts > prev.pts;
    if (!gain) { Snd.play('nogain'); setMsg(`Not closer than ${RL.ents(r.ds)[prev.i].name}. Your best still counts.`); }
    else { Snd.play('ok'); setMsg(`${t.label}! ${RL.fmtGap(r.fmt, r.R - res.v)} under the limit.`, 'ok'); }
    if (lap.answers.length >= 3) { await sleep(800); busy = false; return bank(false); }
    el.input.disabled = false; el.go.disabled = false; el.input.placeholder = 'Something even closer…';
    updateActs(); busy = false;
    if (finePointer) el.input.focus();
  }
  async function bank(perfect) {
    if (!A || busy) return;
    const lap = A.laps[A.cur], r = R();
    if (lap.status !== 'live' || !lap.answers.some(a => !a.over)) return;
    busy = true;
    lap.status = 'banked'; lap.score = RL.lapScore(lap, r.mult); save();
    el.acts.hidden = true; el.input.disabled = true; el.go.disabled = true;
    if (perfect) { Snd.play('pole'); race.poleFx('PERFECT!'); await sleep(reduce ? 300 : 1300); }
    else { Snd.play('bank'); race.popup('+' + nf(lap.score)); await sleep(reduce ? 200 : 700); }
    renderHud(); busy = false; showLapPanel(true);
  }
  el.bank.addEventListener('click', () => bank(false));
  // "I don't know": keeps the best safe answer if there is one, otherwise the lap scores zero (in Endurance it costs an engine)
  async function skipLap() {
    if (!A || busy) return;
    const lap = A.laps[A.cur]; if (!lap || lap.status !== 'live') return;
    if (lap.answers.some(a => !a.over)) return bank(false);
    busy = true; hideAsk(); setMsg(''); el.input.disabled = true; el.go.disabled = true; el.acts.hidden = true;
    lap.status = 'skipped'; lap.score = 0;
    if (A.mode === 'endurance') A.engines--;
    save(); renderHud(); Snd.play('nogain');
    await sleep(reduce ? 100 : 300);
    busy = false; showLapPanel(true);
  }
  el.skip.addEventListener('click', skipLap);

  /* ================= lap result ================= */
  function trackHTML(r, lap) {
    const best = RL.bestAnswer(lap), blownA = lap.answers.find(a => a.over);
    const lo = r.F, hi = r.R + r.S * 0.18;
    const pos = v => Math.max(1, Math.min(99, (v - lo) / (hi - lo) * 100));
    const you = blownA || best, showBest = !(best && best.perfect);
    let h = `<div class="track" aria-hidden="true"><div class="bar"></div><div class="zone" style="left:${pos(r.R)}%;right:0"></div>`;
    if (showBest) h += `<div class="mk best" style="left:${pos(r.best)}%"></div>`;
    h += `<div class="mk lim" style="left:${pos(r.R)}%"></div>`;
    if (you) h += `<div class="mk you ${you.over ? 'bad' : ''}" style="left:${pos(you.v)}%"></div>`;
    h += `</div><div class="legend">${you ? `<span style="--c:${you.over ? '#ff7a7a' : 'var(--yel)'}"><i></i>You: ${esc(RL.fmtVs(r.fmt, you.v, r.R))}</span>` : ''}<span style="--c:#fff"><i></i>Limit: ${esc(RL.fmt(r.fmt, r.R))}</span>${showBest ? `<span style="--c:var(--purple)"><i></i>Closest possible: ${esc(RL.fmtVs(r.fmt, r.best, r.R))}</span>` : ''}</div>`;
    return h;
  }
  function showLapPanel(fresh) {
    const r = R(), lap = A.laps[A.cur], E = RL.ents(r.ds);
    const blown = lap.status === 'blown', skipped = lap.status === 'skipped', best = RL.bestAnswer(lap), t = RL.lapTier(lap), blownA = lap.answers.find(a => a.over);
    race.reveal(); race.clearFx();
    if (!lap.answers.some(a => a.i === r.under[0])) race.mark(r.best, 'pole');
    race.mark(Math.min(...r.cfg.vals(E[r.over[0]])), 'first');
    if (best && best.perfect) race.sub('Perfect!', 't1');
    // headline sentence a first-time player understands
    let line;
    if (blown) line = `<b>${esc(E[blownA.i].name)}</b> is ${esc(RL.fmtVs(r.fmt, blownA.v, r.R))}: over the limit of <b>${esc(RL.fmt(r.fmt, r.R))}</b> by ${esc(RL.fmtGap(r.fmt, blownA.v - r.R))}. This lap scores zero.`;
    else if (skipped) line = `No answer this lap. The closest possible was <b>${esc(E[r.under[0]].name)}</b> at ${esc(RL.fmtVs(r.fmt, r.best, r.R))}, just under the limit of ${esc(RL.fmt(r.fmt, r.R))}.`;
    else line = `<b>${esc(E[best.i].name)}</b> is ${esc(RL.fmtVs(r.fmt, best.v, r.R))}: just <b>${esc(RL.fmtGap(r.fmt, r.R - best.v))}</b> under the limit of ${esc(RL.fmt(r.fmt, r.R))}.` +
      (best && best.perfect ? ' Nothing in our database gets closer!' : '') +
      (r.mult !== 1 ? ` Points ×${r.mult} this lap.` : '');
    if (A.mode === 'endurance' && (blown || skipped)) line += A.engines > 0 ? ` ${plural(A.engines, 'engine')} left.` : ' That was your last engine.';
    // closest answers + first over the line
    const mine = new Set(lap.answers.map(a => a.i));
    const row = (i, over) => { const e = E[i], v = over ? Math.min(...r.cfg.vals(e)) : r.bu.get(i); return `<li class="${over ? 'over' : ''}"><span class="nm">${mine.has(i) ? '★ ' : ''}${esc(e.name)}${noteOf(e) ? `<small>${esc(noteOf(e))}</small>` : ''}</span><span class="v">${esc(RL.fmtVs(r.fmt, v, r.R))}</span></li>`; };
    const minis = `<ul class="minis"><li class="cap">Closest possible answers</li>${r.under.slice(0, 3).map(i => row(i, false)).join('')}<li class="cap">Just over the line</li>${row(r.over[0], true)}</ul>`;
    let ghost = '';
    const g = A.rival && A.rival.l && A.rival.l[A.cur];
    if (g) {
      const gName = g[2] != null && E[g[2]] ? E[g[2]].name : '';
      const diff = lap.score - g[1];
      ghost = `<div class="ghostrow"><svg class="ic"><use href="#i-swords"/></svg><span><b>${esc(A.rival.nm || 'Your rival')}</b> ${g[0] ? `scored ${nf(g[1])}` : 'blew up'}${gName ? ` with ${esc(gName)}` : ''}. ${diff > 0 ? `You won this lap by ${nf(diff)}!` : diff < 0 ? `They won this lap by ${nf(-diff)}.` : 'Dead heat!'}</span></div>`;
    }
    const last = A.mode === 'daily' ? A.cur === 4 : A.engines <= 0;
    el.live.hidden = true; el.tele.innerHTML = '';
    el.lapres.innerHTML = `<div class="lr-head"><span class="tag ${t.k}" style="font-size:14px">${t.label}</span><h3>${blown ? 'Engine blown!' : skipped ? 'Lap skipped' : best.perfect ? 'Perfect lap!' : 'Lap banked!'}</h3><span class="pts ${lap.score ? '' : 'zero'}">+${nf(lap.score)}</span></div>
      <p class="lr-line">${line}</p>${trackHTML(r, lap)}${minis}${ghost}
      <button class="btn red wide" id="nextBtn">${last ? 'See results' : 'Next lap'} <svg class="ic"><use href="#i-go"/></svg></button>`;
    el.lapres.hidden = false;
    renderHud();
    const nb = $('#nextBtn'); nb.addEventListener('click', nextLap);
    if (fresh && finePointer) setTimeout(() => nb.focus({ preventScroll: true }), 30);
    if (fresh && innerWidth < 960) setTimeout(() => el.lapres.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 80);
  }
  async function nextLap() {
    if (!A || busy) return;
    const last = A.mode === 'daily' ? A.cur === 4 : A.engines <= 0;
    if (last) return finish();
    busy = true;
    A.cur++; A.laps[A.cur] = A.laps[A.cur] || blankLap(); save();
    try { $('#race').scrollIntoView({ behavior: 'auto', block: 'start' }); } catch (e) { /* */ }
    try { await renderLap('intro'); } finally { busy = false; }
  }
  function finish() {
    A.done = true; save();
    if (A.mode === 'daily' && !A.archive && !store.get('rec' + A.n, false)) { recordDaily(A.n, A.laps); store.set('rec' + A.n, true); }
    if (A.mode === 'endurance') {
      const tot = totalOf(A.laps), eb = store.get('eBest', null);
      A.newBest = !eb || tot > eb.score;
      if (A.newBest) store.set('eBest', { score: tot, laps: A.laps.length });
    }
    showResults();
  }

  /* ================= results ================= */
  function lapSummary(l, i) {
    const r = A.rounds[i], E = RL.ents(r.ds), t = RL.lapTier(l);
    const a = l.status === 'blown' ? l.answers.find(x => x.over) : RL.bestAnswer(l);
    const gap = !a ? '' : a.over ? `${RL.fmtGap(r.fmt, a.v - r.R)} over` : `${RL.fmtGap(r.fmt, r.R - a.v)} short`;
    return { r, t, name: a ? E[a.i].name : '—', gap, a };
  }
  function shareText() {
    const tot = totalOf(A.laps), url = siteUrl();
    if (A.mode === 'daily') return `🏁 Brake Point #${A.n} · Redline Trivia: ${nf(tot)} pts\n${A.laps.map(l => RL.lapTier(l).emoji).join('')}${url ? '\n' + url : ''}`;
    const rows = []; for (let i = 0; i < A.laps.length; i += 10) rows.push(A.laps.slice(i, i + 10).map(l => RL.lapTier(l).emoji).join(''));
    return `🏁 Redline Trivia Endurance: ${plural(A.laps.length, 'lap')}, ${nf(tot)} pts\n${rows.join('\n')}${url ? '\n' + url : ''}`;
  }
  function challengeCode(name) {
    const l = A.laps.slice(0, 40).map(x => { const s = x.status === 'blown' ? x.answers.find(a => a.over) : RL.bestAnswer(x); return [x.status === 'blown' ? 0 : 1, x.score, s ? s.i : null]; });
    const o = A.mode === 'daily' ? { t: 'd', v: 3, n: A.n, nm: name, s: totalOf(A.laps), l } : { t: 'e', v: 3, sd: A.seed, nm: name, s: totalOf(A.laps), lp: A.laps.length, l };
    return RL.encode(o);
  }
  function showResults() {
    const tot = totalOf(A.laps), daily = A.mode === 'daily';
    const sums = A.laps.map(lapSummary);
    const safe = A.laps.filter(l => l.status !== 'blown').length, perfect = sums.filter(s => s.t.k === 't1').length;
    let sum;
    if (daily) sum = `You finished <b>${safe} of 5</b> laps without blowing up${perfect ? ` and nailed <b>${plural(perfect, 'perfect lap')}</b>` : ''}.`;
    else sum = `You lasted <b>${plural(A.laps.length, 'lap')}</b>${A.newBest ? ' — a <b>new personal best!</b>' : '.'}`;
    let versus = '';
    if (A.rival) {
      const d = tot - A.rival.s;
      versus = `<div class="versus"><div><div class="nm">You</div><div class="sc">${nf(tot)}</div></div><div class="vs">VS</div><div><div class="nm">${esc(A.rival.nm || 'Rival')}</div><div class="sc">${nf(A.rival.s)}</div></div>
        <div class="verdict" style="color:${d > 0 ? 'var(--green)' : d < 0 ? 'var(--red)' : '#fff'}">${d > 0 ? 'You win!' : d < 0 ? `${esc(A.rival.nm || 'They')} wins` : 'Dead heat!'}</div></div>`;
    }
    const cards = daily ? `<div class="lapcards">${sums.map((s, i) => `<div class="lapcard ${s.t.k}"><span class="ln">Lap ${i + 1}</span><span class="q">${esc(s.r.prompt.replace('{R}', s.r.Rtext))}</span><span class="a">${esc(s.name)}</span><span class="gap">${esc(s.gap)}</span><span class="tag ${s.t.k}">${s.t.label}</span><span class="p">${nf(A.laps[i].score)}</span><button class="linkbtn" data-book="${i}">All answers</button></div>`).join('')}</div>`
      : `<ol class="endlist">${sums.map((s, i) => `<li class="${s.t.k}"><span class="k">${i + 1}</span><span class="a">${esc(s.name)}<small>${esc(s.r.prompt.replace('{R}', s.r.Rtext))}</small></span><span class="tag">${s.t.label}</span><span class="s">${nf(A.laps[i].score)}</span></li>`).join('')}</ol>`;
    const name = store.get('name', '');
    screens.results.innerHTML = `<div class="dash res">
      <div class="res-top"><span class="kicker">${daily ? `Daily #${A.n} · ${esc(dateStr(RL.dayDate(A.n)))}` : 'Endurance run'}</span><div class="big" id="bigScore">0<small>pts</small></div><p class="sum">${sum}</p></div>
      ${versus}${cards}
      <button class="btn yel wide" id="openBook"><svg class="ic"><use href="#i-book"/></svg>Open the answer book</button>
      <div class="sharebar">
        <div class="sharebox"><h3>Share your score</h3><div class="grid">${A.laps.slice(0, 20).map(l => RL.lapTier(l).emoji).join('')}</div><button class="btn yel" id="copyShare"><svg class="ic"><use href="#i-share"/></svg>Copy my result</button></div>
        <div class="sharebox"><h3>Challenge a friend</h3><p>They race the same laps and see your score after each one.</p>
          <label class="sr" for="drv">Your name</label><input class="field" id="drv" maxlength="16" placeholder="Your name" value="${esc(name)}">
          <button class="btn red" id="copyLink"><svg class="ic"><use href="#i-swords"/></svg>Copy challenge link</button></div>
      </div>
      ${daily ? `<p class="countdown">Next Grand Prix in <b data-cd>${hms(msToMidnight())}</b></p>` : ''}
      <div class="row">${daily ? '' : '<button class="btn yel" id="rDaily">Daily Grand Prix</button>'}<button class="btn" id="rArch">Past races</button><button class="btn ghost" id="rHome">Home</button></div>
      <div class="ad" data-slot="results">Advertisement</div>
    </div>`;
    show('results');
    const big = $('#bigScore'), t0 = performance.now();
    const f = t => { const k = reduce ? 1 : Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - k, 3); big.firstChild.textContent = nf(tot * e); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
    const drv = $('#drv');
    drv.addEventListener('input', () => store.set('name', drv.value.trim()));
    const nm = () => (drv.value.trim() || 'A rival').slice(0, 16);
    $('#copyShare').addEventListener('click', () => copy(shareText(), 'Result copied — paste it anywhere'));
    $('#copyLink').addEventListener('click', () => {
      const code = challengeCode(nm()), url = siteUrl();
      copy(url ? `I scored ${nf(tot)} on Brake Point (Redline Trivia). Can you beat me?\n${url}#vs-${code}` : `I scored ${nf(tot)} on Brake Point (Redline Trivia). Beat me with this challenge code:\n${code}`, 'Challenge link copied');
    });
    const rd = $('#rDaily'); if (rd) rd.addEventListener('click', () => startDaily(today()));
    $('#rArch').addEventListener('click', openArchive);
    $('#rHome').addEventListener('click', goHome);
    $('#openBook').addEventListener('click', () => openBook(0));
    screens.results.querySelectorAll('[data-book]').forEach(x => x.addEventListener('click', () => openBook(+x.dataset.book)));
  }

  /* ================= answer book (only after a race) ================= */
  function openBook(li) {
    if (!A || !A.done) return;
    let cur = li, shown = 100, q = '';
    const tabs = A.laps.map((_, i) => `<button class="btn sm ${i === cur ? 'red' : 'ghost'}" data-lap="${i}">Lap ${i + 1}</button>`).join('');
    openModal(`<h2 id="mTitle">Answer book</h2><div class="booktabs">${tabs}</div><div id="bookBody"></div>`);
    const body = $('#bookBody');
    const render = () => {
      const r = A.rounds[cur], E = RL.ents(r.ds), lap = A.laps[cur], mine = new Set(lap.answers.map(a => a.i));
      const nq = RL.norm(q);
      const list = nq ? r.under.filter(i => { const e = E[i]; return RL.norm(e.name).includes(nq) || (e.al || []).some(a => RL.norm(a).includes(nq)); }) : r.under;
      const rows = list.slice(0, shown).map(i => { const e = E[i], v = r.bu.get(i), p = RL.basePts(r, v), perfect = v >= r.best;
        return `<li class="${mine.has(i) ? 'me' : ''}"><span class="rk">${r.under.indexOf(i) + 1}</span><span class="nm">${esc(e.name)}${noteOf(e) ? `<small>${esc(noteOf(e))}</small>` : ''}</span><span class="v">${esc(RL.fmtVs(r.fmt, v, r.R))}<small>${perfect ? 'Perfect' : esc(RL.fmtGap(r.fmt, r.R - v)) + ' short'}</small></span><span class="pp">${nf(perfect ? p + RL.PERFECT : p)}</span></li>`; }).join('');
      const over = r.over.slice(0, 5).map(i => `<li class="over"><span class="rk"></span><span class="nm">${esc(E[i].name)}${noteOf(E[i]) ? `<small>${esc(noteOf(E[i]))}</small>` : ''}</span><span class="v">${esc(RL.fmtVs(r.fmt, Math.min(...r.cfg.vals(E[i])), r.R))}<small>over the line</small></span><span class="pp">0</span></li>`).join('');
      body.innerHTML = `<p class="bookq">${esc(r.prompt.replace('{R}', r.Rtext))}</p>
        <p class="bookmeta"><b>${nf(r.nUnder)}</b> valid answers · limit <b>${esc(RL.fmt(r.fmt, r.R))}</b>${mine.size ? ' · ★ = your answers' : ''}</p>
        <label class="sr" for="bookSearch">Search answers</label><input class="field" id="bookSearch" placeholder="Search ${nf(r.nUnder)} answers…" value="${esc(q)}" autocomplete="off">
        <ol class="book">${rows || '<li class="empty">No valid answer matches that search.</li>'}</ol>
        ${list.length > shown ? `<button class="btn ghost wide" id="bookMore">Show more (${nf(list.length - shown)} left)</button>` : ''}
        ${!nq ? `<h3>Just over the line</h3><ol class="book">${over}</ol>` : ''}
        <p class="bookmeta">Spotted a wrong answer or value? Email <a href="mailto:redlinetrivia@gmail.com?subject=Redline%20Trivia%20mistake">redlinetrivia@gmail.com</a> and we'll check it.</p>`;
      const inp = $('#bookSearch'); inp.addEventListener('input', () => { q = inp.value; shown = 100; const pos = inp.selectionStart; render(); const ni = $('#bookSearch'); ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (e) { /* */ } });
      const more = $('#bookMore'); if (more) more.addEventListener('click', () => { shown += 200; render(); });
    };
    mBody.querySelectorAll('[data-lap]').forEach(btn => btn.addEventListener('click', () => {
      cur = +btn.dataset.lap; shown = 100; q = '';
      mBody.querySelectorAll('[data-lap]').forEach(x => { x.className = 'btn sm ' + (+x.dataset.lap === cur ? 'red' : 'ghost'); });
      render();
    }));
    render();
  }

  /* ================= modals ================= */
  const modal = $('#modal'), mBody = $('#mBody');
  let lastFocus = null;
  function openModal(html) { lastFocus = document.activeElement; mBody.innerHTML = html; modal.hidden = false; setTimeout(() => $('#mClose').focus(), 20); }
  function closeModal() { modal.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $('#mClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  function openHelp() {
    const demo = { R: 100, S: 100 };
    const sc = [['Perfect', 't1', 'var(--purple)', 'Closest that exists', 1000 + RL.PERFECT], ['Close call', 't2', 'var(--green)', '3% short', RL.basePts(demo, 97)], ['Good', 't3', 'var(--yel)', '10% short', RL.basePts(demo, 90)], ['Safe', 't4', 'var(--orange)', '25% short', RL.basePts(demo, 75)], ['Blown', 'tx', 'var(--red)', 'Over the limit', 0]];
    openModal(`<h2 id="mTitle">How to race</h2>
      <p>Each lap gives you a <b>limit</b>, like “a country with fewer than 50 million people”. Type something that comes in <b>under it, as close as you can</b>. The needle shows where your answer lands.</p>
      <div class="howgrid">
        <figure>${miniGauge(0.6, 'safe')}<figcaption><b>Safe</b>Under, but far away</figcaption></figure>
        <figure>${miniGauge(0.985, 'pole')}<figcaption><b>Close!</b>Just under the line</figcaption></figure>
        <figure>${miniGauge(1.15, 'over')}<figcaption><b>Blown</b>Over: the lap scores zero</figcaption></figure>
      </div>
      <h3>Points: the closer, the more</h3>
      <div class="scale">${sc.map(([l, k, c, d, p]) => `<div><span class="tag ${k}">${l}</span><span>${d}</span><b>${nf(p)}</b></div>`).join('')}</div>
      <h3>Push your luck</h3>
      <ul><li>You get <b>three tries</b> per lap. After a safe answer, <b>bank</b> your points or try something <b>even closer</b>.</li>
        <li>Only your closest answer counts, but if any try goes over, <b>you lose the whole lap</b>.</li></ul>
      <h3>Type anything</h3>
      <p>There are no answer options. Just type it. Our database holds over 160,000 real places, people, works and things from around the world: mountains, volcanoes, rivers, lakes, islands, deserts, cities, buildings, bridges, castles, stadiums, clubs, athletes, albums, songs, bands, films, TV series, books, paintings, battles, moons, space missions, companies, games and more, sourced from Wikidata and checked against Wikipedia. Typos are fine; we'll ask if we're not sure. An answer we don't recognise never costs you a try.</p><h3>Answer book</h3><p>After a race, open the <b>Answer book</b> to search every valid answer for each lap.</p>
      <button class="btn red wide" id="helpGo" style="margin-top:12px">Let's race!</button>`);
    $('#helpGo').addEventListener('click', closeModal);
  }
  function openStats() {
    const s = stats(), eb = store.get('eBest', null), mx = Math.max(1, ...s.hist);
    const n = today(), d = store.get('d' + n, null), mine = d && d.done ? Math.min(7, Math.floor(totalOf(d.laps) / 1000)) : -1;
    openModal(`<h2 id="mTitle">Your garage</h2>
      <div class="statgrid"><div><b>${s.played}</b><span>Daily races</span></div><div><b>${s.played ? nf(s.sum / s.played) : 0}</b><span>Average</span></div><div><b>${s.streakNow}</b><span>Day streak</span></div><div><b>${s.max}</b><span>Best streak</span></div>
      <div><b>${nf(s.best)}</b><span>Best daily</span></div><div><b>${s.p1}</b><span>Perfect laps</span></div><div><b>${s.blown}</b><span>Engines blown</span></div><div hidden><b>${eb ? nf(eb.score) : 0}</b><span>Endurance best</span></div></div>
      <h3>Daily scores</h3>
      <div class="hist">${s.hist.map((c, i) => `<div><span>${i === 7 ? '7,000+' : `${nf(i * 1000)}+`}</span><i class="${i === mine ? 'me' : ''}" style="width:${Math.max(4, c / mx * 100)}%">${c}</i></div>`).join('')}</div>`);
  }
  function openArchive() {
    const n = today();
    let rows = '';
    for (let k = n; k >= 1 && k > n - 30; k--) {
      const d = store.get('d' + k, null);
      const status = d && d.done ? `<b style="font:inherit;color:#fff">${nf(totalOf(d.laps))}</b> pts` : d ? `Lap ${d.cur + 1} of 5` : 'Not raced';
      rows += `<li><b>#${k}</b><span class="d">${k === n ? 'Today' : esc(dateStr(RL.dayDate(k)))} · ${status}</span><button class="btn sm ${d && d.done ? 'ghost' : 'yel'}" data-day="${k}">${d && d.done ? 'View' : d ? 'Resume' : 'Race'}</button></li>`;
    }
    openModal(`<h2 id="mTitle">Past races</h2><p>Every Daily Grand Prix stays here. Replays don't affect your streak.</p><ul class="arch">${rows}</ul>`);
    mBody.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => { closeModal(); startDaily(+b.dataset.day); }));
  }
  function openChallenge(c) {
    if (!c || c.t !== 'd' || c.v !== 3) { toast("That challenge code doesn't work"); return; }
    const what = c.t === 'd' ? `Daily #${c.n}` : `an Endurance run (${plural(c.lp || (c.l || []).length, 'lap')})`;
    const future = c.t === 'd' && c.n > today();
    openModal(`<h2 id="mTitle">${esc(c.nm || 'A rival')} challenges you!</h2>
      <p>They scored <b>${nf(c.s || 0)} points</b> on ${what}. You'll race the exact same laps and see their score after each one.</p>
      ${future ? "<p>This race hasn't started yet in your time zone. Come back tomorrow!</p>" : '<button class="btn red wide" id="vsGo">Accept the challenge</button>'}`);
    const go = $('#vsGo');
    if (go) go.addEventListener('click', () => {
      closeModal(); Snd.unlock();
      if (c.t === 'd') { const saved = store.get('d' + c.n, null); if (saved) { saved.rival = c; store.set('d' + c.n, saved); } startDaily(c.n, c); }
      else startEndurance(c.sd, c);
    });
  }
  function readHash() { let h = ''; try { h = location.hash; } catch (e) { return; } if (h && h.startsWith('#vs-')) openChallenge(RL.decode(h.slice(4))); }
  window.addEventListener('hashchange', readHash);

  /* ================= wiring ================= */
  function goHome() { show('home'); renderHome(); Snd.engineStop(true); }
  const hb = $('#homeBtn'); if (hb) hb.addEventListener('click', goHome);
  $('#helpBtn').addEventListener('click', openHelp);
  $('#statsBtn').addEventListener('click', openStats);
  $('#archBtn').addEventListener('click', openArchive);
  const sndBtn = $('#sndBtn');
  const paintSnd = () => { sndBtn.innerHTML = `<svg class="ic"><use href="#i-${Snd.on ? 'snd' : 'mute'}"/></svg>`; sndBtn.setAttribute('aria-label', Snd.on ? 'Sound on' : 'Sound off'); };
  // volume: the sound button opens a small slider
  const sndPop = document.createElement('div'); sndPop.className = 'sndpop'; sndPop.hidden = true;
  sndPop.innerHTML = `<button class="iconbtn sm" id="sndMute" aria-label="Mute"><svg class="ic"><use href="#i-mute"/></svg></button><input type="range" id="sndVol" min="0" max="100" step="5" aria-label="Volume"><span id="sndPct"></span>`;
  sndBtn.parentNode.style.position = 'relative'; sndBtn.parentNode.appendChild(sndPop);
  const vIn = sndPop.querySelector('#sndVol'), vPct = sndPop.querySelector('#sndPct');
  const paintVol = () => { const v = Snd.on ? Math.round(Snd.vol * 100) : 0; vIn.value = v; vPct.textContent = v + '%'; vIn.style.setProperty('--p', v + '%'); paintSnd(); };
  sndBtn.addEventListener('click', e => { e.stopPropagation(); sndPop.hidden = !sndPop.hidden; if (!sndPop.hidden) { Snd.unlock(); paintVol(); vIn.focus(); } });
  vIn.addEventListener('input', () => { Snd.setVol(vIn.value / 100); paintVol(); });
  vIn.addEventListener('change', () => { if (Snd.on) Snd.play('tick'); });
  sndPop.querySelector('#sndMute').addEventListener('click', () => { Snd.setVol(Snd.on ? 0 : 0.8); paintVol(); });
  document.addEventListener('click', e => { if (!sndPop.hidden && !sndPop.contains(e.target)) sndPop.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') sndPop.hidden = true; });
  paintSnd();
  $('#dailyBtn').addEventListener('click', () => { Snd.unlock(); startDaily(today()); });
  $('#codeForm').addEventListener('submit', e => {
    e.preventDefault();
    let v = $('#codeIn').value.trim(); const k = v.indexOf('#vs-'); if (k >= 0) v = v.slice(k + 4);
    v = v.replace(/[^0-9A-Za-z]/g, '');
    if (!v) { toast('Paste a challenge code first'); return; }
    openChallenge(RL.decode(v));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !el.lapres.hidden && !screens.race.hidden && modal.hidden && splash.hidden && document.activeElement !== el.input && !(document.activeElement && document.activeElement.id === 'nextBtn')) { e.preventDefault(); nextLap(); }
  });

  renderHome();
  const hasVs = (() => { try { return location.hash.startsWith('#vs-'); } catch (e) { return false; } })();
  if (!store.get('seen', false) && !hasVs) { store.set('seen', true); setTimeout(openHelp, 700); }
  readHash();
  // warm the big datasets in the background so the first race starts fast
  setTimeout(() => { try { [...new Set(RL.dailyTemplates(today()).chosen.map(t => t.ds))].forEach(n => RL.ensure(n).catch(() => {})); } catch (e) { /* */ } }, 1500);
}
