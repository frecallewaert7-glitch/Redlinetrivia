const vm=require('vm'),fs=require('fs');
async function plans(dir,days){const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['data.js','engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx);
 ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync('/home/claude/redlinetrivia/'+p,'utf8')));const out={};for(const n of days){const p=await ctx.RL.dailyPlan(n);out[n]=p.map(r=>r.prompt.replace('{R}',r.Rtext)+' | '+r.under.length+' x'+r.mult).join('\n')}return out}
(async()=>{const a=await plans('/tmp/old/',[1,2,3]),b=await plans('/home/claude/redlinetrivia/js/',[1,2,3]);for(const n of [1,2,3])console.log('day',n,a[n]===b[n]?'IDENTICAL':'DIFF\n'+a[n]+'\n---\n'+b[n])})();
