const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);
const R='/home/claude/redlinetrivia/';for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const src=fs.readFileSync('newq2.js','utf8');eval(src.slice(src.indexOf('let seed'),src.indexOf('(async()')));
(async()=>{const RL=ctx.RL;const FAM={volcanoes:'mountains',athletes:'people',discovery:'elements',hosts:'cities'};const last={};let gaps=[];const shapes={};
 for(let n=1;n<=120;n++){const ch=RL.dailyTemplates(n).chosen;for(const t of ch){const f=FAM[t.ds]||t.ds;if(last[f]!==undefined)gaps.push(n-last[f]);last[f]=n;}
  if(n>=3&&n<=16){const p=await RL.dailyPlan(n);console.log('Day',n);p.forEach(r=>console.log('   ',r.prompt.replace('{R}',r.Rtext)))}}
 const g={};gaps.forEach(x=>g[x]=(g[x]||0)+1);console.log('family gaps',JSON.stringify(g));})().catch(e=>console.log('ERR',e));
