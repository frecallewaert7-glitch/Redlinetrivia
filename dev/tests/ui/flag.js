// Red Flag walkthrough: right, right, wrong, right, right, then the result screen
const pick = fake => ev(`(()=>{const b=[...document.querySelectorAll('.opt')];const t=b.find(x=>(x.dataset.s==='2')===${fake});t.click();return document.querySelector('.msg .v')?.textContent})()`);
const next = () => ev(`document.querySelector('#next').click()`);
await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(600);
await shot('/tmp/shots/f0.png');
console.log(1, await pick(true)); await sleep(500); await shot('/tmp/shots/f1.png'); await next(); await sleep(500);
console.log(2, await pick(true)); await sleep(500); await next(); await sleep(500);
console.log(3, await pick(false)); await sleep(450); await shot('/tmp/shots/f3.png'); await next(); await sleep(500);
await ev(`document.querySelector('#clockBtn').click()`); await sleep(600); await shot('/tmp/shots/f4relax.png');
console.log(4, await pick(true)); await sleep(300); await next(); await sleep(400);
console.log(5, await pick(true)); await sleep(300); await next(); await sleep(1200);
await full('/tmp/shots/fdone.png');
console.log('score', await ev(`document.querySelector('#bigPts').textContent`), await ev(`document.querySelector('.emo').textContent`));
