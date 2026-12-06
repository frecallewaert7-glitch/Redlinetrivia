await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
await ev(`(()=>{const n=document.querySelector('#no');if(n)n.style.visibility='hidden';scrollTo(0,0)})()`); await sleep(500);
const day = await ev(`fetch('data/pitboard.json').then(r=>r.json()).then(d=>d.days[54])`);
const submit = await ev(`(()=>{const b=document.querySelector('#radio button[type=submit],#radio button');return b?b.id||'':''})()`);
const guess = async v => { await tap('#g'); await sleep(150); await ev(`document.querySelector('#g').value=''`); await type(String(v), 110); await sleep(300);
  if (await ev(`!!document.querySelector('#radio button')`)) await tap('#radio button'); else await key('Enter'); await sleep(1500); };
mark('start');
const plans = [[60000, 140000, 110000, 116460], [2015, 2006, 2008]];
for (let b = 0; b < 2; b++) {
  mark('q' + (b + 1)); await sleep(1800);
  for (const v of plans[b]) { await guess(v); if (await ev(`!!document.querySelector('#next')`)) break; }
  mark('a' + (b + 1)); await sleep(2200);
  if (b < 1 && await ev(`!!document.querySelector('#next')`)) { await tap('#next'); await sleep(700); }
}
mark('end'); await sleep(2000);
