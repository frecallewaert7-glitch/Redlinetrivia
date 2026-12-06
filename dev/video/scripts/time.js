await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
await ev(`(()=>{const n=document.querySelector('#no');if(n)n.style.visibility='hidden';scrollTo(0,0)})()`); await sleep(500);
const day = await ev(`fetch('data/timetrial.json').then(r=>r.json()).then(d=>d.days[59])`);
mark('start'); await sleep(1500);
await tap('#startB'); mark('go'); await sleep(900);
const offs = [3, -2, 1, 0, -1, 2];
for (let i = 0; i < 6; i++) {
  await tap(`.ev[data-i="${i}"]`); await sleep(450);
  const r = await rect('#road'); const y = day.e[i].y + offs[i];
  await tapXY(r[0] - r[2] / 2 + (y - day.lo) / (day.hi - day.lo) * r[2], r[1]); await sleep(750);
}
await sleep(500); await tap('#go'); mark('done'); await sleep(3500);
mark('end'); await sleep(1500);
