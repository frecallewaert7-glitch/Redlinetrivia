const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';
(async()=>{const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));const last={};let same=0,tot=0,samePrompt=0;const seen=new Map();let dupPrompt30=0;const shapes={};
for(let n=4;n<=369;n++){const p=await ctx.RL.dailyPlan(n);const sh={};for(const r of p){const full=r.prompt.replace('{R}',r.Rtext);if(last[r.tid]){tot++;if(last[r.tid].R===r.R){same++;ctx.__rep=(ctx.__rep||{});ctx.__rep[r.tid]=(ctx.__rep[r.tid]||0)+1;if(same<6)console.log(n,r.tid,r.prompt,r.R,last[r.tid].prompt)}}last[r.tid]=r;if(seen.has(full)&&n-seen.get(full)<60)dupPrompt30++;seen.set(full,n);}
 const yrs=p.filter(r=>r.fmt==='year').length;shapes[yrs]=(shapes[yrs]||0)+1;}
console.log(JSON.stringify(ctx.__rep));console.log('consecutive same limit',same,'of',tot,'| identical question within 60 days',dupPrompt30,'| days by # of plain year laps',JSON.stringify(shapes))})();
