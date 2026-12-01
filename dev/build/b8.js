// Wave 4 (Dec 2026): discographies, film series, F1 wins, Champions League goals, tennis No. 1 weeks, Best Animated Feature,
// UN membership, median age, US state area, element discovery, Belgian kings. Writes data files + js/wave4.gen.js (templates).
const fs = require('fs'), vm = require('vm');
const R = '/home/claude/redlinetrivia/';
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(R + 'js/data.js', 'utf8'), ctx); const D = ctx.RL_DATA;
const W = JSON.parse(fs.readFileSync('/home/claude/raw/wave4.json', 'utf8'));
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const C = D.COUNTRIES; const cIdx = new Map(); C.forEach((r, i) => [r[0], ...(r[6] || '').split('|')].filter(Boolean).forEach(n => cIdx.set(norm(n), i)));
const EX = { 'czech republic': 'Czech Republic', 'ivory coast': 'Ivory Coast', 'cape verde': 'Cape Verde', 'micronesia': 'Micronesia', 'eswatini': 'Eswatini', 'sao tome and principe': 'São Tomé and Príncipe', 'turkey': 'Turkey', 'republic of the congo': 'Republic of the Congo', 'democratic republic of the congo': 'Democratic Republic of the Congo', 'gambia': 'Gambia', 'bahamas': 'Bahamas', 'timor leste': 'Timor-Leste' };
const findC = n => { const k = norm(n); if (cIdx.has(k)) return cIdx.get(k); if (EX[k] && cIdx.has(norm(EX[k]))) return cIdx.get(norm(EX[k])); return -1; };
const rep = {}, miss = {};
function out(file, rows) {
  const c = [], ci = new Map(); const seen = new Set();
  const r = rows.filter(x => { const k = norm(x.note || '') + '|' + norm(x.name); if (seen.has(k)) return false; seen.add(k); return true; }).map(x => {
    let ni = -1; if (x.note) { if (!ci.has(x.note)) { ci.set(x.note, c.length); c.push(x.note); } ni = ci.get(x.note); }
    return [x.name, [...new Set((x.al || []).filter(a => a && a !== x.name))].join('|'), x.v, x.sl || 30, ni, x.reg || '', x.lat == null ? null : x.lat, x.lon == null ? null : x.lon]; });
  fs.writeFileSync(R + 'data/' + file + '.json', JSON.stringify({ c, r })); rep[file] = r.length; return r;
}
const cRow = (i, v, note) => ({ name: C[i][0], al: (C[i][6] || '').split('|'), v, sl: 500, note, reg: C[i][1], lat: C[i][4], lon: C[i][5] });
const countries = (key, list, fmt) => { const rows = [], seen = new Set(); miss[key] = []; for (const [n, v] of list) { const i = findC(n); if (i < 0) { miss[key].push(n); continue; } if (seen.has(i)) continue; seen.add(i); rows.push(cRow(i, v, fmt ? fmt(v) : '')); } miss[key + '_absent'] = C.map(r => r[0]).filter((n, i) => !seen.has(i)); return out(key, rows); };
const al = s => (s ? s.split('|') : []);

// ---- music & film series: one data file each, one template per artist / series
const slug = s => norm(s).replace(/ /g, '');
const discRows = [], discT = [];
for (const [artist, list] of Object.entries(W.disc)) {
  list.forEach(([t, y, sl, a]) => discRows.push({ name: t, al: [...al(a), t.replace(/^The /, '')], v: y, sl: sl || 20, note: artist }));
  discT.push({ artist, years: list.map(x => x[1]) });
}
out('discog', discRows);
const filmRows = [], filmT = [];
for (const [series, list] of Object.entries(W.films)) {
  list.forEach(([t, y, a]) => filmRows.push({ name: t, al: al(a), v: y, sl: 60, note: series }));
  filmT.push({ series, years: list.map(x => x[1]) });
}
out('serfilms', filmRows);
// year limits that leave at least `lo` answers before and 2 after
const yearLines = (years, lo) => { const ys = [...new Set(years)].sort((a, b) => a - b); const L = []; for (const y of ys) { const R = y + 1; const u = years.filter(v => v < R).length, o = years.filter(v => v >= R).length; if (u >= lo && o >= 2) L.push(R); } return [...new Set(L)]; };

// ---- people & lists
out('f1wins', W.f1.map(([n, v, sl, a]) => ({ name: n, al: al(a), v, sl, note: v + ' Grand Prix win' + (v > 1 ? 's' : '') })));
out('clgoals', W.cl.map(([n, v, sl, a]) => ({ name: n, al: al(a), v, sl, note: v + ' Champions League goals' })));
out('animos', W.animos.map(([n, v, sl, a]) => ({ name: n, al: al(a), v, sl, note: 'Won the Oscar in ' + (v + 1) + ' (for ' + v + ')' })));
out('tennisno1', [...W.atp.map(x => [...x, 'men']), ...W.wta.map(x => [...x, 'women'])].map(([n, v, sl, a, g]) => ({ name: n, al: typeof a === 'string' && a !== 'men' && a !== 'women' ? al(a) : [], v, sl, note: v + ' weeks as world No. 1 (' + (g || a) + ')' })));
out('bekings', W.kings.map(([n, v, a]) => ({ name: n, al: [...al(a), 'King ' + n], v, sl: 300, note: 'King of the Belgians from ' + v })));
// ---- countries
countries('unjoin', W.un, v => 'Joined the UN in ' + v);
countries('medage', W.med, v => 'Median age ' + v);
{ const S = new Map(D.STATES.map(r => [r[0], [r[0], '', 0, 100]])); out('starea', W.area.map(([n, v]) => { const s = S.get(n); return { name: n, al: s ? s[1].split('|') : [], v, sl: s ? s[3] : 100, note: Math.round(v).toLocaleString('en-US') + ' km²' }; })); }
// ---- elements: discovery year (ancient = 1, shown as "ancient times")
{ const E = new Map(); const al2 = { Aluminium: ['Aluminum'], Sulfur: ['Sulphur'], Caesium: ['Cesium'] };
  W.elanc.forEach(n => E.set(n, { name: n, al: al2[n] || [], v: 1, sl: 200, note: 'Known since ancient times' }));
  W.eldisc.forEach(([n, v]) => { if (!E.has(n)) E.set(n, { name: n, al: al2[n] || [], v, sl: ['Hydrogen', 'Oxygen', 'Helium', 'Nitrogen', 'Uranium', 'Plutonium', 'Aluminium', 'Sodium', 'Calcium', 'Chlorine', 'Neon', 'Radium', 'Polonium', 'Titanium', 'Lithium', 'Nickel', 'Magnesium', 'Iodine', 'Silicon', 'Fluorine'].includes(n) ? 200 : 60, note: 'Discovered in ' + v }); });
  out('elemdisc', [...E.values()]); }

// ---- generated templates
const T = [];
for (const d of discT) { const L = yearLines(d.years, 3); if (L.length < 2) continue; const s = slug(d.artist);
  T.push(`yearQ({ id: 'disc_${s}', ds: 'discog', group: 'music', topic: 'disc-${s}', title: ${JSON.stringify(d.artist)}, icon: 'music', color: '#f48fb1', noun: 'album', variants: [[${JSON.stringify(d.artist + ' studio album')}, ${JSON.stringify(d.artist)}]], lead: ${JSON.stringify('a ' + d.artist + ' studio album')}, verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 2, w: 0.5, redlines: ${JSON.stringify(L)} })`); }
for (const f of filmT) { const L = yearLines(f.years, 2); if (L.length < 2) continue; const s = slug(f.series);
  T.push(`yearQ({ id: 'film_${s}', ds: 'serfilms', group: 'movies', topic: 'film-${s}', title: ${JSON.stringify(f.series)}, icon: 'film', color: '#ffd180', noun: 'movie', variants: [[${JSON.stringify(f.series + ' movie')}, ${JSON.stringify(f.series)}]], lead: ${JSON.stringify('a ' + f.series + ' movie')}, verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 2, w: 0.5, redlines: ${JSON.stringify(L)} })`); }
fs.writeFileSync('/home/claude/build/wave4.gen.js', T.map(x => '    ' + x + ',').join('\n') + '\n');
console.log(JSON.stringify({ rep, miss: Object.fromEntries(Object.entries(miss).map(([k, v]) => [k, v.length > 20 ? v.length + ' items' : v])), templates: T.length }));
