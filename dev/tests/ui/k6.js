// UI walkthrough for keepsix.html: node dev/tests/ui/cdp.js "file:///<repo>/keepsix.html" 900 1000 0 dev/tests/ui/k6.js
await sleep(500);
await ev("localStorage.setItem('rlsix1:safe','true')"); await ev("location.reload()"); await sleep(800);
await ev("document.querySelector('#go').click()"); await sleep(300);
await ev("(()=>{const C=__K6.Chat;C.on=true;C.ch='xqc';C.live=true;C.startRound();['keep','KEEP!','pass','k','p','keep it'].forEach((t,i)=>C.msg('u'+i,t));})()"); await sleep(200);
// 1973: pass, keep, keep, pass -> screenshot mid-year
const click = s => ev(`document.querySelector('${s}').click()`);
await click('.keep'); await sleep(100); await click('.pass'); await sleep(100); await click('.keep'); await sleep(100); await click('.pass'); await sleep(100);
await full('/tmp/shots/k1_mid.png');
// rewind the passed February
await click('.rwb'); await sleep(150);
// keep until full (3 more)
for (let i = 0; i < 3; i++) { await click('.keep'); await sleep(100); }
await full('/tmp/shots/k2_full.png');
// hear two missed months, then skip
await click('#nextM'); await sleep(100); await click('#nextM'); await sleep(100); await click('#skip'); await sleep(200);
await full('/tmp/shots/k3_year.png');
console.log('1973', await ev("JSON.stringify(__K6.state)"));
await click('#nextY'); await sleep(200);
// 1974: pass until forced
for (let i = 0; i < 12; i++) { if (!await ev("!!document.querySelector('.keep')")) break; const forced = await ev("document.querySelector('.pass').disabled"); await click(forced ? '.keep' : '.pass'); await sleep(100); }
console.log('1974', await ev("JSON.stringify(__K6.state)"));
await full('/tmp/shots/k4_forced.png');
await click('#nextY'); await sleep(200);
for (let i = 0; i < 6; i++) { await click('.keep'); await sleep(100); }
await click('#skip'); await sleep(200);
console.log('1975', await ev("JSON.stringify(__K6.state)"));
await click('#nextY'); await sleep(300);
await full('/tmp/shots/k5_end.png');
