// Data check for Odometer: node dev/tests/odometer.js
const D = require('../../data/odometer.json');
const bad = []; const seen = new Set();
for (const [w, n, c] of D.w) {
  if (!/^[a-z]{3,}$/.test(w)) bad.push('shape ' + w);
  if (seen.has(w)) bad.push('dup ' + w); seen.add(w);
  if (!(n >= 40 && n <= 1e6)) bad.push('range ' + w + ' ' + n);
  if (!(c >= 0 && c < D.cats.length)) bad.push('cat ' + w);
}
for (const w of seen) { if (seen.has(w + 's') && !['bus', 'gas', 'short', 'acrobatic', 'khaki', 'new', 'sometime', 'tight'].includes(w)) bad.push('plural twin ' + w + '/' + w + 's'); }
const blocked = ['police', 'gun', 'war', 'king', 'sword', 'explosion', 'sex', 'fuck', 'shit', 'nazi', 'suicide'];
blocked.forEach(w => { if (seen.has(w)) bad.push('blocked ' + w); });
// "More or less" needs a fair partner (2.5x to 300x apart) for every word
const vals = D.w.map(r => r[1]).sort((a, b) => a - b);
let lonely = 0; for (const [, n] of D.w) if (!vals.some(v => Math.max(v / n, n / v) >= 2.5 && Math.max(v / n, n / v) <= 300)) lonely++;
console.log(D.w.length + ' words, ' + bad.length + ' problems, ' + lonely + ' without a fair partner');
if (bad.length) { console.log(bad.slice(0, 40).join('\n')); process.exit(1); }
