import fs from 'fs'; import * as topo from 'topojson-client'; import { geoContains, geoDistance } from 'd3-geo';
const R = '/home/claude/redlinetrivia/data/';
const L = f => JSON.parse(fs.readFileSync(R + f + '.json'));
const pit = L('pitboard'), tt = L('timetrial'), po = L('pole'), ra = L('radar');
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^the /, '').replace(/[^a-z0-9]+/g, '');
const out = [];
// 1. repeats, stricter
const dup = (name, keys) => { const seen = {}; keys.forEach(([k, d]) => { (seen[k] = seen[k] || []).push(d + 1); }); const d = Object.entries(seen).filter(([, v]) => v.length > 1); out.push(`${name}: ${keys.length} items, ${d.length} repeated` + (d.length ? ' → ' + d.slice(0, 8).map(([k, v]) => k + ' (days ' + v.join(',') + ')').join('; ') : '')); };
dup('Pit Board questions (subject+question)', pit.days.flatMap((x, d) => x.map(q => [norm(q.s) + '|' + q.q, d])));
dup('Pit Board subjects (same thing asked twice in any way)', pit.days.flatMap((x, d) => x.map(q => [norm(q.s), d])));
dup('Time Trial events', tt.days.flatMap((x, d) => x.e.map(e => [norm(e.l), d])));
dup('Radar targets', ra.days.flatMap((x, d) => x.map(t => [norm(t.a), d])));
dup('Radar exact spots (same coordinates)', ra.days.flatMap((x, d) => x.map(t => [t.lat.toFixed(1) + ',' + t.lon.toFixed(1), d])));
dup('Pole grids (identical five)', po.days.flatMap((x, d) => x.map(g => [g.k + '|' + g.items.map(i => i.n).sort().join(','), d])));
const pitYears = new Set(pit.days.flat().filter(q => q.yr).map(q => norm(q.s)));
out.push('Pit Board year facts that also appear in Time Trial: ' + tt.days.flatMap(x => x.e).filter(e => pitYears.has(norm(e.l))).length);
// 2. geography: is each target inside the country it names?
const w = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json'));
const feats = topo.feature(w, w.objects.countries).features;
const ALIAS = { 'United States': 'United States of America', 'DR Congo': 'Dem. Rep. Congo', 'Central African Republic': 'Central African Rep.', 'South Sudan': 'S. Sudan', 'Bosnia and Herzegovina': 'Bosnia and Herz.', 'Dominican Republic': 'Dominican Rep.', 'Equatorial Guinea': 'Eq. Guinea', 'Eswatini': 'eSwatini', 'North Macedonia': 'Macedonia', 'United States (Hawaii)': 'United States of America', 'China (Tibet)': 'China', 'Czech Republic': 'Czechia', 'Republic of the Congo': 'Congo', 'Faroe Islands': 'Faeroe Is.', 'French Polynesia': 'Fr. Polynesia', 'Vatican City': 'Vatican', 'Palestine': 'Palestine' };
const byName = n => feats.find(f => f.properties.name === (ALIAS[n] || n));
let checked = 0, skipped = 0; const bad = [];
for (const [d, day] of ra.days.entries()) for (const t of day) {
  if (/\(US state\)/.test(t.p)) { skipped++; continue; }
  const ctry = t.k === 'country' ? t.a : t.a.split(t.k === 'place' ? ' · ' : ', ').slice(-1)[0];
  const names = ctry.split(' / ').map(s => s.trim());
  const fs_ = names.map(byName).filter(Boolean);
  if (!fs_.length) { skipped++; continue; }
  checked++;
  const p = [t.lon, t.lat];
  const inside = fs_.some(f => geoContains(f, p));
  if (!inside) {
    // distance to the nearest named country (km) — small islands / coastal points can sit just outside the simplified outline
    const near = Math.min(...fs_.map(f => { let m = 1e9; const walk = c => { if (typeof c[0] === 'number') m = Math.min(m, geoDistance(p, c) * 6371); else c.forEach(walk); }; walk(f.geometry.coordinates); return m; }));
    if (near > 25) bad.push(`day ${d + 1}: ${t.a} (${t.lat}, ${t.lon}) is ${Math.round(near)} km outside ${ctry}`);
  }
}
out.push(`Radar geography: ${checked} targets checked against their country's borders (${skipped} US states/unmatched names skipped), ${bad.length} problems` + (bad.length ? '\n  ' + bad.join('\n  ') : ''));
console.log(out.join('\n'));
