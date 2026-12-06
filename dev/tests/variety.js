/* Theme-variety audit for every mode (Dec 2026).
   For each mode, every question gets a "theme" key (the kind of question a player would notice repeating:
   Pokédex, chemical elements, Bond box office, F1 titles…). For each theme we list the days it appears on and
   report the shortest and typical gap. A theme that comes back faster than MIN_GAP days is flagged.
   Run: node dev/tests/variety.js [stairTypes.json]   (stairTypes = per-step question types written by stairs.js with STAIR_TYPES=path) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f + '.json')));
const MIN_GAP = +process.env.MIN_GAP || 4;
const FROM = { staircase: 3, redflag: 3 }; // days 1–2 are already played and can't change

function report(mode, days, keyFn, opts = {}) {
  const at = {};
  days.forEach((d, i) => { const seen = new Set(); d.forEach((x, j) => { const k = keyFn(x, i, j); if (!k || seen.has(k)) return; seen.add(k); (at[k] = at[k] || []).push(i + 1); }); });
  const from = FROM[mode] || 1;
  const rows = Object.entries(at).map(([k, ds]) => {
    const g = []; for (let i = 1; i < ds.length; i++) if (ds[i] >= from) g.push(ds[i] - ds[i - 1]);
    g.sort((a, b) => a - b);
    return { k, n: ds.length, min: g.length ? g[0] : null, med: g.length ? g[g.length >> 1] : null, fast: g.filter(x => x < (opts.min || MIN_GAP)).length, ds };
  }).sort((a, b) => b.n - a.n);
  const bad = rows.filter(r => r.fast);
  console.log(`\n=== ${mode}: ${days.length} days, ${rows.length} themes, ${bad.length} come back faster than ${opts.min || MIN_GAP} days`);
  console.log('most frequent: ' + rows.slice(0, opts.top || 12).map(r => `${r.k} ×${r.n} (min ${r.min}, median ${r.med})`).join(' · '));
  bad.slice(0, 40).forEach(r => console.log(`  FAST ${r.k}: ×${r.n}, min gap ${r.min}, median ${r.med}, ${r.fast} fast returns · days ${r.ds.join(',')}`));
  return { mode, themes: rows.length, bad };
}
const out = [];

// ---- Staircase: question family (same grouping the builder uses) ----
const stairTypes = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2])) : null;
if (stairTypes) {
  const FAM = t => ({ symbol: 'element', elemOf: 'element', atomic: 'element', dex: 'pokedex', dexName: 'pokedex', capOf: 'capital', countryOf: 'capital', cityCountry: 'whereis', placeCountry: 'whereis', landmark: 'whereis', 
    stateCap: 'usstate', capState: 'usstate', stateByCode: 'usstate', postal: 'usstate', nato1: 'nato', foodcountry: 'fromcountry', brandcountry: 'fromcountry', artistcountry: 'fromcountry', animalword2: 'animalword' }[t] || t);
  const ST = J('staircase').puzzles;
  out.push(report('staircase', ST.map((d, i) => d.map((s, j) => ({ ...s, t: stairTypes[i] && stairTypes[i][j] }))), s => s.t === 'hand' ? null : (['count', 'year', 'list'].includes(s.t) ? null : FAM(s.t))));
}

// ---- Red Flag: the kind of statement (template with the names taken out) ----
const RF = J('redflag').puzzles;
const tmpl = s => s.replace(/^The (Pixar|Bond|Disney) film .+? came out in \d+\./, 'The $1 film … came out in ….')
  .replace(/\d[\d,.]*/g, '#').replace(/^.*?( has more people than | is bigger than | is taller than | is higher than | has a taller drop than | river system is longer than | is wider than | sold more units than | has sold more copies than | made more money at the box office than | has more restaurants than | gets more visitors than | has more seats than | won more Formula 1 Grands Prix than | has won more Summer Olympic gold medals than | has more Nobel Prize winners than | has won more English league titles than | has scored more international goals than | lies higher above sea level than | have more children on average than | is denser than | has a longer coastline than |'s highest mountain is higher than ).*$/, '…$1…')
  .replace(/^(More people speak).*/, '$1 …');
out.push(report('redflag', RF.map(d => d.map(r => r)), r => { const k = tmpl(r.f); return k.startsWith('…') ? k : r.c + ': ' + r.src.replace(/^(Wikidata \/ )?Wikipedia: /, ''); }));
out.push(report('redflag (all 3 statements)', RF.map(d => d.flatMap(r => [...r.t, r.f])), s => { const k = tmpl(s); return k.startsWith('…') || k.startsWith('More') ? k : null; }, { min: 2 }));

// ---- Pit Board: what the board is about (sub line without the person, plus the question) ----
const PB = J('pitboard').days;
out.push(report('pitboard', PB, x => x.sub.replace(/ by .*$| \(.*\)$/, '').replace(/^(Song|Album|Film|Novel|Book)\b.*/, '$1') + ' · ' + x.q));

// ---- Time Trial: event kind ----
const TT = J('timetrial').days;
out.push(report('timetrial', TT.map(d => d.e), e => e.k.replace(/ \(.*\)$/, '')));
out.push(report('timetrial eras', TT.map(d => [d]), d => d.t, { min: 3 }));

// ---- Pole Position: what the grid ranks ----
const PO = J('pole').days;
out.push(report('pole', PO, g => g.w + ' · ' + g.k));

// ---- Radar Trap: kind of target ----
const RA = J('radar').days;
out.push(report('radar (kind)', RA, p => p.k, { min: 1 }));

console.log('\nSUMMARY: ' + out.map(o => `${o.mode} ${o.themes} themes / ${o.bad.length} fast`).join(' · '));
