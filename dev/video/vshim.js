// Virtual clock for frame-exact recording (injected into every frame before the page's own scripts).
// Time only moves when the recorder calls window.__vstep(ms): timers, requestAnimationFrame, Date, performance.now,
// CSS animations and transitions, Web Animations and smooth scrolling all follow it, so frames are evenly spaced
// however long a screenshot takes. ?vdoff=N moves the date N days forward (to show a future day).
(() => {
  if (window.__vstep) return;
  const RD = Date, T0 = RD.now(), q = new URLSearchParams(location.search);
  const OFF = (+q.get('vdoff') || 0) * 864e5;
  let vt = 0;
  class D extends RD { constructor(...a) { if (!a.length) super(T0 + OFF + vt); else super(...a); } static now() { return T0 + OFF + vt; } }
  D.UTC = RD.UTC; D.parse = RD.parse; window.Date = D;
  performance.now = () => 5000 + vt;
  const timers = new Map(); let tid = 1;
  window.setTimeout = (fn, ms, ...a) => { const id = tid++; timers.set(id, { t: vt + Math.max(0, +ms || 0), fn, a, rep: 0 }); return id; };
  window.setInterval = (fn, ms, ...a) => { const r = Math.max(4, +ms || 0), id = tid++; timers.set(id, { t: vt + r, fn, a, rep: r }); return id; };
  window.clearTimeout = window.clearInterval = id => { timers.delete(id); };
  let rafs = new Map(), rid = 1;
  window.requestAnimationFrame = fn => { const id = rid++; rafs.set(id, fn); return id; };
  window.cancelAnimationFrame = id => { rafs.delete(id); };
  window.requestIdleCallback = fn => window.setTimeout(() => fn({ didTimeout: false, timeRemaining: () => 10 }), 1);
  window.cancelIdleCallback = id => window.clearTimeout(id);

  // smooth scrolling on the virtual clock
  let scr = null;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const oTo = window.scrollTo.bind(window), oSIV = Element.prototype.scrollIntoView;
  const smoothTo = y => { const max = document.documentElement.scrollHeight - innerHeight; y = Math.max(0, Math.min(max, y)); scr = { y0: scrollY, y1: y, t0: vt, d: Math.min(650, 260 + Math.abs(y - scrollY) * 0.6) }; };
  window.scrollTo = window.scroll = function (a, b) {
    if (a && typeof a === 'object' && a.behavior === 'smooth') return smoothTo(a.top ?? scrollY);
    scr = null; return typeof a === 'object' ? oTo(a) : oTo(a, b);
  };
  Element.prototype.scrollIntoView = function (o) {
    if (o && typeof o === 'object' && o.behavior === 'smooth') {
      const r = this.getBoundingClientRect(), b = o.block || 'start';
      const y = scrollY + r.top - (b === 'center' ? (innerHeight - r.height) / 2 : b === 'end' ? innerHeight - r.height : b === 'nearest' ? (r.top < 0 ? 0 : r.bottom > innerHeight ? innerHeight - r.height : r.top) : 0);
      return smoothTo(y);
    }
    return oSIV.call(this, o);
  };
  window.__vscroll = (y, d) => { smoothTo(y); if (d) scr.d = d; };

  const seen = new WeakMap();
  const syncAnims = () => {
    for (const a of document.getAnimations()) {
      let s = seen.get(a);
      if (!s) { s = { t0: vt }; seen.set(a, s); try { a.pause(); } catch (e) {} }
      if (s.done) continue;
      const el = (vt - s.t0) * (a.playbackRate || 1);
      let end = Infinity; try { end = a.effect.getComputedTiming().endTime; } catch (e) {}
      if (isFinite(end) && el >= end) { s.done = true; try { a.finish(); } catch (e) {} }
      else try { a.currentTime = el; } catch (e) {}
    }
  };
  window.__vt = () => vt;
  window.__vstep = dt => {
    const end = vt + dt;
    for (let guard = 0; guard < 5000; guard++) {
      let id = 0, tt = null;
      for (const [i, t] of timers) if (t.t <= end && (!tt || t.t < tt.t)) { id = i; tt = t; }
      if (!tt) break;
      vt = Math.max(vt, tt.t);
      if (tt.rep) tt.t += tt.rep; else timers.delete(id);
      try { typeof tt.fn === 'function' ? tt.fn(...tt.a) : (0, eval)(tt.fn); } catch (e) { console.error(e); }
    }
    vt = end;
    const cur = rafs; rafs = new Map();
    for (const fn of cur.values()) try { fn(5000 + vt); } catch (e) { console.error(e); }
    if (scr) { const k = Math.min(1, (vt - scr.t0) / scr.d); oTo(0, scr.y0 + (scr.y1 - scr.y0) * ease(k)); if (k >= 1) scr = null; }
    syncAnims();
  };

  if (!/director/.test(location.pathname)) {
    // game frames: a touch dot where the "finger" taps, no blinking caret (it blinks on real time)
    const add = () => {
      if (document.getElementById('__tapl')) return;
      const st = document.createElement('style');
      st.textContent = '#__tapl{position:fixed;inset:0;pointer-events:none;z-index:2147483647}#__tapl i{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:rgba(255,255,255,.5);box-shadow:0 0 0 3px rgba(255,255,255,.85),0 2px 10px rgba(0,0,0,.35);animation:__tp .5s ease-out forwards}@keyframes __tp{0%{transform:scale(.45);opacity:1}70%{opacity:.75}100%{transform:scale(1.25);opacity:0}}*{caret-color:transparent!important}';
      document.head.appendChild(st);
      const l = document.createElement('div'); l.id = '__tapl'; document.body.appendChild(l);
      addEventListener('pointerdown', e => { if (!e.isTrusted) return; const i = document.createElement('i'); i.style.left = e.clientX + 'px'; i.style.top = e.clientY + 'px'; l.appendChild(i); setTimeout(() => i.remove(), 600); }, true);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
  }
})();
