/* Shared helpers for the Dec 2026 game modes: storage, Belgian-midnight dates, dialogs, effects, stats, sharing.
   Usage: const K = RLKit({ key: 'rlpit1:', data: 'data/pitboard.json', name: 'Pit Board', site: CFG.SITE_URL, rounds: 3, max: 3000 });
   K.start(day => { ... }) loads the data and calls back with today's content. Everything stays in this browser. */
(function () {
  'use strict';
  window.RLKit = function (o) {
    const TZ = 'Europe/Brussels';
    const $ = s => document.querySelector(s);
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fmt = (v, d = 0) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const params = new URLSearchParams(location.search);
    const PREVIEW = /^\d+$/.test(params.get('preview') || '') ? +params.get('preview') : 0; // ?preview=3 plays day 3 without saving
    const S = {
      get(k, d) { if (PREVIEW) return d; try { const v = localStorage.getItem(o.key + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
      set(k, v) { if (PREVIEW) return; try { localStorage.setItem(o.key + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
    };
    const ymd = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
    const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
    function msToMidnight() {
      const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach(x => { p[x.type] = +x.value; });
      return 864e5 - ((p.hour * 60 + p.minute) * 60 + p.second) * 1000;
    }
    const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    // seeded random numbers, the same for everyone on a given day
    const seeded = seed => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

    let toastT;
    const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); };
    function flash(color) {
      if (calm) return;
      const f = document.createElement('div'); f.className = 'flash'; if (color) f.style.background = color; document.body.appendChild(f);
      f.animate([{ opacity: 0.22 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).addEventListener('finish', () => f.remove());
    }
    function shake(el) { if (calm || !el) return; el.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,2px)' }, { transform: 'translate(5px,-2px)' }, { transform: 'translate(-3px,1px)' }, { transform: 'translate(0,0)' }], { duration: 340 }); }
    function fly(text, color) {
      if (calm) return;
      const g = $('.strip'); if (!g) return; const t = document.createElement('div'); t.className = 'fly'; t.textContent = text; if (color) t.style.color = color; g.appendChild(t);
      t.animate([{ transform: 'translateY(30px) scale(.6)', opacity: 0 }, { transform: 'translateY(0) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-26px)', opacity: 0 }], { duration: 1200, easing: 'ease-out', fill: 'forwards' }).addEventListener('finish', () => t.remove());
    }
    function confetti() {
      const fx = $('#fx'); if (calm || !fx || !fx.animate) return;
      const cols = ['#ffd23f', '#ff3b3b', '#3ee08b', '#fff', getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#b77bff'], w = innerWidth;
      for (let k = 0; k < 60; k++) {
        const c = document.createElement('i'); c.style.background = cols[k % 5]; c.style.left = (w / 2) + 'px'; c.style.top = '30%'; fx.appendChild(c);
        const ang = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
        c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d * 0.6 + 260}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
          { duration: 1400 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).addEventListener('finish', () => c.remove());
      }
    }
    function countUp(el, to, ms = 900) {
      if (calm) { el.textContent = fmt(to); return; }
      const t0 = performance.now(); const step = now => { const q = Math.min(1, (now - t0) / ms); el.textContent = fmt(to * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
    }

    // ---------- dialogs ----------
    const pauseHooks = [];
    const open = d => { pauseHooks.forEach(f => f(true)); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); };
    document.querySelectorAll('dialog').forEach(d => {
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close ? d.close() : d.removeAttribute('open'); });
      d.addEventListener('close', () => pauseHooks.forEach(f => f(false)));
    });

    // ---------- stats ----------
    const blank = () => ({ played: 0, perfect: 0, streak: 0, best: 0, last: 0, sum: 0, top: 0 });
    const K = { $, esc, fmt, calm, PREVIEW, S, ymd, hms, msToMidnight, seeded, toast, flash, shake, fly, confetti, countUp, open, onPause: f => pauseHooks.push(f), n: 0 };
    K.record = (score, perfect, label) => {
      if (PREVIEW) return;
      const t = Object.assign(blank(), S.get('stats', {}));
      if (t.last === K.n) return;
      t.streak = t.last === K.n - 1 ? t.streak + 1 : 1; t.best = Math.max(t.best, t.streak);
      t.played++; t.sum += score; t.top = Math.max(t.top, score); if (perfect) t.perfect++; t.last = K.n;
      S.set('stats', t);
      S.set('today', { date: ymd(new Date()), n: K.n, done: true, score: label || fmt(score) + ' pts' });
    };
    K.statsHTML = perfectLabel => {
      const t = Object.assign(blank(), S.get('stats', {}));
      const streak = t.last >= K.n - 1 ? t.streak : 0;
      return `<div class="stats"><div class="stat"><b>${t.played}</b><span>Played</span></div><div class="stat"><b>${streak}</b><span>Day streak</span></div>
        <div class="stat"><b>${t.best}</b><span>Best streak</span></div><div class="stat"><b>${t.perfect}</b><span>${perfectLabel}</span></div></div>
        ${t.played && !o.noPts ? `<p class="next" style="margin-top:0">Average <b>${fmt(t.sum / t.played)}</b> pts · best <b>${fmt(t.top)}</b> of ${fmt(o.max)}</p>` : ''}`;
    };
    K.share = async text => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text); toast('Result copied. Paste it anywhere!'); } catch (e) { toast("Couldn't copy here. Take a screenshot instead!"); }
    };
    K.site = () => o.site || location.host + location.pathname;
    let cdT;
    K.countdown = () => {
      clearInterval(cdT);
      cdT = setInterval(() => { const ms = msToMidnight(), c = $('#cd'); if (c) c.textContent = hms(ms); if (ms < 1000 && !PREVIEW && !o.replay) setTimeout(() => location.reload(), 1500); }, 1000);
      return `<p class="next">Next ${esc(o.unit || 'puzzle')} in <b id="cd">${hms(msToMidnight())}</b></p>`;
    };
    K.finButtons = (otherHref, otherName) => `${o.replay ? `<div class="row" style="margin-bottom:10px"><button class="btn acc grow" id="again">Play again</button><button class="btn ghost" id="other">Another day</button></div>` : ''}
      <div class="row"><button class="btn yel grow" id="share">Share result</button><a class="btn ghost" href="${otherHref}">Play ${esc(otherName)}</a></div>`;
    K.bindFin = (shareText, restart) => {
      $('#share').addEventListener('click', () => K.share(shareText()));
      if (o.replay) { $('#again').addEventListener('click', () => restart(K.n)); $('#other').addEventListener('click', () => restart(K.n % K.D.days.length + 1)); }
    };
    K.start = cb => {
      $('#helpBtn').addEventListener('click', () => open($('#help')));
      $('#statsBtn').addEventListener('click', () => { $('#statsBody').innerHTML = K.statsHTML(o.perfect || 'Perfect days'); open($('#statsD')); });
      fetch(o.data, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(D => {
        K.D = D;
        const live = dayNum(ymd(new Date())) - dayNum(D.start) + 1;
        K.n = PREVIEW || Math.max(1, live);
        $('#no').textContent = (PREVIEW ? 'Preview ' : '') + '#' + K.n;
        cb(D.days[(K.n - 1) % D.days.length], D);
        if (!S.get('seen', false) && !PREVIEW) { S.set('seen', true); open($('#help')); }
      }).catch(e => {
        console.error(e);
        $('#card').innerHTML = '<div class="loading">We couldn\'t load today\'s game. Check your connection and <a href="">try again</a>.</div>';
      });
    };
    K.dayOf = n => K.D.days[(n - 1) % K.D.days.length];
    return K;
  };
})();
