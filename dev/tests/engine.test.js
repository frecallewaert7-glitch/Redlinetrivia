const vm=require('vm'),fs=require('fs');
const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['data.js','engine.js'])vm.runInContext(fs.readFileSync('/home/claude/redline/js/'+f,'utf8'),ctx);
const RL=ctx.RL;
// duplicate keys within a dataset
for(const [k,ents] of Object.entries(RL.DS)){const seen={};for(const e of ents)for(const key of [RL.norm(e.name)]){if(seen[key])console.log('DUP NAME',k,e.name);seen[key]=1}}
for(const t of RL.T){
  let fails=0,blindF=0;const Rs={};const unders=[];
  for(let s=0;s<800;s++){const r=RL.genRound(t.id,RL.rng('x'+s));if(!r){fails++;continue}Rs[r.Rtext]=(Rs[r.Rtext]||0)+1;unders.push(r.under.length);
    if(t.refs){const b=RL.genRound(t.id,RL.rng('b'+s),{blind:true});if(!b)blindF++;}}
  if(t.refs) for(const n of t.refs){ if(!RL.DS[t.ds].find(e=>e.name===n)) console.log('MISSING REF',t.id,n);}
  unders.sort((a,b)=>a-b);
  console.log(t.id.padEnd(6),'fail',fails,'blindFail',blindF,'distinctR',Object.keys(Rs).length,'under med',unders[unders.length>>1]);
}
// daily plans
const tc={};for(let n=1;n<=400;n++){const p=RL.dailyPlan(n);if(p.some(x=>!x))console.log('null lap',n);p.forEach(x=>tc[x.tid]=(tc[x.tid]||0)+1);}
console.log(tc);
for(let n=29;n<=31;n++){console.log('--- daily',n);for(const r of RL.dailyPlan(n)){const top=r.under.slice(0,3).map(i=>RL.DS[r.ds][i].name+' '+RL.fmt(r.fmt,r.vals.get(i)));const ov=RL.DS[r.ds][r.over[0]].name+' '+RL.fmt(r.fmt,r.vals.get(r.over[0]));console.log(r.tag||'-',r.prompt.replace('{R}',r.Rtext),'|',r.note,'| top:',top.join(', '),'| first over:',ov,'| F',r.F,'M',r.M);}}
// endurance
let prev=null;for(let i=0;i<12;i++){const r=RL.enduranceLap('abc',i,prev);prev=r.tid;console.log('E',i,r.tag,r.prompt.replace('{R}',r.Rtext));}
// codes
const c=RL.encode({t:'d',n:29,nm:'Zoë',l:[[1,1200,4],[0,0,7]],s:1200});console.log(c.length,c,JSON.stringify(RL.decode(c)));
console.log(RL.suggest('births','mozart').map(e=>e.name),RL.suggest('countries','con').map(e=>e.name),RL.suggest('elements','fe').map(e=>e.name));
