const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';
(async()=>{const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));await ctx.RL.ensure('bridges');await ctx.RL.ensure('buildings');
const r=ctx.RL.genRound('bridgeFlip',ctx.RL.rng('zz'),3,R=>R===-1000||R===-2000);console.log(r&&r.R);
const c={};for(let i=0;i<40;i++){const x=ctx.RL.genRound('bridgeFlip',ctx.RL.rng('q'+i));c[x.R]=(c[x.R]||0)+1}console.log(c)})();
