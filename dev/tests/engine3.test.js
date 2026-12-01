const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['data.js','engine.js'])vm.runInContext(fs.readFileSync('/home/claude/redline/js/'+f,'utf8'),ctx);
const RL=ctx.RL;RL.setLoader(async p=>JSON.parse(fs.readFileSync('/home/claude/redline/'+p,'utf8')));
(async()=>{for(const n of ['countries','states','presidents','elements','mountains','people','films','lakes','rivers','islands','buildings','cities','stadiums','clubs','albums','bands','spacecraft','companies','games'])await RL.ensure(n);
 for(const t of RL.T){let fail=0,anch=0;const ex=[];for(let s=0;s<120;s++){const r=RL.genRound(t.id,RL.rng(t.id+s));if(!r){fail++;continue}if(r.anchor){anch++;if(ex.length<2)ex.push(r.prompt.replace('{R}',r.Rtext))}else if(ex.length<1)ex.push(r.prompt.replace('{R}',r.Rtext))}
  console.log(t.id.padEnd(8),'fail',fail,'anchored',anch,'|',ex.join(' || '));}
 for(let n=2;n<=13;n++){const p=await RL.dailyPlan(n);console.log('D'+n,p.map(r=>r.title).join(', '))}
 let prev=null;for(let i=0;i<6;i++){const r=await RL.enduranceLap('x',i,prev);prev=r.tid;}
 console.log('endurance ok');
})().catch(e=>console.log('ERR',e));
