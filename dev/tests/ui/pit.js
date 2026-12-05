// Pit Board walkthrough (preview day 1): board 1 two misses then a hit, board 2 six misses, board 3 hit on lap 1
await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(500);
const day = await ev(`fetch('data/pitboard.json').then(r=>r.json()).then(d=>d.days[0])`);
const g = v => ev(`(()=>{const i=document.querySelector('#g');i.value=${JSON.stringify(String(v))};document.querySelector('#radio').requestSubmit();return document.querySelector('#laps')?.lastElementChild?.textContent.replace(/\\s+/g,' ')})()`);
const q1 = day[0], span = q1.hi - q1.lo;
await shot('/tmp/shots/b0.png');
console.log(await g(Math.round(q1.lo + span * 0.1))); await sleep(400);
console.log(await g(Math.round(q1.hi - span * 0.05))); await sleep(600); await shot('/tmp/shots/b1.png');
await g(q1.a); await sleep(700); await full('/tmp/shots/b2.png');
console.log(await ev(`document.querySelector('.msg .v').textContent`));
await ev(`document.querySelector('#next').click()`); await sleep(400);
const q2 = day[1];
for (let i = 0; i < 6; i++) { await g(q2.a + (q2.tol + 1 + i * 3) * (i % 2 ? 1 : -1) * (q2.yr ? 1 : 2)); await sleep(250); }
await sleep(500); await shot('/tmp/shots/b3.png');
console.log(await ev(`document.querySelector('.msg .v').textContent + ' ' + document.querySelector('.msg .s').textContent`));
await ev(`document.querySelector('#next').click()`); await sleep(400);
await g(day[2].a); await sleep(700);
await ev(`document.querySelector('#next').click()`); await sleep(1300);
await full('/tmp/shots/bdone.png');
console.log('score', await ev(`document.querySelector('#bigPts').textContent`), JSON.stringify(await ev(`document.querySelector('.emo').textContent`)));
