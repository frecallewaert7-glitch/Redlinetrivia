// Radar Trap walkthrough (preview day 1): tap on the place with a tight trap, then far away, then medium near, etc.
await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
const day = await ev(`fetch('data/radar.json').then(r=>r.json()).then(d=>d.days[0])`);
await shot('/tmp/shots/r0.png');
// tap at lat/lon offset (degrees), through real pointer events on the svg
const tap = (lat, lon) => ev(`(()=>{const s=document.querySelector('#map');const vb=s.viewBox.baseVal;const r=s.getBoundingClientRect();const k=1000/360;
  const x=((${lon})+180)*k, y=(84-(${lat}))*k; const cx=r.left+(x-vb.x)/vb.width*r.width, cy=r.top+(y-vb.y)/vb.height*r.height;
  const o={bubbles:true,clientX:cx,clientY:cy,pointerId:1,button:0};s.dispatchEvent(new PointerEvent('pointerdown',o));s.dispatchEvent(new PointerEvent('pointerup',o));
  return [Math.round(cx),Math.round(cy),document.querySelector('#lock').disabled]})()`);
const size = z => ev(`document.querySelector('.size[data-z="${z}"]').click()`);
const lock = () => ev(`document.querySelector('#lock').click()`);
const plan = [['t', 0.5, 0.5], ['m', 25, 30], ['w', 3, 3], ['m', 4, -2], ['t', 1, 1]];
for (let i = 0; i < 5; i++) {
  const t = day[i], [z, dlat, dlon] = plan[i];
  await size(z); console.log(i + 1, t.p, JSON.stringify(await tap(t.lat + dlat, t.lon + dlon))); await sleep(300);
  if (i === 0) await shot('/tmp/shots/r1.png');
  await lock(); await sleep(1100);
  if (i < 2) await full('/tmp/shots/r' + (i + 2) + '.png');
  console.log('  ', await ev(`document.querySelector('.msg .v').textContent + ' · ' + document.querySelector('.msg .s').textContent`));
  await ev(`document.querySelector('#next').click()`); await sleep(600);
}
await sleep(800); await full('/tmp/shots/rdone.png');
console.log('score', await ev(`document.querySelector('#bigPts').textContent`), await ev(`document.querySelector('.emo').textContent`));
