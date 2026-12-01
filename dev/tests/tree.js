// rest check for the three-level rotation: gaps per specific question, per sub-theme, theme repeats in a day
const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const RL=ctx.RL; const src=fs.readFileSync(R+'js/engine.js','utf8'); const GEO=new Set(src.match(/const GEO = new Set\(\[([^\]]*)\]/)[1].match(/'([^']+)'/g).map(x=>x.slice(1,-1)));
const TOP=eval('('+src.match(/const TOPIC = (\{[\s\S]*?\});/)[1]+')'); const FAM=eval('('+src.match(/const FAMILY = (\{[\s\S]*?\});/)[1]+')');const topic=t=>t.topic||TOP[t.id]||t.fam||FAM[t.ds]||t.ds;
const N=+process.argv[2]||100, from=11; const lt={}, lp={}, g={q:{geo:[],o:[]},p:{geo:[],o:[]}}; let dupG=0, shapes={};
for(let n=3;n<from+N;n++){ const ch=RL.dailyTemplates(n).chosen; if(n<from){ch.forEach(t=>{lt[t.id]=n;lp[topic(t)]=n});continue;}
  const gs=ch.filter(t=>!GEO.has(t.id)).map(t=>t.group); if(new Set(gs).size<gs.length) dupG++;
  for(const t of ch){ const k=GEO.has(t.id)?'geo':'o'; if(lt[t.id]!=null) g.q[k].push(n-lt[t.id]); if(lp[topic(t)]!=null) g.p[k].push(n-lp[topic(t)]); lt[t.id]=n; lp[topic(t)]=n; } }
const q=a=>{a=a.slice().sort((x,y)=>x-y); return a.length?[a[0], a[Math.floor(a.length*0.1)], a[Math.floor(a.length/2)], a.length]:'none';};
console.log(`days ${from}-${from+N-1}: specific question gaps (min/p10/median/count) geo`,q(g.q.geo),'other',q(g.q.o));
console.log('sub-theme gaps geo',q(g.p.geo),'other',q(g.p.o),'| days with a theme twice:',dupG);
