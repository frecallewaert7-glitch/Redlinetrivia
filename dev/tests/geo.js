const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const src=fs.readFileSync(R+'js/engine.js','utf8');const G=new Set(eval(src.match(/const GEO = new Set\((\[[^\]]*\])\)/)[1]));const c={};const grp={};
for(let n=4;n<=368;n++){const ch=ctx.RL.dailyTemplates(n).chosen;const g=ch.filter(t=>G.has(t.id)).length;c[g]=(c[g]||0)+1;ch.forEach(t=>grp[t.group]=(grp[t.group]||0)+1)}
console.log('geo laps per day',JSON.stringify(c));console.log(JSON.stringify(grp));
