const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['data.js','engine.js','audit.js'])vm.runInContext(fs.readFileSync('/home/claude/redline/js/'+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync('/home/claude/redline/'+p,'utf8')));
(async()=>{const t=ctx.RL.dayNumber();let fl=0;for(let n=t+1;n<=t+60;n++){const d=await ctx.RLAudit.day(n);d.forEach(l=>fl+=l.flags.length);if(n===t+1)console.log(JSON.stringify(d[0]))}console.log('flags',fl)})().catch(e=>console.log('ERR',e));
