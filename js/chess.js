/* Daily Chess: White to move, mate in 2 (data/chess.json, made by dev/build/chessgen.js).
   Each day stores the start position, White's legal moves, the one key move, Black's toughest reply, the position after it,
   White's legal moves there and the mating moves. So the page needs no chess engine. Storage prefix rlchess1:. */
(function () {
  'use strict';
  const CFG = window.CH_CONFIG || {};
  const K = RLKit({ key: 'rlchess1:', data: 'data/chess.json', site: CFG.SITE_URL, max: 1, unit: 'puzzle', perfect: 'First-try solves', noPts: true, replay: CFG.REPLAY });
  const { $, calm } = K;
  const card = $('#card');
  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  let P, st, board, sel = null, last = [], hintSq = null, busy = false;
  const save = () => K.S.set('p' + K.n, st);
  const sqName = i => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
  const sqIdx = s => (8 - +s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
  function parse(fen) { const b = Array(64).fill(null); let i = 0; for (const ch of fen.split(' ')[0]) { if (ch === '/') continue; if (/\d/.test(ch)) i += +ch; else b[i++] = ch; } return b; }
  function apply(b, m) { b = b.slice(); const f = sqIdx(m.slice(0, 2)), t = sqIdx(m.slice(2, 4)); let p = b[f]; if (m[4]) p = p === p.toUpperCase() ? m[4].toUpperCase() : m[4]; b[t] = p; b[f] = null; return b; }
  const legal = () => (st.stage === 0 ? P.legal0 : P.legal1);

  function draw(msg, cls) {
    const moves = sel != null ? legal().filter(m => m.startsWith(sqName(sel))) : [];
    const targets = new Set(moves.map(m => sqIdx(m.slice(2, 4))));
    card.innerHTML = `
      <div class="chips"><span class="chip">Puzzle #${K.n}</span><span class="chip k">Medium</span><span class="chip">${st.stage === 0 ? 'Move 1 of 2' : st.stage === 1 ? 'Move 2 of 2: checkmate!' : 'Solved'}</span></div>
      <div class="board${cls === 'no' && !calm ? ' wrong' : ''}" id="board" role="grid" aria-label="Chess board">${board.map((p, i) => {
        const light = (Math.floor(i / 8) + i % 8) % 2 === 0;
        const c = ['sq', light ? 'l' : 'd', i === sel ? 'sel' : '', last.includes(i) ? 'last' : '', i === hintSq ? 'hint' : ''].filter(Boolean).join(' ');
        const pc = p ? `<span class="pc ${p === p.toUpperCase() ? 'w' : 'b'}">${GLYPH[p.toLowerCase()]}︎</span>` : '';
        const mark = targets.has(i) ? (p ? '<span class="ring"></span>' : '<span class="dot"></span>') : '';
        const co = (i % 8 === 7 ? `<span class="co r" style="left:auto;right:3px">${8 - Math.floor(i / 8)}</span>` : '') + (i >= 56 ? `<span class="co f" style="right:auto;left:3px">${'abcdefgh'[i % 8]}</span>` : '');
        return `<button class="${c}" data-i="${i}" aria-label="${sqName(i)}${p ? ' ' + (p === p.toUpperCase() ? 'white ' : 'black ') + ({ k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' })[p.toLowerCase()] : ''}">${pc}${mark}${co}</button>`;
      }).join('')}</div>
      <p class="status ${cls || ''}" id="status">${msg || (st.stage === 0 ? 'White to move. Find mate in 2.' : 'Black answered. Now deliver checkmate!')}</p>
      ${st.stage < 2 ? `<div class="tools"><button class="btn ghost" id="hintB">Hint</button></div>` : ''}`;
    $('#tries').innerHTML = `${st.wrong}<small>wrong move${st.wrong === 1 ? '' : 's'}</small>`;
    card.querySelectorAll('.sq').forEach(el => el.addEventListener('click', () => tap(+el.dataset.i)));
    const hb = $('#hintB'); if (hb) hb.addEventListener('click', hint);
  }
  function tap(i) {
    if (busy || st.stage >= 2) return;
    const p = board[i];
    if (sel != null) {
      const opts = legal().filter(m => m.startsWith(sqName(sel) + sqName(i)));
      if (opts.length > 1) return promo(opts);
      if (opts.length === 1) return play(opts[0]);
    }
    sel = p && p === p.toUpperCase() && legal().some(m => m.startsWith(sqName(i))) ? i : null;
    draw();
  }
  function promo(opts) {
    const b = $('#board'); const box = document.createElement('div'); box.className = 'promo';
    box.innerHTML = `<div>${['q', 'r', 'b', 'n'].filter(x => opts.some(m => m[4] === x)).map(x => `<button data-p="${x}" aria-label="${({ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' })[x]}">${GLYPH[x]}︎</button>`).join('')}</div>`;
    b.appendChild(box);
    box.querySelectorAll('button').forEach(x => x.addEventListener('click', e => { e.stopPropagation(); play(opts.find(m => m[4] === x.dataset.p)); }));
  }
  function play(m) {
    sel = null; hintSq = null;
    const right = st.stage === 0 ? m === P.key : P.mates.includes(m);
    const before = board;
    board = apply(board, m); last = [sqIdx(m.slice(0, 2)), sqIdx(m.slice(2, 4))];
    if (!right) {
      st.wrong++; save(); draw(st.stage === 0 ? "That doesn't force mate in 2. Try again." : "That's not checkmate. Try again.", 'no');
      busy = true; setTimeout(() => { board = before; last = []; busy = false; draw(st.stage === 0 ? "That doesn't force mate in 2. Try again." : "That's not checkmate. Try again.", 'no'); }, calm ? 300 : 900);
      return;
    }
    if (st.stage === 0) {
      st.stage = 1; save(); draw('Good move! Black is thinking…', 'ok'); busy = true;
      setTimeout(() => { board = parse(P.fen1); last = [sqIdx(P.reply.slice(0, 2)), sqIdx(P.reply.slice(2, 4))]; busy = false; draw(`Black plays ${P.replySan}. Now deliver checkmate!`); }, calm ? 200 : 900);
    } else {
      st.stage = 2; st.mate = m; save(); draw('Checkmate!', 'ok'); finish(true);
    }
  }
  function hint() {
    if (st.stage === 0) hintSq = sqIdx(P.key.slice(0, 2)); else hintSq = sqIdx(P.mates[0].slice(0, 2));
    st.hints++; save(); draw(st.stage === 0 ? 'Hint: move the highlighted piece.' : 'Hint: this piece gives checkmate.');
  }
  const stars = () => (st.wrong === 0 && st.hints === 0 ? 3 : st.wrong + st.hints <= 2 ? 2 : 1);
  function finish(fresh) {
    if (fresh) { K.record(stars(), stars() === 3, '⭐'.repeat(stars())); K.confetti(); }
    card.insertAdjacentHTML('beforeend', `<div class="fin" style="margin-top:16px">
      <p class="moves">Solution: <b>1. ${P.keySan}</b> ${P.replySan} <b>2. ${P.mateSan.join(' or ')}</b></p>
      <div class="big" style="justify-content:center"><span class="pts">${'⭐'.repeat(stars())}</span><span class="of">${st.wrong ? st.wrong + ' wrong move' + (st.wrong === 1 ? '' : 's') : 'first try'}${st.hints ? ' · ' + st.hints + ' hint' + (st.hints === 1 ? '' : 's') : ''}</span></div>
      ${K.finButtons('/sudoku', 'Sudoku')}
      ${K.PREVIEW ? '<p class="next">Preview mode: nothing is saved.</p>' : K.statsHTML('First-try solves')}
      ${K.countdown()}</div>`);
    K.bindFin(() => `♞ Redline Chess #${K.n} · mate in 2 · ${'⭐'.repeat(stars())}${st.wrong ? '' : ' first try'}\n${K.site()}`, restart);
  }
  function restart(num) { K.n = num; P = K.dayOf(num); st = { stage: 0, wrong: 0, hints: 0 }; save(); $('#no').textContent = '#' + num; board = parse(P.fen); last = []; sel = null; hintSq = null; draw(); }
  K.start(day => {
    P = day; st = K.S.get('p' + K.n, null) || { stage: 0, wrong: 0, hints: 0 };
    if (st.stage === 0) board = parse(P.fen);
    else if (st.stage === 1) { board = parse(P.fen1); last = [sqIdx(P.reply.slice(0, 2)), sqIdx(P.reply.slice(2, 4))]; }
    else { board = apply(parse(P.fen1), st.mate); last = [sqIdx(st.mate.slice(0, 2)), sqIdx(st.mate.slice(2, 4))]; draw('Checkmate!', 'ok'); return finish(false); }
    draw();
  });
})();
