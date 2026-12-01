const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
const SRC=require('fs').readFileSync('/home/claude/redlinetrivia/js/engine.js','utf8'); const setOf=k=>new Set(SRC.match(new RegExp('const '+k+' = new Set\\(\\[([^\\]]*)\\]'))[1].match(/'([^']+)'/g).map(x=>x.slice(1,-1)));
const GEO=setOf('GEO');
const CQ=setOf('COUNTRYQ');
(async()=>{const evDay=new Map(); const bad=[]; let yearMax=0, fails=0; const t0=Date.now(); const N=+process.argv[2]||120;
 const EV=new Set(); // collect event texts from engine by looking at anchors w/o list prefix: approximate via known list
 for(let n=1;n<=N;n++){const p=await ctx.RL.dailyPlan(n); const ids=p.map(r=>r.tid);
  const g=ids.filter(i=>GEO.has(i)).length, c=ids.filter(i=>CQ.has(i)).length, y=p.filter(r=>r.fmt==='year').length; yearMax=Math.max(yearMax,y);
  if(n>3&&(g!==2||c<1)) bad.push(n+': geo '+g+' cq '+c+' '+ids.join(','));
  if(n>3&&y>2) bad.push(n+': '+y+' year laps');
  if(new Set(ids).size<5) bad.push(n+': dup template');
  const an=p.map(r=>r.anchor).filter(Boolean); if(new Set(an).size<an.length) bad.push(n+': same anchor twice '+an);
  for(const a of an){ if(evDay.has(a)&&n-evDay.get(a)<7&&n>3) bad.push(n+': anchor "'+a+'" again after '+(n-evDay.get(a))+' days'); evDay.set(a,n); }
  p.forEach(r=>{ if(r.tid==='pop'&&n>3&&!CQ.has(ids[0])) {} });
 }
 console.log('days',N,'ms',Date.now()-t0,'yearMax',yearMax); console.log(bad.length?bad.join('\n'):'ALL CHECKS OK');})().catch(e=>console.log('ERR',e));
