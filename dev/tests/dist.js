const vm=require('vm'),fs=require('fs');const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['data.js','engine.js'])vm.runInContext(fs.readFileSync('/home/claude/redline/js/'+f,'utf8'),ctx);
const C=ctx.RL.DS.countries,by=n=>C.find(e=>e.name===n);
function hav(a,b,c,d){const R=6371,t=Math.PI/180,x=Math.sin((c-a)*t/2)**2+Math.cos(a*t)*Math.cos(c*t)*Math.sin((d-b)*t/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const pairs=[['France','United Kingdom',344],['France','Italy',1106],['United States','Canada',735],['Japan','China',2100],['Spain','Portugal',503],['Egypt','Saudi Arabia',1620],['Australia','New Zealand',2326],['Argentina','Uruguay',205],['Russia','Ukraine',756],['India','Nepal',805],['Thailand','Cambodia',530],['Germany','Poland',517],['Kenya','Ethiopia',1160],['Brazil','Argentina',2335],['Mexico','Guatemala',1060],['Turkey','Greece',830],['Iran','Iraq',690]];
for(const [a,b,k] of pairs){const A=by(a),B=by(b);const d=hav(A.lat,A.lon,B.lat,B.lon);console.log(a.padEnd(14),b.padEnd(14),Math.round(d),'expected ~',k,Math.abs(d-k)/k>0.03?'  <-- CHECK':'')}
