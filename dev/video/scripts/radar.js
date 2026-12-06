await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
await ev(`(()=>{const n=document.querySelector('#no');if(n)n.style.visibility='hidden';scrollTo(0,0)})()`); await sleep(500);
const day = await ev(`fetch('data/radar.json').then(r=>r.json()).then(d=>d.days[59])`);
const xy = (lat, lon) => ev(`(()=>{const s=document.querySelector('#map');const vb=s.viewBox.baseVal;const r=s.getBoundingClientRect();const k=1000/360;
  const x=((${lon})+180)*k, y=(84-(${lat}))*k; return [r.left+(x-vb.x)/vb.width*r.width, r.top+(y-vb.y)/vb.height*r.height, r.top, r.bottom]})()`);
const plan = [['m', 0.6, -0.8], ['t', 0.3, 0.4], ['t', 3.2, 3.5], ['m', 0.8, 0.5]];
mark('start');
for (let i = 0; i < 4; i++) {
  const t = day[i], [z, dla, dlo] = plan[i];
  mark('q' + (i + 1)); await sleep(1500);
  await tap(`.size[data-z="${z}"]`); await sleep(500);
  let p = await xy(t.lat + dla, t.lon + dlo);
  const box = await rect('#map');
  if (p[0] < box[0] - box[2] / 2 + 20 || p[0] > box[0] + box[2] / 2 - 20) { // off-screen: drag the map so the place comes into view
    const sx = box[0], sy = box[1], dx = Math.max(-box[2] * 0.8, Math.min(box[2] * 0.8, box[0] - p[0]));
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: sx, y: sy, button: 'left', buttons: 1, clickCount: 1 });
    for (let s2 = 1; s2 <= 14; s2++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: sx + dx * s2 / 14, y: sy, button: 'left', buttons: 1 }); await sleep(30); }
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: sx + dx, y: sy, button: 'left', buttons: 0, clickCount: 1 }); await sleep(700);
    p = await xy(t.lat + dla, t.lon + dlo);
  }
  await tapXY(p[0], p[1]); await sleep(900);
  await tap('#lock'); mark('a' + (i + 1)); await sleep(2600);
  if (i < 3) { await tap('#next'); await sleep(700); }
}
mark('end'); await sleep(2000);
