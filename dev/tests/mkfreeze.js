const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
const MOD={'3:1':45000,'3:2':130,'9:1':250000,'10:4':125,'5:3':2000,'6:3':5};
(async()=>{const F={};for(let n=3;n<=10;n++){const p=await ctx.RL.dailyPlan(n);F[n]=p.map((r,i)=>({t:r.tid,R:MOD[n+':'+i]!=null?MOD[n+':'+i]:r.R,a:r.anchor||null,p:r.prompt}));}
let s=fs.readFileSync(R+'js/engine.js','utf8'); s=s.replace(/\/\*FREEZE\*\/.*?\/\*END\*\//s,'/*FREEZE*/'+JSON.stringify(F)+'/*END*/'); fs.writeFileSync(R+'js/engine.js',s); console.log('frozen', Object.keys(F).length);})();
