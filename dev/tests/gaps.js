const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);
const R='/home/claude/redlinetrivia/';for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const RL=ctx.RL,t0=RL.dayNumber();const last={};const bad=[];
for(let n=1;n<t0+365;n++){const ch=RL.dailyTemplates(n).chosen;for(const t of ch){if(last[t.ds]!==undefined&&n-last[t.ds]<=3&&n>=t0)bad.push(n+':'+t.id+'('+t.ds+') after '+(n-last[t.ds])+'d, day picks '+ch.map(x=>x.id).join(','));last[t.ds]=n}}
console.log(bad.length,'violations in 365 days');console.log(bad.slice(0,8).join('\n'));
