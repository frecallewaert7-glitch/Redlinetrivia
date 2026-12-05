// Pole Position walkthrough: grid 1 in the right order, grid 2 in tray order, grid 3 reversed; then the result screen
await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(600);
await shot('/tmp/shots/p0.png');
const fill = mode => ev(`(()=>{const cars=[...document.querySelectorAll('#tray .car')];const its=cars.map(c=>+c.dataset.it);
  const m=${JSON.stringify(mode)};const want=m==='right'?its.slice().sort((a,b)=>a-b):m==='rev'?its.slice().sort((a,b)=>b-a):its;
  for(const it of want){const c=document.querySelector('#tray .car[data-it="'+it+'"]');c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,clientX:5,clientY:5}));document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:5,clientY:5}));}
  return document.querySelector('#go').disabled})()`);
console.log('go disabled after fill:', await fill('right')); await sleep(300); await shot('/tmp/shots/p1.png');
await ev(`document.querySelector('#go').click()`); await sleep(2600); await full('/tmp/shots/p2.png');
console.log(await ev(`document.querySelector('.msg .v').textContent`));
await ev(`document.querySelector('#next').click()`); await sleep(500);
await fill('tap'); await ev(`document.querySelector('#go').click()`); await sleep(2600);
console.log(await ev(`document.querySelector('.msg .v').textContent`));
await ev(`document.querySelector('#next').click()`); await sleep(500);
await fill('rev'); await ev(`document.querySelector('#go').click()`); await sleep(2600); await shot('/tmp/shots/p3.png');
await ev(`document.querySelector('#next').click()`); await sleep(1300);
await full('/tmp/shots/pdone.png');
console.log('score', await ev(`document.querySelector('#bigPts').textContent`), JSON.stringify(await ev(`document.querySelector('.emo').textContent`)));
