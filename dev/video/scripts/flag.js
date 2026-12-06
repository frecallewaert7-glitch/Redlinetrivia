await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
await ev(`(()=>{const n=document.querySelector('#no');if(n)n.style.visibility='hidden';scrollTo(0,0)})()`); await sleep(500);
const tapOpt = async fake => { await ev(`(()=>{const b=[...document.querySelectorAll('.opt')].find(x=>(x.dataset.s==='2')===${fake});b.scrollIntoView({block:'nearest'});})()`); await sleep(250);
  const p = await ev(`(()=>{const b=[...document.querySelectorAll('.opt')].find(x=>(x.dataset.s==='2')===${fake}).getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()`); await tapXY(p[0], p[1]); };
mark('start');
const plan = [true, true, true, false];
for (let r = 0; r < 4; r++) {
  mark('q' + (r + 1)); await sleep(r === 0 ? 3000 : 3400);
  await tapOpt(plan[r]); mark('a' + (r + 1)); await sleep(2700);
  if (r < 3) { await tap('#next'); await sleep(700); }
}
mark('end'); await sleep(2500);
