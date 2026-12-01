const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);
const R='/home/claude/redlinetrivia/';
for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{const RL=ctx.RL,t=RL.dayNumber();let rep1=0,rep2=0,fallback=0,laps=0,minN=1e9;const byT={};let prev=[],prev2=[];const samples=[];
for(let n=t;n<=t+365;n++){const tp=RL.dailyTemplates(n).chosen.map(x=>x.id);const plan=await RL.dailyPlan(n);
 plan.forEach((r,i)=>{laps++;if(r.tid!==tp[i])fallback++;const b=byT[r.title]=byT[r.title]||{n:0,min:1e9};b.n++;b.min=Math.min(b.min,r.nUnder);});
 rep1+=tp.filter(x=>prev.includes(x)).length;rep2+=tp.filter(x=>prev2.includes(x)).length;prev2=prev;prev=tp;
 if(n<t+3)samples.push('#'+n+' '+plan.map(r=>r.prompt.replace('{R}',r.Rtext)+' ['+r.nUnder+']').join(' | '));}
console.log('laps',laps,'fallbacks',fallback,'same type as yesterday',rep1,'same as 2 days ago',rep2);
for(const [k,v] of Object.entries(byT))console.log(k.padEnd(20),v.n,'min',v.min);
console.log(samples.join('\n'));})().catch(e=>console.log('ERR',e));
