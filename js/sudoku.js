/* Daily Sudoku: one medium puzzle a day (data/sudoku.json). Progress, notes and the clock are saved in this browser
   (prefix rlsudoku1:). Clashes with a peer show in red; the puzzle is done when the grid matches the solution. */
(function () {
  'use strict';
  const CFG = window.SU_CONFIG || {};
  const K = RLKit({ key: 'rlsudoku1:', data: 'data/sudoku.json', site: CFG.SITE_URL, max: 1, unit: 'sudoku', perfect: 'No-notes solves', noPts: true, replay: CFG.REPLAY });
  const { $, esc, calm } = K;
  const card = $('#card');
  let P, st, sel = -1, tick = 0, paused = false;
  const ROW = i => Math.floor(i / 9), COL = i => i % 9, BOX = i => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);
  const peer = (a, b) => a !== b && (ROW(a) === ROW(b) || COL(a) === COL(b) || BOX(a) === BOX(b));
  const save = () => K.S.set('p' + K.n, st);
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  K.onPause(on => { paused = on; });

  function render() {
    const g = st.g, given = i => P.p[i] !== '0';
    const v = sel >= 0 ? g[sel] : 0;
    card.innerHTML = `
      <div class="chips"><span class="chip">Sudoku #${K.n}</span><span class="chip k">Medium</span><span class="chip">One solution · no guessing</span></div>
      <div class="sgrid" id="grid" role="grid" aria-label="Sudoku grid">${g.map((x, i) => {
        const bad = x && g.some((y, j) => y === x && peer(i, j));
        const cls = ['cell', given(i) ? 'g' : '', ROW(i) === 2 || ROW(i) === 5 ? 'r3' : '', COL(i) === 2 || COL(i) === 5 ? 'c3' : '', i === sel ? 'sel' : sel >= 0 && peer(i, sel) ? 'peer' : '', v && x === v && i !== sel ? 'same' : '', bad && !given(i) ? 'bad' : ''].filter(Boolean).join(' ');
        const notes = !x && st.notes[i] && st.notes[i].length ? `<span class="notes">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<i>${st.notes[i].includes(n) ? n : ''}</i>`).join('')}</span>` : '';
        return `<button class="${cls}" data-i="${i}" aria-label="Row ${ROW(i) + 1} column ${COL(i) + 1}${x ? ': ' + x : ''}">${x || ''}${notes}</button>`;
      }).join('')}</div>
      <div class="pad" id="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}" class="${g.filter(x => x === n).length >= 9 ? 'done' : ''}">${n}</button>`).join('')}</div>
      <div class="tools"><button class="btn ghost${st.noteMode ? ' on' : ''}" id="notesB">Notes ${st.noteMode ? 'on' : 'off'}</button><button class="btn ghost" id="eraseB">Erase</button><button class="btn ghost" id="undoB">Undo</button></div>
      <p class="hint">Tap a cell, then a number. Red means it clashes with another number.</p>`;
    $('#left').innerHTML = `${g.filter(x => !x).length}<small>cells left</small>`;
    card.querySelectorAll('.cell').forEach(b => b.addEventListener('click', () => { sel = +b.dataset.i; render(); }));
    card.querySelectorAll('#pad button').forEach(b => b.addEventListener('click', () => input(+b.dataset.n)));
    $('#notesB').addEventListener('click', () => { st.noteMode = !st.noteMode; save(); render(); });
    $('#eraseB').addEventListener('click', () => input(0));
    $('#undoB').addEventListener('click', undo);
  }
  function input(n) {
    if (sel < 0 || P.p[sel] !== '0' || st.done) return;
    st.hist.push([sel, st.g[sel], (st.notes[sel] || []).slice()]); if (st.hist.length > 200) st.hist.shift();
    if (st.noteMode && n) { const a = st.notes[sel] || []; st.notes[sel] = a.includes(n) ? a.filter(x => x !== n) : a.concat(n).sort(); st.usedNotes = true; }
    else { st.g[sel] = n; if (n) { st.notes[sel] = []; st.g.forEach((_, j) => { if (peer(sel, j) && st.notes[j]) st.notes[j] = st.notes[j].filter(x => x !== n); }); } }
    save(); render();
    if (st.g.join('') === P.s) finish();
  }
  function undo() { const h = st.hist.pop(); if (!h || st.done) return; st.g[h[0]] = h[1]; st.notes[h[0]] = h[2]; sel = h[0]; save(); render(); }
  document.addEventListener('keydown', e => {
    if (!st || st.done || document.querySelector('dialog[open]')) return;
    if (/^[1-9]$/.test(e.key)) { input(+e.key); e.preventDefault(); }
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { input(0); e.preventDefault(); }
    else if (e.key.startsWith('Arrow') && sel >= 0) { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key]; sel = (sel + d + 81) % 81; render(); e.preventDefault(); }
    else if (e.key === 'n' || e.key === 'N') { st.noteMode = !st.noteMode; save(); render(); }
  });
  function startClock() {
    clearInterval(tick);
    tick = setInterval(() => { if (paused || st.done || document.hidden) return; st.t += 1; if (st.t % 5 === 0) save(); $('#clock').textContent = mmss(st.t); }, 1000);
    $('#clock').textContent = mmss(st.t);
  }
  function finish() {
    st.done = true; clearInterval(tick); save();
    K.record(st.t, !st.usedNotes, mmss(st.t));
    K.confetti();
    done(true);
  }
  const shareText = () => `🧩 Redline Sudoku #${K.n} · solved in ${mmss(st.t)}${st.usedNotes ? '' : ' · no notes'}\n${K.site()}`;
  function done(fresh) {
    $('#clock').textContent = mmss(st.t); $('#left').innerHTML = `0<small>cells left</small>`;
    card.innerHTML = `<div class="fin">
      <div class="chips"><span class="chip">Sudoku #${K.n}${K.PREVIEW ? ' · preview' : ''}</span><span class="chip k">Medium</span></div>
      <h2>Solved!</h2>
      <div class="big"><span class="pts">${mmss(st.t)}</span><span class="of">your time${st.usedNotes ? '' : ', without notes'}</span></div>
      ${K.finButtons('/chess', 'the chess puzzle')}
      ${K.PREVIEW ? '<p class="next">Preview mode: nothing is saved.</p>' : K.statsHTML('No-notes solves')}
      ${K.countdown()}</div>`;
    if (fresh) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    K.bindFin(shareText, restart);
  }
  function restart(num) { K.n = num; P = K.dayOf(num); st = fresh(); save(); $('#no').textContent = '#' + num; sel = -1; render(); startClock(); }
  const fresh = () => ({ g: P.p.split('').map(Number), notes: {}, hist: [], t: 0, done: false, noteMode: false, usedNotes: false });
  K.start(day => {
    P = day; st = K.S.get('p' + K.n, null) || fresh();
    if (st.done) return done(false);
    render(); startClock();
  });
})();
