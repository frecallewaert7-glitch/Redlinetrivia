const type = async v => ev(`(()=>{const i=document.querySelector('#ans');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input'));document.querySelector('#go').click();return document.querySelector('.msg .v')?.textContent||document.querySelector('#hintLine')?.textContent})()`);
const next = () => ev(`document.querySelector('#next').click()`);
await shot('/tmp/shots/s0.png');
console.log(1, await type('5')); await sleep(700); await shot('/tmp/shots/s1.png'); await next();
console.log(2, await type('ZZ')); await sleep(450); await shot('/tmp/shots/s2mid.png'); await sleep(700); await next();
await ev(`document.querySelector('#rev').click()`); await shot('/tmp/shots/s3hint.png');
console.log(3, await type('YEN')); await sleep(800); await next();
for (const a of ['IRAQ','EARTH']) { console.log(a, await type(a)); await sleep(650); await next(); }
console.log(6, await type('SPAINX'.slice(0,6))); await shot('/tmp/shots/s6try.png'); console.log(6, await type('FRANCE')); await sleep(650); await next();
console.log(7, await type('PACIFIC')); await sleep(650); await next();
console.log(8, await type('HARRISON')); await sleep(900); await shot('/tmp/shots/s8.png'); await next(); await sleep(400);
await full('/tmp/shots/sdone.png');
console.log('share:', await ev(`(${'()=>{'}return document.querySelector('.emo').textContent})()`));
