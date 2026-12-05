// Time Trial walkthrough (preview day 1): start, place five events near their year (one unplaced), nudge one with +, cross the line
await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(500);
const day = await ev(`fetch('data/timetrial.json').then(r=>r.json()).then(d=>d.days[0])`);
await shot('/tmp/shots/t0.png');
await ev(`document.querySelector('#startB').click()`); await sleep(400);
const offs = [0, 3, -6, 12, 1, null];
for (let i = 0; i < 6; i++) {
  if (offs[i] == null) continue;
  const y = day.e[i].y + offs[i];
  await ev(`(()=>{const c=document.querySelector('.ev[data-i="${i}"]');c.click();})()`); await sleep(120);
  await ev(`(()=>{const r=document.querySelector('#road');const b=r.getBoundingClientRect();const x=b.left+(${y}-${day.lo})/(${day.hi}-${day.lo})*b.width;
    r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:x,clientY:b.top+20,pointerId:1,button:0}));})()`); await sleep(150);
}
await ev(`document.querySelector('.ev[data-i="1"] button[data-d="1"]')?.click()`); await sleep(200);
await shot('/tmp/shots/t1.png');
console.log('placed', JSON.stringify(await ev(`[...document.querySelectorAll('.pin')].map(p=>p.querySelector('.yr').textContent)`)), 'clock', await ev(`document.querySelector('#led').textContent`));
await ev(`document.querySelector('#go').click()`); await sleep(1500);
await full('/tmp/shots/t2.png');
console.log(await ev(`document.querySelector('.msg .v').textContent + ' · ' + document.querySelector('.msg .s').textContent`), JSON.stringify(await ev(`document.querySelector('.emo').textContent`)));
console.log(day.e.map(e => e.y + ' ' + e.l).join(' | '));
