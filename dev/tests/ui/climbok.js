// Staircase: answer every step of the previewed day correctly
await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(400);
const n = await ev(`+new URLSearchParams(location.search).get('preview')||1`);
const P = await ev(`fetch('data/staircase.json').then(r=>r.json()).then(d=>d.puzzles[(${n}-1)%d.puzzles.length])`);
for (let k = 0; k < 8; k++) {
  const r = await ev(`(()=>{const i=document.querySelector('#ans');i.value=${JSON.stringify(P[k].a[0])};i.dispatchEvent(new Event('input'));document.querySelector('#go').click();return document.querySelector('.msg .v')?.textContent||''})()`);
  console.log(k + 1, P[k].a[0], '→', r); await sleep(800);
  await ev(`document.querySelector('#next')?.click()`); await sleep(400);
}
await sleep(800); await shot('/tmp/shots/climbok.png');
console.log('end:', await ev(`(document.querySelector('dialog[open]')||document.body).innerText.slice(0,160).replace(/\\s+/g,' ')`));
