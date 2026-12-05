/* Data check for Pit Board, Radar Trap, Time Trial and Pole Position.
   node dev/tests/modes.js  → prints problems, exits 1 if any. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const L = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f + '.json')));
const bad = []; const err = (m, d, x) => bad.push(`${m} #${d + 1}: ${x}`);
const brackets = s => /[()[\]]/.test(s);

const pit = L('pitboard'), seenP = new Set();
pit.days.forEach((day, d) => {
  if (day.length !== 3) err('pit', d, 'needs 3 boards');
  const th = new Set();
  day.forEach(q => {
    const key = q.s + '|' + q.q; if (seenP.has(key)) err('pit', d, 'repeat ' + key); seenP.add(key);
    if (th.has(q.c)) err('pit', d, 'theme twice ' + q.c); th.add(q.c);
    if (!(q.a >= q.lo && q.a <= q.hi)) err('pit', d, `answer ${q.a} outside ${q.lo}–${q.hi} (${q.s})`);
    if (!(q.tol >= 0) || q.tol > (q.hi - q.lo) / 4) err('pit', d, 'tolerance ' + q.tol + ' ' + q.s);
    if (q.s.length > 60 || brackets(q.q)) err('pit', d, 'text ' + q.s);
    if (q.yr && (q.a > 2026 || q.hi > 2026)) err('pit', d, 'future year ' + q.s);
  });
});

const tt = L('timetrial'), seenT = new Set();
tt.days.forEach((day, d) => {
  if (day.e.length !== 6) err('time', d, 'needs 6 events');
  const ys = day.e.map(e => e.y);
  for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] < 2) err('time', d, 'events too close ' + ys[i - 1] + '/' + ys[i]);
  day.e.forEach(e => {
    const key = e.l + '|' + e.y; if (seenT.has(key)) err('time', d, 'repeat ' + key); seenT.add(key);
    if (e.y < day.lo || e.y > day.hi) err('time', d, 'outside window ' + e.l);
    if (e.l.length > 70 || e.k.length > 46) err('time', d, 'too long ' + e.l);
  });
  if (new Set(day.e.map(e => e.c)).size < 3) err('time', d, 'fewer than 3 themes');
});

const po = L('pole'), lastGrid = {};
po.days.forEach((day, d) => {
  if (day.length !== 3) err('pole', d, 'needs 3 grids');
  if (new Set(day.map(g => g.c)).size !== 3) err('pole', d, 'theme twice');
  day.forEach(g => {
    if (g.items.length !== 5) err('pole', d, 'needs 5 items');
    for (let i = 1; i < 5; i++) if (!(g.items[i - 1].v > g.items[i].v)) err('pole', d, `not strictly biggest first: ${g.items[i - 1].n} / ${g.items[i].n}`);
    if (new Set(g.items.map(x => x.n)).size !== 5) err('pole', d, 'duplicate item');
    g.items.forEach(x => { if (brackets(x.n)) err('pole', d, 'brackets ' + x.n); const k = g.w + g.k + x.n; if (lastGrid[k] != null && d - lastGrid[k] < 40) err('pole', d, 'item back too soon ' + x.n); lastGrid[k] = d; });
  });
});

const ra = L('radar'), map = L('worldmap'), seenR = new Set();
ra.days.forEach((day, d) => {
  if (day.length !== 5) err('radar', d, 'needs 5 targets');
  day.forEach(t => {
    if (seenR.has(t.p)) err('radar', d, 'repeat ' + t.p); seenR.add(t.p);
    if (!(t.lat < map.N && t.lat > map.S && t.lon >= -180 && t.lon <= 180)) err('radar', d, 'off the map ' + t.p);
    if (!(t.pad >= 0 && t.pad < 1300)) err('radar', d, 'pad ' + t.p);
  });
});
console.log(`pitboard ${pit.days.length} days · timetrial ${tt.days.length} · pole ${po.days.length} · radar ${ra.days.length} · start ${pit.start}`);
if (bad.length) { console.log(bad.length + ' problems'); bad.slice(0, 40).forEach(b => console.log(' - ' + b)); process.exit(1); } else console.log('0 problems');
