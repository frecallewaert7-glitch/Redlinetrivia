const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{const p=await ctx.RL.dailyPlan(4);const r=p[3];const E=ctx.RL.ents(r.ds);
console.log(r.prompt.replace('{R}',r.Rtext));console.log('valid',r.under.length,'over',r.over.length,'total in list',E.length);
console.log('closest valid:',r.under.slice(0,5).map(i=>E[i].name+' '+r.bu.get(i)).join(', '));
console.log('over:',r.over.map(i=>E[i].name+' '+Math.min(...r.cfg.vals(E[i]))).join(', '));})();
