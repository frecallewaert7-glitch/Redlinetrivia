const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
ctx.RL.setLoader(async p=>JSON.parse(fs.readFileSync(R+p,'utf8')));
const spec=JSON.parse(process.argv[2]);
(async()=>{for(const [id,list] of Object.entries(spec)){const t=ctx.RL.TPL[id]; await Promise.all([t.ds,...(t.deps||[]),'countries'].map(ctx.RL.ensure)); const orig=t.redlines, oc=t.config;
 const ok=R0=>{ t.redlines=[R0]; t.config=r=>{const c=oc(r); delete c.R; return Object.assign({},c,{anchors:null})}; let good=0; for(let s=0;s<25;s++){const g=ctx.RL.genRound(id,ctx.RL.rng(id+'q'+s)); if(g&&g.R===R0) good++;} t.redlines=orig; t.config=oc; return good; };
 const sig=(x,d)=>+x.toPrecision(d); const out=[];
 for(const R0 of list){ if(ok(R0)){out.push(R0);continue;} let found=null; for(const d of [2,3]) { for(const f of [0.95,1.05,0.9,1.1,0.97,1.03,0.85,1.15]){const x=sig(R0*f,d); if(!out.includes(x)&&!list.includes(x)&&ok(x)){found=x;break;}} if(found) break;} if(found) out.push(found); }
 console.log(JSON.stringify([id,[...new Set(out)].sort((a,b)=>a-b)]));}})();
