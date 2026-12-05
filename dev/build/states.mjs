import fs from 'fs'; import * as topo from 'topojson-client'; import { geoCentroid, geoArea } from 'd3-geo';
const w = JSON.parse(fs.readFileSync('node_modules/us-atlas/states-10m.json'));
const fc = topo.feature(w, w.objects.states); const out = {};
for (const f of fc.features) { let g = f.geometry; if (g.type === 'MultiPolygon') { let b = null, ba = -1; for (const p of g.coordinates) { const gg = { type: 'Polygon', coordinates: p }; const a = geoArea(gg); if (a > ba) { ba = a; b = gg; } } g = b; } const c = geoCentroid(g); out[f.properties.name] = [+c[1].toFixed(2), +c[0].toFixed(2)]; }
fs.writeFileSync('/home/claude/redlinetrivia/dev/raw/us_state_centroids.json', JSON.stringify(out)); console.log(Object.keys(out).length, JSON.stringify(out).slice(0, 300));
