const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);
const R='/home/claude/redlinetrivia/';
for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
vm.runInContext(fs.readFileSync('/home/claude/redline/js/audit.js','utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
(async()=>{const t=ctx.RL.dayNumber();const counts={},byTpl={},few={},ex=[];const use={};let laps=0;
for(let n=t;n<=t+365;n++){const d=await ctx.RLAudit.day(n);for(const l of d){laps++;use[l.title]=(use[l.title]||0)+1;
 byTpl[l.title]=byTpl[l.title]||{n:0,min:1e9,sum:0};const b=byTpl[l.title];b.n++;b.min=Math.min(b.min,l.n);b.sum+=l.n;
 for(const f of l.flags){const k=f.replace(/"[^"]*"/,'"X"').replace(/\(.*\)/,'').replace(/\d+/,'N');counts[k]=(counts[k]||0)+1; if(ex.length<60)ex.push(`#${n} ${l.title}: ${l.q} :: ${f}`)}}}
console.log('laps',laps);console.log(JSON.stringify(counts));
for(const [k,v] of Object.entries(byTpl))console.log(k.padEnd(20),'uses',v.n,'min',v.min,'avg',Math.round(v.sum/v.n));
fs.writeFileSync('/tmp/audit_ex.txt',ex.join('\n'));})().catch(e=>console.log('ERR',e));
