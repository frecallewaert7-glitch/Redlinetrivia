const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';
(async()=>{for(const n of [120,730]){const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);let src=fs.readFileSync(R+'js/engine.js','utf8');
src=src.replace('function genRound(tid, r) {','function genRound(tid, r) { G.__c=(G.__c||0)+1; const __t=Date.now(); try { return genRound0(tid, r); } finally { G.__ms=(G.__ms||0)+Date.now()-__t; } }\n  function genRound0(tid, r) {');
for(const s of [fs.readFileSync(R+'js/data.js','utf8'),src])vm.runInContext(s,ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));ctx.RL.dailyTemplates(n);await Promise.all(ctx.RL.T.flatMap(t=>[t.ds,...(t.deps||[])]).map(ctx.RL.ensure));ctx.__c=0;ctx.__ms=0;const t=Date.now();const p=await ctx.RL.dailyPlan(n);console.log(n,'calls',ctx.__c,'genms',ctx.__ms,'total',Date.now()-t, p.map(r=>r.tid))}})();
