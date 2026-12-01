const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{for(let n=3;n<=60;n++){const p=await ctx.RL.dailyPlan(n);p.forEach((r,i)=>{const E=ctx.RL.ents(r.ds);const ties=r.under.filter(j=>r.bu.get(j)>=r.best).length;const tot=r.under.length+ (r.nOver||0);
 const flags=[]; if(ties>=4) flags.push('ties '+ties); if(r.under.length<=4) flags.push('few '+r.under.length);
 if(flags.length) console.log(n,i,r.tid,r.prompt.replace('{R}',r.Rtext),'|',flags.join(','),'| best:',r.under.slice(0,3).map(j=>E[j].name).join('/'));});}})();
