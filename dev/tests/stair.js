// Staircase data check: node dev/tests/stair.js
const fs = require('fs'), path = require('path');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/staircase.json'), 'utf8'));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
let bad = 0; const err = m => { bad++; console.log('✗ ' + m); };
if (!/^\d{4}-\d\d-\d\d$/.test(D.start)) err('start date');
const seenQ = new Map();
D.puzzles.forEach((p, i) => {
  const n = i + 1;
  if (p.length !== 8) err(`#${n}: ${p.length} steps`);
  if (p.filter(s => s.hard).length !== 2) err(`#${n}: ${p.filter(s => s.hard).length} hard steps`);
  p.forEach((s, j) => {
    const k = j + 1, all = [...s.a, ...(s.x || [])].map(norm);
    if (!s.q || !s.src || !s.a.length) err(`#${n}.${k}: missing field`);
    if (s.a.length > 10) err(`#${n}.${k}: ${s.a.length} answers`);
    all.forEach((a, x) => { if (a.length !== k) err(`#${n}.${k}: "${[...s.a, ...(s.x || [])][x]}" has ${a.length} boxes`); });
    if (new Set(all).size !== all.length) err(`#${n}.${k}: duplicate answer`);
    if (/[()\[\]]/.test(s.q)) err(`#${n}.${k}: brackets in question`);
    if (seenQ.has(s.q)) err(`#${n}.${k}: same question as #${seenQ.get(s.q)}`); seenQ.set(s.q, `${n}.${k}`);
  });
});
console.log(bad ? `${bad} problem(s)` : `ALL OK: ${D.puzzles.length} puzzles, ${D.puzzles.length * 8} steps, start ${D.start}`);
process.exit(bad ? 1 : 0);
