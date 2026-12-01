const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{await ctx.RL.ensure('countries');await ctx.RL.ensure('planets');
const C=ctx.RL.ents('countries').filter(e=>e.reg.includes('EU')).map(e=>[e.name,Math.max(...e.pop)]).filter(x=>x[1]<10).sort((a,b)=>b[1]-a[1]).slice(0,5);console.log(C);
const r={R:10,S:5}; for(const v of [9.8,9.1,8.9]) console.log(v, ctx.RL.basePts(r,v));
console.log(ctx.RL.basePts({R:13000,S:6500},12742));})();
