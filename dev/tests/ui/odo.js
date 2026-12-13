// UI walkthrough for odometer.html: node dev/tests/ui/cdp.js "file:///<repo>/odometer.html" 1100 900 0 dev/tests/ui/odo.js
await sleep(800);
await shot('/tmp/shots/o0_help.png');
await ev("document.querySelector('#help').close()"); await sleep(300);
await ev("localStorage.setItem('rlodo1:age','24')");
await shot('/tmp/shots/o1_guess.png');
// fake chat
await ev("(()=>{const C=__OD.Chat;C.on=true;C.ch='xqc';C.live=true;C.startRound('odo');['3k','5000','about 12,000','7.5k','lol 200','2 million','4000'].forEach((t,i)=>C.msg('u'+i,t));})()");
await ev("(()=>{const sl=document.querySelector('#sl');sl.value=520;sl.dispatchEvent(new Event('input'));})()"); await sleep(300);
await shot('/tmp/shots/o2_chat.png');
await ev("document.querySelector('#lock').click()"); await sleep(2600);
await full('/tmp/shots/o3_reveal.png');
// play a bullseye: set slider to the answer
await ev("document.querySelector('#next').click()"); await sleep(400);
await ev("(()=>{const n=__OD.G.cur.n,sl=document.querySelector('#sl');sl.value=Math.round((Math.log10(n)-1)/5*1000);sl.dispatchEvent(new Event('input'));document.querySelector('#lock').click();})()"); await sleep(2600);
await shot('/tmp/shots/o4_bull.png');
// lose three engines quickly
for (let k = 0; k < 3; k++) {
  await ev("document.querySelector('#next').click()"); await sleep(300);
  await ev("(()=>{const n=__OD.G.cur.n,sl=document.querySelector('#sl');sl.value=Math.log10(n)>3.5?0:1000;sl.dispatchEvent(new Event('input'));document.querySelector('#lock').click();})()"); await sleep(2400);
}
await shot('/tmp/shots/o5_blown.png');
await ev("document.querySelector('#next').click()"); await sleep(1500);
await full('/tmp/shots/o6_over.png');
await ev("document.querySelector('#toHL').click()"); await sleep(600);
await ev("(()=>{const C=__OD.Chat;['more','less','MORE!','h','l','more pls'].forEach((t,i)=>C.msg('v'+i,t));})()"); await sleep(200);
await shot('/tmp/shots/o7_hl.png');
await ev("document.querySelector('#more').click()"); await sleep(1500);
await shot('/tmp/shots/o8_hlrev.png');
console.log(await ev("JSON.stringify({w:__OD.W.length, st:localStorage.getItem('rlodo1:stats')})"));
