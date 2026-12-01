const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const RL=ctx.RL; const live=RL.T.filter(t=>!t.retired); console.log('live',live.length);
const fams=new Map(); live.forEach(t=>{const f=t.fam||t.ds; fams.set(f,(fams.get(f)||[]).concat(t.id))}); console.log('fams',fams.size);
const cnt={}; for(let n=4;n<=123;n++){ RL.dailyTemplates(n).chosen.forEach(t=>{cnt[t.id]=(cnt[t.id]||[]).concat(n)}); }
const rows=Object.entries(cnt).map(([k,v])=>[k,v.length,Math.min(...v.slice(1).map((x,i)=>x-v[i]))]).sort((a,b)=>b[1]-a[1]);
console.log(rows.map(r=>r.join(':')).join('  '));
console.log('never:', live.filter(t=>!cnt[t.id]).map(t=>t.id).join(' '));
