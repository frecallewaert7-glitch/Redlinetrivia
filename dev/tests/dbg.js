const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';
(async()=>{const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
for(let n=4;n<=200;n++){const ch=ctx.RL.dailyTemplates(n).chosen;const i=ch.findIndex(t=>t.id===process.argv[2]);if(i<0)continue;const p=await ctx.RL.dailyPlan(n);console.log(n,p[i].prompt,p[i].R,p[i].anchor)}})();
