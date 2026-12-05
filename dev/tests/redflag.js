// Red Flag data check: 5 rounds a day, 2 true + 1 fake + fix + source, no repeats, no categories twice a day, lengths that fit a phone
const D = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/redflag.json'), 'utf8'));
const seen = new Map(); let bad = 0, n = 0;
const err = (d, r, m) => { bad++; console.log(`#${d + 1} round ${r + 1}: ${m}`); };
D.puzzles.forEach((day, d) => {
  if (day.length !== 5) err(d, 0, `has ${day.length} rounds`);
  const cats = day.map(r => r.c); if (new Set(cats).size !== cats.length) err(d, 0, 'category twice: ' + cats.join(', '));
  day.forEach((r, i) => {
    n++;
    if (!r.c || !r.f || !r.fix || !r.src || !Array.isArray(r.t) || r.t.length !== 2) err(d, i, 'missing field');
    [...(r.t || []), r.f].forEach(s => {
      if (s.length > 115) err(d, i, `too long (${s.length}): ${s}`);
      if (/[()\[\]]/.test(s)) err(d, i, 'brackets: ' + s);
      const k = s.toLowerCase().replace(/[^a-z0-9]/g, ''); if (seen.has(k)) err(d, i, 'repeat of ' + seen.get(k) + ': ' + s); seen.set(k, `#${d + 1}.${i + 1}`);
    });
  });
});
console.log(`${D.puzzles.length} days, ${n} rounds, ${bad} problems. Start ${D.start}, last day ${new Date(Date.parse(D.start) + (D.puzzles.length - 1) * 864e5).toISOString().slice(0, 10)}.`);
process.exit(bad ? 1 : 0);
