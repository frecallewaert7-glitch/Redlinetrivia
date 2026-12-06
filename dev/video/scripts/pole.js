await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
await ev(`(()=>{const n=document.querySelector('#no');if(n)n.style.visibility='hidden';scrollTo(0,0)})()`); await sleep(500);
mark('start');
for (let g = 0; g < 2; g++) {
  mark('q' + (g + 1)); await sleep(1800);
  const its = await ev(`[...document.querySelectorAll('#tray .car')].map(c=>+c.dataset.it).sort((a,b)=>a-b)`);
  const order = g === 0 ? its : [its[0], its[2], its[1], its[3], its[4]];
  for (const it of order) { await tap(`#tray .car[data-it="${it}"]`); await sleep(650); }
  await sleep(500); await tap('#go'); mark('a' + (g + 1)); await sleep(3600);
  if (g < 1) { await tap('#next'); await sleep(700); }
}
mark('end'); await sleep(2000);
