const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{const bad={};for(let n=3;n<=400;n++){const ch=ctx.RL.dailyTemplates(n).chosen;const p=await ctx.RL.dailyPlan(n);p.forEach((r,i)=>{if(r.tid!==ch[i].id)bad[ch[i].id]=(bad[ch[i].id]||0)+1;});}console.log(bad);})();
