const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);for(const f of ['js/data.js','js/engine.js'])vm.runInContext(fs.readFileSync(R+f,'utf8'),ctx);
const RL=ctx.RL; const src=fs.readFileSync(R+'js/engine.js','utf8'); const GEO=new Set(src.match(/const GEO = new Set\(\[([^\]]*)\]/)[1].match(/'([^']+)'/g).map(x=>x.slice(1,-1)));
const TOP=eval('('+src.match(/const TOPIC = (\{[\s\S]*?\});/)[1]+')'); const FAM=eval('('+src.match(/const FAMILY = (\{[\s\S]*?\});/)[1]+')');const topic=t=>t.topic||TOP[t.id]||t.fam||FAM[t.ds]||t.ds;
const L=RL.T.filter(t=>!t.retired);
for(const g of [true,false]){const s=L.filter(t=>GEO.has(t.id)===g);const by={};s.forEach(t=>{const k=t.group+' / '+topic(t);(by[k]=by[k]||[]).push(t.id)});
console.log(g?'GEO':'NON-GEO',s.length,'templates',Object.keys(by).length,'topics');
const grp={};Object.entries(by).forEach(([k,v])=>{const G=k.split(' / ')[0];(grp[G]=grp[G]||[]).push(k.split(' / ')[1]+'('+v.length+')')});
for(const [G,v] of Object.entries(grp))console.log(' ',G,':',v.join(', '));}
