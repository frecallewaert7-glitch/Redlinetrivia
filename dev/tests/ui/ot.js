// UI walkthrough for onetrack.html: node dev/tests/ui/cdp.js "file:///<repo>/onetrack.html" 420 900 0 dev/tests/ui/ot.js
// (photos and YouTube don't load offline; this checks flow, randomness, chat votes and safe mode)
await sleep(600);
await ev("localStorage.setItem('rlone1:safe','true')"); 
await ev("location.reload()"); await sleep(800);
await shot('/tmp/shots/t0_intro.png');
await ev("document.querySelector('#go').click()"); await sleep(400);
await ev("(()=>{const C=__OT.Chat;C.on=true;C.ch='xqc';C.live=true;C.startRound();['a','B','c lol','2','a','A!','hello','b'].forEach((t,i)=>C.msg('u'+i,t));})()"); await sleep(200);
await full('/tmp/shots/t1_scene.png');
for (let k = 0; k < 10; k++) {
  await ev("(()=>{const C=__OT.Chat;['a','b','a'].forEach((t,i)=>C.msg('u'+i,t));})()");
  await ev("document.querySelectorAll('.sv')[" + (k % 3) + "].click()"); await sleep(150);
  if (k === 0) await full('/tmp/shots/t2_kept.png');
  await ev("document.querySelector('#next').click()"); await sleep(200);
}
await full('/tmp/shots/t3_end.png');
const f1 = await ev("JSON.stringify(__OT.film)");
await ev("document.querySelector('#again').click()"); await sleep(300);
await ev("document.querySelector('#go').click()"); await sleep(300);
const f2 = await ev("JSON.stringify(__OT.film)");
console.log('film1', f1, '\nfilm2', f2, '\noverlap', JSON.parse(f1).filter(x => JSON.parse(f2).includes(x)).length);
