const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
const ids=require('/home/claude/build/wave5.ids.json').all.filter(i=>!/^(disc|film)_/.test(i)).concat(['disc_oasis','film_rockyandcreed','film_middleearth']);
(async()=>{for(const id of ids){const t=ctx.RL.TPL[id];await Promise.all([t.ds,'countries'].map(ctx.RL.ensure));const r=ctx.RL.genRound(id,ctx.RL.rng('x'+id));console.log(id.padEnd(9),r?r.prompt+'  ['+r.nUnder+' valid]':'NONE');}})();
