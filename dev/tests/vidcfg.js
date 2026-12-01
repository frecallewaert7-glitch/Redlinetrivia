const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const RL=ctx.RL; RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
(async()=>{const out=[];
for(let n=4;n<=10;n++){const plan=await RL.dailyPlan(n); let best=null;
 plan.forEach((r,li)=>{const E=RL.ents(r.ds); if(r.fmt==='yearR'||/R$/.test(r.fmt))return;
  const safe=r.under.slice(3).map(i=>E[i]).map(e=>({e,j:RL.judge(r,e)})).filter(x=>x.j.ok&&!x.j.over&&x.j.pts>=280&&x.j.pts<=720).sort((a,b)=>b.e.sl-a.e.sl)[0];
  const over=r.over.slice(0,8).map(i=>E[i]).sort((a,b)=>b.sl-a.sl)[0];
  if(!safe||!over)return; const sc=safe.e.sl+over.sl+(r.fmt==='year'?0:30); if(!best||sc>best.sc)best={sc,r,li,safe,over};});
 const {r,li,safe,over}=best; const ov=Math.min(...r.cfg.vals(over)); const lo=r.F, hi=r.R+(r.R-r.F)*0.4;
 const ticks=[0,0.25,0.5,0.75,1].map(k=>lo+(hi-lo)*k);
 const q=esc(r.prompt).replace(' ({R})',' {R}').replace('{R}',`<span class="chip">${esc(r.Rtext)}</span>`);
 out.push({n,date:new Date(Date.UTC(2026,10,28+n)).toISOString().slice(0,10),lap:li+1,q,lo,hi,R:r.R,Rlab:RL.fmtTick(r.fmt,r.R),ticks:ticks.map(v=>RL.fmtTick(r.fmt,v)),
  a:{name:safe.e.name,v:safe.j.v,txt:RL.fmt(r.fmt,safe.j.v),gap:RL.fmtGap(r.fmt,r.R-safe.j.v),pts:Math.round(safe.j.pts)},
  b:{name:over.name,v:ov,txt:RL.fmt(r.fmt,ov),gap:RL.fmtGap(r.fmt,ov-r.R)}});
 console.log(n, 'lap', li+1, r.prompt.replace('{R}',r.Rtext), '|', safe.e.name, safe.j.v, Math.round(safe.j.pts), '|', over.name, ov);}
fs.writeFileSync('/home/claude/ad/days.json',JSON.stringify(out));})();
