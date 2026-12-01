const fs=require('fs');const R=()=>Math.random();const syl=['ka','to','ri','mon','van','ber','la','zu','sch','el','ne','gor','ish','ta','lo','vi','dra','kin'];
const nm=n=>Array.from({length:n},()=>syl[Math.floor(R()*syl.length)]).join('');const cap=s=>s[0].toUpperCase()+s.slice(1);
const fix=JSON.parse(fs.readFileSync('/home/claude/fixtures/people.json'));const ppl=fix.r.map(r=>[r[0],r[1],r[2],r[3]+200,r[4],'X']);
for(let i=0;i<52000;i++)ppl.push([cap(nm(2))+' '+cap(nm(3)),R()<.3?cap(nm(3)):'',1400+Math.floor(R()*600),Math.floor(8+R()*60),'casw'[Math.floor(R()*4)],'Land']);
const mf=JSON.parse(fs.readFileSync('/home/claude/fixtures/mountains.json'));const mt=mf.r.map(r=>[r[0],r[1],r[2],r[3]+200,-1,r[5]]);
for(let i=0;i<21500;i++)mt.push(['Mount '+cap(nm(3)),'',Math.round(200+R()*8000),Math.floor(3+R()*40),-1,['EU','AS','AF','NA','SA','OC'][Math.floor(R()*6)]]);
const ff=JSON.parse(fs.readFileSync('/home/claude/fixtures/films.json'));const fl=ff.r.map(r=>[r[0],r[1],r[2],r[3]+200,r[4]]);
for(let i=0;i<28000;i++)fl.push(['The '+cap(nm(3)),'',1900+Math.floor(R()*126),Math.floor(10+R()*40),cap(nm(2))]);
fs.writeFileSync('/home/claude/big/data/people.json',JSON.stringify({r:ppl}));fs.writeFileSync('/home/claude/big/data/mountains.json',JSON.stringify({c:[],r:mt}));fs.writeFileSync('/home/claude/big/data/films.json',JSON.stringify({r:fl}));
