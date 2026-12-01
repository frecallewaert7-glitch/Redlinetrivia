const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder,fetch:undefined};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['data.js','engine.js'])vm.runInContext(fs.readFileSync('/home/claude/redline/js/'+f,'utf8'),ctx);
const RL=ctx.RL; const DIR=process.argv[2]||'/home/claude/redline/';
RL.setLoader(async p=>JSON.parse(fs.readFileSync(DIR+p,'utf8')));
(async()=>{
 for(const n of ['countries','states','presidents','elements','mountains','people','films']){const d=await RL.ensure(n);console.log(n,d.ents.length,'keys',d.keyList.length);}
 for(const t of RL.T){let fail=0,bf=0;const rs=[];for(let s=0;s<200;s++){const r=RL.genRound(t.id,RL.rng('x'+s));if(!r)fail++;else rs.push(r); if(t.refs&&!RL.genRound(t.id,RL.rng('b'+s),{blind:true}))bf++;}
   const r=rs[0]; console.log(t.id.padEnd(6),'fail',fail,'blindFail',bf, r? r.prompt.replace('{R}',r.Rtext)+' | best '+RL.ents(r.ds)[r.under[0]].name+' '+RL.fmt(r.fmt,r.best)+' | nUnder '+r.nUnder:'');}
 const tests=[['countries','germny'],['countries','UK'],['countries','holland'],['countries','ivory coast'],['mountains','kilimanjaro'],['mountains','Mt Everest'],['mountains','everst'],['people','mozart'],['people','van gogh'],['people','bronte'],['films','matrix'],['films','the dark knight'],['films','star wars'],['elements','Fe'],['elements','aluminum'],['countries','xyzzy']];
 for(const [d,q] of tests){const r=RL.resolve(d,q);console.log(d,q,'->',r.kind,r.e?r.e.name:r.list?r.list.map(e=>e.name).join(' / '):'');}
 const p=await RL.dailyPlan(29); for(const r of p) console.log('D',r.tag||'-',r.prompt.replace('{R}',r.Rtext));
 const r=p[0]; const e=RL.ents(r.ds)[r.under[3]]; const j=RL.judge(r,e); console.log('judge',e.name,j, RL.lapScore({status:'banked',answers:[{...j}]},r.mult));
})();
