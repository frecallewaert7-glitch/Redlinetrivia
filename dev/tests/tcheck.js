const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{for(let n=3;n<=40;n++){const p=await ctx.RL.dailyPlan(n);p.forEach(r=>{if(/tennis|golf|masters|planets|f1/.test(r.tid))console.log(n, new Date(Date.UTC(2026,10,28+n)).toISOString().slice(5,10), r.tid, r.prompt.replace('{R}',r.Rtext));});}})();
