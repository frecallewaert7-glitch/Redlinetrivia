const vm=require('vm'),fs=require('fs');const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync('/home/claude/redline/js/data.js','utf8'),ctx);
const D=ctx.RL_DATA;
const mt={c:[],r:D.PEAKS.map(p=>[p[0],p[3]||'',p[4]?[p[1],p[1]+20]:p[1],20,-1,p[2]])};
const pp={r:D.BIRTHS.map(b=>[b[0],'',b[1],30,b[2],''])};
const fl={r:D.FILMS.map(f=>[f[0],f[2]||'',f[1],30,''])};
for(const [n,o] of [['mountains',mt],['people',pp],['films',fl]]) fs.writeFileSync('/home/claude/fixtures/'+n+'.json',JSON.stringify(o));
console.log('ok');
