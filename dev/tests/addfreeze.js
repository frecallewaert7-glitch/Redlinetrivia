// Adds days to the Brake Point FREEZE list without touching days already frozen.
// node dev/tests/addfreeze.js 11 17 '{"11:3":{"t":"beprov","R":1200000},"13:2":{"t":"caprov","R":600000}}'
// Overrides swap one lap for another live template with a chosen limit (used to avoid repeats the weekly check finds).
const vm = require('vm'), fs = require('fs'), path = require('path'); const R = path.resolve(__dirname, '../..') + '/';
const ctx = { console, TextEncoder, TextDecoder }; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['js/data.js', 'js/engine.js']) vm.runInContext(fs.readFileSync(R + f, 'utf8'), ctx);
ctx.RL.setLoader(async p => JSON.parse(fs.readFileSync(R + p, 'utf8')));
(async () => {
  const a = +process.argv[2], b = +process.argv[3], OV = JSON.parse(process.argv[4] || '{}');
  let src = fs.readFileSync(R + 'js/engine.js', 'utf8');
  const F = JSON.parse(src.match(/\/\*FREEZE\*\/(.*?)\/\*END\*\//s)[1]);
  for (let n = a; n <= b; n++) {
    if (F[n]) { console.log('day', n, 'already frozen, kept'); continue; }
    const p = await ctx.RL.dailyPlan(n);
    F[n] = [];
    for (const [i, r] of p.entries()) {
      const o = OV[n + ':' + i];
      if (!o) { F[n].push({ t: r.tid, R: r.R, a: r.anchor || null, p: r.prompt }); continue; }
      await ctx.RL.ensure(ctx.RL.TPL[o.t].ds);
      let g = null; for (let s = 0; s < 400 && !(g && !g.anchor); s++) g = ctx.RL.genRound(o.t, ctx.RL.rng('addfrz-' + n + ':' + i + ':' + s));
      if (!g || g.anchor) throw new Error('no wording for ' + o.t);
      F[n].push({ t: o.t, R: o.R, a: null, p: g.prompt });
    }
  }
  src = src.replace(/\/\*FREEZE\*\/.*?\/\*END\*\//s, '/*FREEZE*/' + JSON.stringify(F) + '/*END*/');
  fs.writeFileSync(R + 'js/engine.js', src); console.log('frozen days', Object.keys(F).join(','));
})();
