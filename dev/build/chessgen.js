// Mate-in-2 puzzle generator: random but natural-looking endgame positions, verified by full search.
// Keeps only puzzles where exactly one White first move forces mate in 2, there is no mate in 1,
// the key move is quiet (no check, no capture) and Black has at least 3 replies.
const { Chess } = require('chess.js');
const fs = require('fs');
const N = +process.argv[2] || 10, SEED = +process.argv[3] || 1, OUT = process.argv[4] || '/tmp/chess.json';
let s = SEED >>> 0; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = n => Math.floor(r() * n);
const SETS = [['Q', 'R'], ['Q', 'B'], ['Q', 'N'], ['R', 'R'], ['R', 'B', 'N'], ['Q', 'N', 'P'], ['R', 'N', 'P'], ['Q', 'B', 'P'], ['R', 'B', 'P', 'P'], ['Q', 'P', 'P'], ['R', 'R', 'P'], ['B', 'B', 'N'], ['Q', 'R', 'N']];
const BSETS = [[], ['p'], ['p', 'p'], ['p', 'p', 'p'], ['n'], ['b', 'p'], ['r'], ['p', 'n'], ['r', 'p', 'p'], ['b']];
function randomFen() {
  const bd = Array(64).fill(null), sq = (f, rk) => rk * 8 + f;
  const free = i => !bd[i];
  // black king near an edge most of the time
  let bk; if (r() < 0.75) { const edge = ri(4); const t = ri(8); bk = edge === 0 ? sq(t, 7) : edge === 1 ? sq(t, 6 + ri(2)) : edge === 2 ? sq(ri(2) ? 0 : 7, 3 + ri(5)) : sq(t, 7); } else bk = sq(ri(8), 3 + ri(5));
  bd[bk] = 'k';
  const near = (a, b) => Math.abs(a % 8 - b % 8) <= 1 && Math.abs((a >> 3) - (b >> 3)) <= 1;
  let wk; do { wk = ri(64); } while (!free(wk) || near(wk, bk)); bd[wk] = 'K';
  const place = (p, zone) => { for (let t = 0; t < 50; t++) { const i = zone ? zone() : ri(64); const rk = i >> 3; if (!free(i)) continue; if ((p === 'P' || p === 'p') && (rk === 0 || rk === 7)) continue; bd[i] = p; return true; } return false; };
  const nearBK = () => { const f = (bk % 8) + ri(5) - 2, rk = (bk >> 3) + ri(5) - 2; return f < 0 || f > 7 || rk < 0 || rk > 7 ? ri(64) : sq(f, rk); };
  for (const p of SETS[ri(SETS.length)]) place(p, r() < 0.5 ? nearBK : null);
  for (const p of BSETS[ri(BSETS.length)]) place(p, r() < 0.7 ? nearBK : null);
  let fen = '';
  for (let rk = 7; rk >= 0; rk--) { let e = 0; for (let f = 0; f < 8; f++) { const p = bd[sq(f, rk)]; if (!p) e++; else { if (e) fen += e; e = 0; fen += p; } } if (e) fen += e; if (rk) fen += '/'; }
  return fen + ' w - - 0 1';
}
const uci = m => m.from + m.to + (m.promotion || '');
function mateIn1(c) { for (const m of c.moves({ verbose: true })) { c.move(m); const mate = c.isCheckmate(); c.undo(); if (mate) return true; } return false; }
function solve(fen) {
  const c = new Chess(fen);
  if (c.inCheck() || c.isGameOver()) return null;
  // quick filter: Black's king must already be boxed in (at most 3 king moves if Black were to move)
  const bk = c.board().flat().find(x => x && x.type === 'k' && x.color === 'b');
  const fb = fen.replace(' w ', ' b '); let cb; try { cb = new Chess(fb); } catch (e) { return null; }
  if (cb.inCheck()) return null;
  if (cb.moves({ verbose: true }).filter(m => m.piece === 'k').length > 3) return null;
  if (mateIn1(c)) return null;
  const keys = [];
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    if (c.isGameOver()) { c.undo(); continue; }
    const replies = c.moves({ verbose: true }); let all = true;
    for (const b of replies) { c.move(b); const ok = mateIn1(c); c.undo(); if (!ok) { all = false; break; } }
    c.undo();
    if (all) { keys.push(m); if (keys.length > 1) return null; }
  }
  if (keys.length !== 1) return null;
  const k = keys[0]; if (k.captured || k.san.includes('+')) return null;
  c.move(k); const replies = c.moves({ verbose: true }); if (replies.length < 3) return null;
  // the reply Black plays in the app: the one that leaves White the fewest mates (the toughest defence)
  let best = null;
  for (const b of replies) { c.move(b); const mates = c.moves({ verbose: true }).filter(w => { c.move(w); const x = c.isCheckmate(); c.undo(); return x; }); const legal = c.moves({ verbose: true }).map(uci); const f1 = c.fen(); c.undo(); if (!best || mates.length < best.mates.length) best = { reply: uci(b), replySan: b.san, mates: mates.map(uci), mateSan: mates.map(w => w.san), legal1: legal, fen1: f1 }; }
  const c0 = new Chess(fen);
  return { fen, legal0: c0.moves({ verbose: true }).map(uci), key: uci(k), keySan: k.san, replies: replies.length, ...best };
}
const out = []; let tried = 0; const t0 = Date.now(); const seen = new Set();
while (out.length < N) {
  tried++; const fen = randomFen(); if (seen.has(fen)) continue; seen.add(fen);
  let c; try { c = new Chess(fen); } catch (e) { continue; }
  const p = solve(fen); if (p) { out.push(p); process.stderr.write(`#${out.length} after ${tried} tries, ${((Date.now() - t0) / 1000).toFixed(0)}s\n`); fs.writeFileSync(OUT, JSON.stringify(out)); }
}
fs.writeFileSync(OUT, JSON.stringify(out));
