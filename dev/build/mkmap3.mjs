// Radar Trap world map (data/worldmap.json) from Natural Earth 1:10m (world-atlas), lightly simplified.
// Equirectangular, W = 1000 map units for 360°, lat 84 to -58. Land is one path per country (so the browser can skip
// countries that are off screen when zoomed in), written as compact relative paths rounded to 1/100 unit (~400 m).
// Run from a folder with world-atlas topojson-client topojson-simplify d3-geo installed:
//   node mkmap3.mjs /path/to/repo [q=0.003]
import fs from 'fs';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';
import { geoPath, geoEquirectangular } from 'd3-geo';
const REPO = process.argv[2] || '/home/claude/redlinetrivia', q = +(process.argv[3] || 0.003);
// Turn an absolute M/L/Z path (from d3) into a compact relative one, rounded to 1/100 of a map unit.
const r2 = v => Math.round(v * 100) / 100;
const f = v => (r2(v) || 0).toString().replace(/^(-?)0\./, '$1.');
// can number string b follow the text t without a separator?
const glue = (t, b) => b[0] === '-' || (b[0] === '.' && /\.\d*$/.test(t));
function rel(d) {
  let out = '', px = 0, py = 0, inL = false;
  const put = (s, lead) => { out += (lead || glue(out, s) ? '' : ' ') + s; };
  for (const seg of d.match(/[MLZ][^MLZ]*/g)) {
    const c = seg[0];
    if (c === 'Z') { out += 'z'; inL = false; continue; }
    const [x, y] = seg.slice(1).split(',').map(Number), X = r2(x), Y = r2(y);
    if (c === 'M') { out += 'M'; put(f(X), true); put(f(Y)); inL = false; }
    else {
      const dx = r2(X - px), dy = r2(Y - py);
      if (!dx && !dy) continue;
      if (!inL) { out += 'l'; put(f(dx), true); } else put(f(dx));
      put(f(dy)); inL = true;
    }
    px = X; py = Y;
  }
  return out;
}
let w = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json'));
w = simp.simplify(simp.presimplify(w), q);
const W = 1000, N = 84, S = -58, k = W / 360, H = Math.round((N - S) * k);
const proj = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, N * k]);
const path = geoPath(proj).digits(3);
const fc = topo.feature(w, w.objects.countries);
const land = fc.features.filter(f => f.properties.name !== 'Antarctica').map(f => path(f)).filter(Boolean).map(rel);
const borders = rel(path(topo.mesh(w, w.objects.countries, (a, b) => a !== b)));
fs.writeFileSync(REPO + '/data/worldmap.json', JSON.stringify({ W, H, N, S, land, borders }));
console.log('worldmap.json', (fs.statSync(REPO + '/data/worldmap.json').size / 1024).toFixed(0) + ' KB,', land.length, 'countries');
