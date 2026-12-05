import fs from 'fs';
import * as topo from 'topojson-client';
import { geoCentroid, geoArea } from 'd3-geo';
const w = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const fc = topo.feature(w, w.objects.countries);
// largest polygon centroid (so France isn't pulled to French Guiana)
const out = {};
for (const f of fc.features) {
  let g = f.geometry; if (!g) continue;
  if (g.type === 'MultiPolygon') { let best = null, ba = -1; for (const p of g.coordinates) { const gg = { type: 'Polygon', coordinates: p }; const a = geoArea(gg); if (a > ba) { ba = a; best = gg; } } g = best; }
  const c = geoCentroid(g); out[f.properties.name] = [+c[1].toFixed(2), +c[0].toFixed(2)];
}
fs.writeFileSync('centroids.json', JSON.stringify(out));
console.log(Object.keys(out).length, Object.keys(out).join('|'));
