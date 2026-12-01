const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';
(async()=>{const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));await Promise.all(ctx.RL.T.flatMap(t=>[t.ds,...(t.deps||[])]).map(ctx.RL.ensure));
const res=[];for(const t of ctx.RL.T){const s=Date.now();for(let i=0;i<10;i++)ctx.RL.genRound(t.id,ctx.RL.rng('p'+i));res.push([t.id,(Date.now()-s)/10])}res.sort((a,b)=>b[1]-a[1]);console.log(res.slice(0,15).map(x=>x[0]+' '+x[1]+'ms').join(', '))})();
