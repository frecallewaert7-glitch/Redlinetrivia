const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const src=fs.readFileSync(R+'js/engine.js','utf8'); const GEO=new Set(src.match(/const GEO = new Set\(\[([^\]]*)\]/)[1].match(/'([^']+)'/g).map(x=>x.slice(1,-1)));
const TOP=eval('('+src.match(/const TOPIC = (\{[\s\S]*?\});/)[1]+')'); const FAM={volcanoes:'mountains'}; const topic=t=>t.topic||TOP[t.id]||t.fam||t.ds;
const live=ctx.RL.T.filter(t=>!t.retired); const ng=live.filter(t=>!GEO.has(t.id)), g=live.filter(t=>GEO.has(t.id));
console.log('non-geo templates',ng.length,'topics',new Set(ng.map(topic)).size,'| geo templates',g.length,'topics',new Set(g.map(topic)).size);
