/* Daily sudoku builder: 160 medium puzzles (data/sudoku.json). Every puzzle has exactly one solution and can be solved
   with logic alone (naked and hidden singles), with 28 to 32 givens. Run: node dev/build/sudoku.js [days] */
'use strict';
const fs = require('fs'), path = require('path');
const DAYS = +process.argv[2] || 160;
let s = 4242 >>> 0; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ROW = i => Math.floor(i / 9), COL = i => i % 9, BOX = i => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);
const PEERS = Array.from({ length: 81 }, (_, i) => [...new Set(Array.from({ length: 81 }, (_, j) => j).filter(j => j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))))]);
const UNITS = [...Array(9)].flatMap((_, k) => [Array.from({ length: 9 }, (_, j) => k * 9 + j), Array.from({ length: 9 }, (_, j) => j * 9 + k), Array.from({ length: 9 }, (_, j) => (Math.floor(k / 3) * 3 + Math.floor(j / 3)) * 9 + (k % 3) * 3 + (j % 3))]);
const cands = (g, i) => { const used = new Set(PEERS[i].map(j => g[j])); return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => !used.has(v)); };
function fill(g) { const i = g.indexOf(0); if (i < 0) return true; for (const v of shuffle(cands(g, i))) { g[i] = v; if (fill(g)) return true; } g[i] = 0; return false; }
function count(g, lim = 2) { const i = g.indexOf(0); if (i < 0) return 1; let n = 0; for (const v of cands(g, i)) { g[i] = v; n += count(g, lim - n); if (n >= lim) break; } g[i] = 0; return n; }
function logicSolve(g0) { // singles only
  const g = g0.slice();
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < 81; i++) if (!g[i]) { const c = cands(g, i); if (c.length === 1) { g[i] = c[0]; changed = true; } }
    for (const u of UNITS) for (let v = 1; v <= 9; v++) { if (u.some(i => g[i] === v)) continue; const spots = u.filter(i => !g[i] && cands(g, i).includes(v)); if (spots.length === 1) { g[spots[0]] = v; changed = true; } }
  }
  return g.every(Boolean);
}
const out = [];
while (out.length < DAYS) {
  const sol = Array(81).fill(0); fill(sol);
  const g = sol.slice();
  for (const i of shuffle([...Array(81).keys()])) {
    const keep = g[i]; g[i] = 0;
    if (count(g.slice()) !== 1 || !logicSolve(g)) g[i] = keep;
    if (g.filter(Boolean).length <= 28) break;
  }
  const givens = g.filter(Boolean).length; if (givens > 32) continue;
  out.push({ p: g.join(''), s: sol.join('') });
}
const START = '2026-12-07';
fs.writeFileSync(path.join(__dirname, '../../data/sudoku.json'), JSON.stringify({ about: 'Daily sudoku. Puzzle n is played on day n counted from start (Belgian time). p = puzzle (0 = empty), s = solution. Each has one solution and needs logic only.', start: START, days: out }));
console.log('sudoku:', out.length, 'puzzles, givens', Math.min(...out.map(x => x.p.replace(/0/g, '').length)), '-', Math.max(...out.map(x => x.p.replace(/0/g, '').length)));
