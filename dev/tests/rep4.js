const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{const id=process.argv[2];for(let n=4;n<=368;n++){const p=await ctx.RL.dailyPlan(n);p.forEach(r=>{if(r.tid===id)console.log(n,r.R,r.prompt.replace('{R}',r.Rtext))})}})();
