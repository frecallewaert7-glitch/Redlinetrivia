// Export Brake Point days a..b as JSON rows: [n, date, lap, question, valid answers, the three closest to the limit]
// node dev/tests/export_bp.js 8 168 /tmp/bp.json
const vm = require('vm'), fs = require('fs'), path = require('path'); const R = path.resolve(__dirname, '../..') + '/';
const ctx = { console, TextEncoder, TextDecoder }; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['js/data.js', 'js/engine.js']) vm.runInContext(fs.readFileSync(R + f, 'utf8'), ctx);
ctx.RL.setLoader(async p => JSON.parse(fs.readFileSync(R + p, 'utf8')));
(async () => {
  const a = +process.argv[2], b = +process.argv[3], out = [];
  for (let n = a; n <= b; n++) {
    const p = await ctx.RL.dailyPlan(n), d = ctx.RL.dayDate(n), date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    p.forEach((r, i) => {
      const E = ctx.RL.ents(r.ds);
      const vOf = k => { const v = E[k].v; return Array.isArray(v) ? v[0] : v; };
      const top = r.under.slice().sort((x, y) => Math.abs(Math.abs(vOf(x)) - Math.abs(r.R)) - Math.abs(Math.abs(vOf(y)) - Math.abs(r.R))).slice(0, 3).map(k => { const e = E[k]; const v = Array.isArray(e.v) ? e.v[0] : e.v; let s; try { s = ctx.RL.fmt(r.fmt, v); } catch (x) { s = String(v); } return e.name + ' (' + s + ')'; });
      out.push([n, date, i + 1, r.prompt.replace('{R}', r.Rtext), r.nUnder, top.join(' · ')]);
    });
  }
  fs.writeFileSync(process.argv[4] || '/tmp/bp.json', JSON.stringify(out)); console.log(out.length, 'rows', out[0], out[out.length - 1]);
})().catch(e => console.log('ERR', e));
