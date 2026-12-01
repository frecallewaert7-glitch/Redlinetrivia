const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder,performance};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['data.js','engine.js'])vm.runInContext(fs.readFileSync('/home/claude/redline/js/'+f,'utf8'),ctx);
const RL=ctx.RL;RL.setLoader(async p=>JSON.parse(fs.readFileSync('/home/claude/big/'+p,'utf8')));
(async()=>{let t=performance.now();for(const n of ['mountains','people','films'])await RL.ensure(n);console.log('load+index ms',Math.round(performance.now()-t));
 t=performance.now();let n=0;for(let s=0;s<40;s++){for(const id of ['peak','born','film']){if(RL.genRound(id,RL.rng(id+s)))n++;}}console.log('120 rounds ms',Math.round(performance.now()-t),'ok',n);
 t=performance.now();const p=await RL.dailyPlan(29);console.log('daily ms',Math.round(performance.now()-t),p.map(r=>r.prompt.replace('{R}',r.Rtext)));
 for(const q of ['mozart','beethovn','wolfgang amadeus mozzart','xqzv tralala','kilimanjaro','everest','matrix','the matirx']){t=performance.now();const ds=/kilim|ever/.test(q)?'mountains':/matr|matir/.test(q)?'films':'people';const r=RL.resolve(ds,q);console.log(q,'->',r.kind,r.e?r.e.name:r.list?r.list.length:'',Math.round(performance.now()-t)+'ms');}
})();
