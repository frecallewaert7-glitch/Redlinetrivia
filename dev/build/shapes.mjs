// Country and US-state outlines for Radar Trap scoring (data/radarshapes.json): { name: [[[lon,lat],...] ring, ...] }
// Same 1:10m data and simplification as the drawn map (mkmap3.mjs), so what you see is what scores. Run from a folder with world-atlas, us-atlas,
// topojson-client and topojson-simplify installed: node shapes.mjs /path/to/repo
import fs from 'fs'; import * as topo from 'topojson-client'; import * as simp from 'topojson-simplify';
const REPO = process.argv[2] || '/home/claude/redlinetrivia';
const radar = JSON.parse(fs.readFileSync(REPO + '/data/radar.json'));
const want = new Set(radar.days.flat().filter(t => t.k === 'country' && !/\(US state\)$/.test(t.p)).map(t => t.a));
// US states are asked as "X (US state)"; keep them apart so the country Georgia never gets the state's outline
const wantUS = new Set(radar.days.flat().filter(t => t.k === 'country' && /\(US state\)$/.test(t.p)).map(t => t.a));
const ALIAS = { 'United States of America': 'United States', 'Dem. Rep. Congo': 'DR Congo', 'Central African Rep.': 'Central African Republic', 'S. Sudan': 'South Sudan', 'Bosnia and Herz.': 'Bosnia and Herzegovina', 'Dominican Rep.': 'Dominican Republic', 'Eq. Guinea': 'Equatorial Guinea', 'eSwatini': 'Eswatini', 'Macedonia': 'North Macedonia' };
function prep(file, obj, q) { let w = JSON.parse(fs.readFileSync(file)); w = simp.presimplify(w); w = simp.simplify(w, q); return topo.feature(w, w.objects[obj]).features; }
const out = {};
const add = (name, g) => {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const rings = [];
  for (const p of polys) for (const r of p) { if (r.length < 4) continue; rings.push(r.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)])); }
  if (rings.length) out[name] = rings;
};
for (const f of prep('node_modules/world-atlas/countries-10m.json', 'countries', 0.003)) { const n = ALIAS[f.properties.name] || f.properties.name; if (want.has(n) && f.geometry) add(n, f.geometry); }
for (const f of prep('node_modules/us-atlas/states-10m.json', 'states', 0.03)) { const n = f.properties.name; if (wantUS.has(n) && f.geometry) add(n, f.geometry); }
const missing = [...want, ...wantUS].filter(n => !out[n]);
fs.writeFileSync(REPO + '/data/radarshapes.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'shapes,', (fs.statSync(REPO + '/data/radarshapes.json').size / 1024).toFixed(0) + ' KB; missing:', missing.join(', ') || 'none');
