const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
const NEWIDS=process.argv[2].split(',');
(async()=>{for(const id of NEWIDS){const t=ctx.RL.TPL[id]; await Promise.all([t.ds,...(t.deps||[]),'countries'].map(ctx.RL.ensure)); const orig=t.redlines, oc=t.config;
 const ok=R0=>{ t.redlines=[R0]; t.config=r=>{const c=oc(r); delete c.R; const a=Object.assign({},c); a.anchors=null; a.prompt=c.prompt; return a}; let good=0; for(let s=0;s<25;s++){const g=ctx.RL.genRound(id,ctx.RL.rng(id+'q'+s)); if(g&&g.R===R0) good++;} t.redlines=orig; t.config=oc; return good; };
 const res=orig.map(R0=>{const g=ok(R0); if(g) return [R0,g]; for(const f of [0.99,1.01,0.98,1.02,0.97,1.03,0.95,1.05]){const x=+(R0*f).toPrecision(R0<10?3:3); if(ok(x)) return [R0,0,x];} return [R0,0,null];});
 console.log(id, res.map(x=>x[1]?x[0]:x[0]+'->'+x[2]).join(' '));}})();
