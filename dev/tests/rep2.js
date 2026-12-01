const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{const last={};let same=0,tot=0;const seen=new Map();let dup=0;const t0=Date.now();
for(let n=4;n<=368;n++){const p=await ctx.RL.dailyPlan(n);for(const r of p){const full=r.prompt.replace('{R}',r.Rtext);if(last[r.tid]){tot++;if(last[r.tid].R===r.R)same++;}last[r.tid]=r;if(seen.has(full)&&n-seen.get(full)<60)dup++;seen.set(full,n);}}
console.log('consecutive same limit',same,'of',tot,'| identical question within 60 days',dup,'| ms',Date.now()-t0)})();
