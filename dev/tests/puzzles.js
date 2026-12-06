// Data check for the daily chess and sudoku: node dev/tests/puzzles.js [path to a folder with chess.js installed]
// Chess: replays every puzzle with chess.js: no mate in 1, the key is the only move that forces mate in 2,
// the stored reply is legal, every stored mate is checkmate. Sudoku: valid solution, givens match, exactly one solution.
const fs = require('fs'), path = require('path');
const D = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../../data', f)));
let bad = 0; const err = m => { bad++; console.log('✗ ' + m); };
const su = D('sudoku.json');
const peers = i => { const r = Math.floor(i / 9), c = i % 9, b = Math.floor(r / 3) * 3 + Math.floor(c / 3); return [...Array(81).keys()].filter(j => j !== i && (Math.floor(j / 9) === r || j % 9 === c || Math.floor(Math.floor(j / 9) / 3) * 3 + Math.floor((j % 9) / 3) === b)); };
const P = [...Array(81).keys()].map(peers);
function count(g, lim) { const i = g.indexOf(0); if (i < 0) return 1; let n = 0; for (let v = 1; v <= 9; v++) { if (P[i].some(j => g[j] === v)) continue; g[i] = v; n += count(g, lim - n); if (n >= lim) break; } g[i] = 0; return n; }
su.days.forEach((d, k) => {
  const p = [...d.p].map(Number), s = [...d.s].map(Number);
  if (s.some((v, i) => !v || P[i].some(j => s[j] === v))) err(`sudoku #${k + 1}: solution breaks the rules`);
  if (p.some((v, i) => v && v !== s[i])) err(`sudoku #${k + 1}: a given differs from the solution`);
  if (count(p.slice(), 2) !== 1) err(`sudoku #${k + 1}: not exactly one solution`);
});
if (new Set(su.days.map(d => d.p)).size !== su.days.length) err('sudoku: repeated puzzle');
console.log(`sudoku: ${su.days.length} puzzles checked`);
const ch = D('chess.json');
let Chess; try { Chess = require(path.join(process.argv[2] || '/home/claude/scratch', 'node_modules/chess.js')).Chess; } catch (e) { console.log('chess: chess.js not found, skipped deep check'); }
if (Chess) {
  const mate1 = c => c.moves({ verbose: true }).some(m => { c.move(m); const x = c.isCheckmate(); c.undo(); return x; });
  ch.days.forEach((d, k) => {
    const c = new Chess(d.fen);
    if (mate1(c)) err(`chess #${k + 1}: has a mate in 1`);
    const keys = c.moves({ verbose: true }).filter(m => { c.move(m); if (c.isGameOver()) { c.undo(); return false; } const ok = c.moves({ verbose: true }).every(b => { c.move(b); const x = mate1(c); c.undo(); return x; }); c.undo(); return ok; });
    if (keys.length !== 1 || keys[0].from + keys[0].to + (keys[0].promotion || '') !== d.key) err(`chess #${k + 1}: key is not the one and only solution`);
    c.move({ from: d.key.slice(0, 2), to: d.key.slice(2, 4), promotion: d.key[4] });
    c.move({ from: d.reply.slice(0, 2), to: d.reply.slice(2, 4), promotion: d.reply[4] });
    if (c.fen() !== d.fen1) err(`chess #${k + 1}: stored position after the reply is wrong`);
    d.mates.forEach(m => { c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); if (!c.isCheckmate()) err(`chess #${k + 1}: ${m} is not mate`); c.undo(); });
    const legal = c.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')).sort().join(); if (legal !== d.legal1.slice().sort().join()) err(`chess #${k + 1}: stored legal moves differ`);
  });
  if (new Set(ch.days.map(d => d.fen)).size !== ch.days.length) err('chess: repeated puzzle');
  console.log(`chess: ${ch.days.length} puzzles checked`);
}
console.log(bad ? bad + ' problems' : '0 problems'); process.exit(bad ? 1 : 0);
