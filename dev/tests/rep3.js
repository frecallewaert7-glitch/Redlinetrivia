const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{const seen=new Map();const by={};let dup=0,tot=0;
for(let n=4;n<=368;n++){const p=await ctx.RL.dailyPlan(n);for(const r of p){tot++;const full=r.prompt.replace('{R}',r.Rtext);if(seen.has(full)&&n-seen.get(full)<60){dup++;by[r.tid]=(by[r.tid]||[]).concat((n-seen.get(full))+'d');}seen.set(full,n);}}
console.log(dup,'of',tot);console.log(Object.entries(by).sort((a,b)=>b[1].length-a[1].length).slice(0,25).map(([k,v])=>k+':'+v.length+' ['+v.slice(0,6).join(',')+']').join('\n'))})();
