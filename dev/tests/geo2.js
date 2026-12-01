const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
const CQ=new Set(['pop','area','dens','dist','popLetter','highpt','cappop','caplat','capdist','eujoin','natojoin','wchost']);
const src=fs.readFileSync(R+'js/engine.js','utf8');const G=new Set(eval(src.match(/const GEO = new Set\((\[[^\]]*\])\)/)[1]));
(async()=>{const cnt={},geo={},cq={},ret=[];const last={};const gaps=[];
for(let n=4;n<=368;n++){const ch=ctx.RL.dailyTemplates(n).chosen;ch.forEach(t=>{cnt[t.id]=(cnt[t.id]||0)+1;if(t.retired)ret.push(n+t.id);const f=t.fam||t.ds;if(last[f]&&n-last[f]<4)gaps.push(n+':'+t.id);last[f]=n});const g=ch.filter(t=>G.has(t.id)).length;geo[g]=(geo[g]||0)+1;const c=ch.filter(t=>CQ.has(t.id)).length;cq[c]=(cq[c]||0)+1}
console.log('geo/day',JSON.stringify(geo),'country q/day',JSON.stringify(cq),'retired picks',ret.length,'gaps<4',gaps.length,gaps.slice(0,8));
console.log(Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(x=>x[0]+':'+x[1]).join(' '));
for(let n=4;n<=14;n++){const p=await ctx.RL.dailyPlan(n);console.log('Day',n);p.forEach(r=>console.log('   ',r.prompt.replace('{R}',r.Rtext),'['+r.nUnder+']'))}})().catch(e=>console.log('ERR',e));
