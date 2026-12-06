// Builds the owner's answer list (qa.json for the private "every question and answer" page) for all seven modes,
// by calendar date. Run export_bp.js first: node dev/tests/export_bp.js 8 168 /tmp/bp.json; then node dev/tests/export_qa.js /tmp/bp.json out.json
const fs = require('fs'), path = require('path'); const R = path.resolve(__dirname, '../..') + '/data/';
const L = f => JSON.parse(fs.readFileSync(R + f + '.json'));
const FROM = '2026-12-06', TO = '2027-05-15';
const dn = s => Date.UTC(...s.split('-').map((x, i) => +x - (i === 1 ? 1 : 0))) / 864e5;
const dates = []; for (let d = dn(FROM); d <= dn(TO); d++) dates.push(new Date(d * 864e5).toISOString().slice(0, 10));
const nf = (v, d = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d });
const per = (data, fn) => dates.flatMap(date => { const n = dn(date) - dn(data.start) + 1; if (n < 1) return []; const list = data.days || data.puzzles; const k = (n - 1) % list.length; return fn(list[k], date, n, n > list.length ? 'repeat of #' + (k + 1) : ''); });
const modes = [];
const bp = JSON.parse(fs.readFileSync(process.argv[2] || '/tmp/bp.json'));
modes.push({ key: 'bp', name: 'Brake Point', c: '#ff3b3b', diff: 'Hard', cols: ['Date', 'Day', 'Lap', 'Question', 'Valid answers', 'Closest to the limit'], ans: 5, rows: bp.map(r => [r[1], r[0], r[2], r[3], r[4], r[5]]) });
const st = L('staircase');
modes.push({ key: 'st', name: 'Staircase', c: '#ffd23f', diff: 'Medium', cols: ['Date', 'Puzzle', 'Step', 'Question', 'Answers that fit', 'Note'], ans: 4, rows: per(st, (p, date, n, rep) => p.map((s, i) => [date, n, i + 1, s.q, s.a.join(', ') + (s.hard ? ' (hard step)' : ''), rep])) });
const rf = L('redflag');
modes.push({ key: 'rf', name: 'Red Flag', c: '#b77bff', diff: 'Easy', cols: ['Date', 'Day', 'Round', 'Theme', 'True statements', 'FAKE (and the truth)', 'Note'], ans: 5, rows: per(rf, (p, date, n, rep) => p.map((r, i) => [date, n, i + 1, r.c, r.t.join('\n'), r.f + '\n→ ' + r.fix, rep])) });
const pb = L('pitboard');
modes.push({ key: 'pb', name: 'Pit Board', c: '#ff8a1f', diff: 'Medium', cols: ['Date', 'Day', '#', 'Theme', 'Subject', 'Question', 'Answer', 'Counts if within', 'Source'], ans: 6, src: 8, rows: per(pb, (x, date, n) => x.map((q, j) => [date, n, j + 1, q.c, q.s + ' (' + q.sub + ')', q.q, (q.yr ? String(q.a) : nf(q.a, q.dec ? 2 : 0)) + (q.u ? ' ' + q.u : ''), q.tol === 0 ? 'exact' : (q.yr ? q.tol + ' years' : nf(q.tol, q.dec ? 1 : 0) + (q.u ? ' ' + q.u : '')), q.src])) });
const ra = L('radar'), KIND = { country: 'Country or state', capital: 'Capital', city: 'City', place: 'Landmark' };
modes.push({ key: 'rt', name: 'Radar Trap', c: '#2de2c2', diff: 'Medium', cols: ['Date', 'Day', '#', 'Theme', 'Kind', 'Prompt', 'Answer', 'Lat, lon'], ans: 6, rows: per(ra, (x, date, n) => x.map((t, j) => [date, n, j + 1, t.c, KIND[t.k], 'Find ' + t.p, t.a, t.lat.toFixed(2) + ', ' + t.lon.toFixed(2)])) });
const tt = L('timetrial');
modes.push({ key: 'tt', name: 'Time Trial', c: '#4aa8ff', diff: 'Hard', cols: ['Date', 'Day', '#', 'Timeline', 'Theme', 'Event', 'Card label', 'Year', 'Source'], ans: 7, src: 8, rows: per(tt, (x, date, n) => x.e.map((e, j) => [date, n, j + 1, x.t + ' (' + x.lo + '–' + x.hi + ')', e.c, e.l, e.k, e.y, e.src])) });
const po = L('pole');
modes.push({ key: 'pp', name: 'Pole Position', c: '#a6e22e', diff: 'Medium', cols: ['Date', 'Day', 'Grid', 'Theme', 'Grid', 'Correct order (biggest first)', 'Source'], ans: 5, src: 6, rows: per(po, (x, date, n) => x.map((g, j) => [date, n, j + 1, g.c, g.w + ' · ' + g.k, g.items.map((t, k) => (k + 1) + '. ' + t.n + (t.d ? ' (' + t.d + ')' : '') + ' — ' + t.s).join('\n'), g.src])) });
const ch = L('chess');
modes.push({ key: 'ch', name: 'Chess', c: '#c9a227', diff: 'Medium', cols: ['Date', 'Day', '#', 'Position (FEN)', 'Key move', 'Full solution'], ans: 5, rows: per(ch, (x, date, n, rep) => [[date, n, 1, x.fen.split(' ')[0], x.keySan, `1. ${x.keySan} ${x.replySan} 2. ${x.mateSan.join(' or ')}` + (rep ? ' · ' + rep : '')]]) });
const su = L('sudoku');
modes.push({ key: 'su', name: 'Sudoku', c: '#ff6fb5', diff: 'Medium', cols: ['Date', 'Day', '#', 'Givens', 'Solution, row by row'], ans: 4, rows: per(su, (x, date, n) => [[date, n, 1, x.p.replace(/0/g, '').length, x.s.match(/.{9}/g).join('\n')]]) });
const out = { from: FROM, to: TO, made: new Date().toISOString().slice(0, 10), notes: {
  bp: 'Brake Point days 3–10 are frozen; later days come from the current engine and match the site once it is deployed with this engine.',
  st: `${st.puzzles.length} unique puzzles from ${st.start}; after #${st.puzzles.length} they repeat (marked).`,
  rf: `${rf.puzzles.length} unique days from ${rf.start}; after that they repeat (marked).`, ch: `${ch.days.length} puzzles from ${ch.start}, each checked: one winning first move, forced mate in 2.`, su: `${su.days.length} puzzles from ${su.start}, each with exactly one solution, solvable with logic.`,
  new: 'Pit Board, Radar Trap, Time Trial and Pole Position: 160 unique days from ' + pb.start + '.' }, modes };
fs.writeFileSync(process.argv[3] || '/tmp/qa.json', JSON.stringify(out));
console.log(modes.map(m => m.name + ' ' + m.rows.length).join(' · '), (fs.statSync(process.argv[3] || '/tmp/qa.json').size / 1024 | 0) + ' KB');
