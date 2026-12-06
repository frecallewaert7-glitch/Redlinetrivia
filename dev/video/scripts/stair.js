await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
await ev(`(()=>{const n=document.querySelector('#no');if(n)n.style.visibility='hidden';window.scrollTo(0,0)})()`); await sleep(600);
const plan = ['X', '11', 'Bat', 'Sake', ['Draco'], 'Sierra', 'Arsenal', 'Victoria'];
mark('start');
for (let k = 0; k < 8; k++) {
  mark('q' + (k + 1)); await sleep(k < 2 ? 700 : 1100);
  const a = Array.isArray(plan[k]) ? plan[k][0] : plan[k];
  await tap('#ans'); await sleep(180);
  for (let t = 0; t < 3; t++) { await type(a, k < 2 ? 150 : 105); const v = await ev(`document.querySelector('#ans').value`); if (v.replace(/\s/g,'').length === a.length) break; await ev(`(()=>{const i=document.querySelector('#ans');i.value='';i.dispatchEvent(new Event('input'))})()`); await sleep(200); }
  await sleep(300); await tap('#go'); mark('a' + (k + 1)); await sleep(Array.isArray(plan[k]) ? 2300 : 1400);
  for (let w = 0; w < 20 && !(await ev(`!!document.querySelector('#next')`)); w++) await sleep(150);
  if (await ev(`!!document.querySelector('#next')`)) { await tap('#next'); await sleep(450); }
}
mark('end'); await sleep(4500);
