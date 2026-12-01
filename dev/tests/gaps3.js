const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const RL=ctx.RL; const src=fs.readFileSync(R+'js/engine.js','utf8'); const GEO=new Set(src.match(/const GEO = new Set\(\[([^\]]*)\]/)[1].match(/'([^']+)'/g).map(x=>x.slice(1,-1)));
const TOP=eval('('+src.match(/const TOPIC = (\{[\s\S]*?\});/)[1]+')'); const topic=t=>t.topic||TOP[t.id]||t.fam||t.ds;
const last={}, gaps={geo:[],other:[]}; const per={};
for(let n=11;n<=400;n++){ for(const t of RL.dailyTemplates(n).chosen){ const k=topic(t); if(last[k]!=null){ (GEO.has(t.id)?gaps.geo:gaps.other).push(n-last[k]); (per[k]=per[k]||[]).push(n-last[k]); } last[k]=n; } }
const q=a=>{a=a.slice().sort((x,y)=>x-y); return [a[0], a[Math.floor(a.length*0.1)], a[Math.floor(a.length/2)]];};
console.log('geo gaps min/p10/median', q(gaps.geo), 'non-geo', q(gaps.other)); console.log('topics', Object.keys(last).length, 'live templates', RL.T.filter(t=>!t.retired).length);
