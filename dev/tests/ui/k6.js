// UI walkthrough for keepsix.html: node dev/tests/ui/cdp.js "file:///<repo>/keepsix.html" 420 900 0 dev/tests/ui/k6.js
await sleep(500);
await ev("localStorage.setItem('rlsix1:safe','true')"); await ev("location.reload()"); await sleep(800);
await full('/tmp/shots/k0_intro.png');
await ev("document.querySelector('#go').click()"); await sleep(300);
await ev("(()=>{const C=__K6.Chat;C.on=true;C.ch='xqc';C.live=true;C.startRound();['keep','KEEP!','pass','k','p','keep it'].forEach((t,i)=>C.msg('u'+i,t));})()"); await sleep(200);
await full('/tmp/shots/k1_month.png');
// 2000: keep the first 6 -> year ends in June, 6 months never heard
for (let i = 0; i < 6; i++) { await ev("document.querySelector('#keep').click()"); await sleep(120); }
await full('/tmp/shots/k2_year.png');
console.log('2000 state', await ev("JSON.stringify(__K6.state)"));
await ev("document.querySelector('#next').click()"); await sleep(300);
// 2001: pass until forced to keep the rest
for (let i = 0; i < 12; i++) { const forced = await ev("document.querySelector('#pass').disabled"); if (!await ev("!!document.querySelector('#keep')")) break; await ev(forced ? "document.querySelector('#keep').click()" : "document.querySelector('#pass').click()"); await sleep(120); if (i === 6) await full('/tmp/shots/k3_forced.png'); }
console.log('2001 state', await ev("JSON.stringify(__K6.state)"));
await ev("document.querySelector('#next').click()"); await sleep(300);
// 2002: pass 2, keep 1, rewind one passed, keep rest as needed
await ev("document.querySelector('#pass').click()"); await sleep(120);
await ev("document.querySelector('#pass').click()"); await sleep(120);
await ev("document.querySelector('#keep').click()"); await sleep(120);
await ev("document.querySelector('#rw').click()"); await sleep(200);
await shot('/tmp/shots/k4_rewind.png');
await ev("document.querySelector('#rwD .pick').click()"); await sleep(200);
for (let i = 0; i < 12; i++) { if (!await ev("!!document.querySelector('#keep')")) break; await ev("document.querySelector('#keep').click()"); await sleep(120); }
console.log('2002 state', await ev("JSON.stringify(__K6.state)"));
await ev("document.querySelector('#next').click()"); await sleep(300);
await full('/tmp/shots/k5_end.png');
console.log('kept total', await ev("__K6.all.filter(x=>x.d!=='p').length"));
