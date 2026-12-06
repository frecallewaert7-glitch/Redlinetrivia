// Packs generated mate-in-2 puzzles (from dev/build/chessgen.js runs) into data/chess.json, dropping duplicates.
// node dev/build/chesspack.js /tmp/chessA.json /tmp/chessB.json
const fs = require('fs'), path = require('path');
const all = process.argv.slice(2).flatMap(f => JSON.parse(fs.readFileSync(f)));
const seen = new Set(), days = [];
for (const p of all) { const k = p.fen.split(' ')[0]; if (seen.has(k)) continue; seen.add(k); days.push({ fen: p.fen, legal0: p.legal0, key: p.key, keySan: p.keySan, reply: p.reply, replySan: p.replySan, fen1: p.fen1, legal1: p.legal1, mates: p.mates, mateSan: p.mateSan }); }
fs.writeFileSync(path.join(__dirname, '../../data/chess.json'), JSON.stringify({ about: 'Daily chess: White to move, mate in 2. Generated and verified by dev/build/chessgen.js (one key move only, no mate in 1, quiet key, 3+ Black replies). Puzzle n is played on day n from start.', start: '2026-12-07', days }));
console.log('chess:', days.length, 'puzzles');
