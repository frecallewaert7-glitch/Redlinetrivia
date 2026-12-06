// Chess walkthrough: wrong first move, then the key, then the mate
await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(500);
const P = await ev(`fetch('data/chess.json').then(r=>r.json()).then(d=>d.days[((+new URLSearchParams(location.search).get('preview')||1)-1)%d.days.length])`);
await shot('/tmp/shots/c0.png');
const sq = s => (8 - +s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
const click = i => ev(`document.querySelector('.sq[data-i="${i}"]').click()`);
const mv = async m => { await click(sq(m.slice(0, 2))); await sleep(150); await click(sq(m.slice(2, 4))); await sleep(200); if (m[4]) { await ev(`document.querySelector('.promo button[data-p="${m[4]}"]')?.click()`); } };
const wrong = P.legal0.find(m => m !== P.key && !m.startsWith(P.key.slice(0, 4)));
await mv(wrong); await sleep(300); console.log('after wrong:', await ev(`document.querySelector('#status').textContent`)); await sleep(1000);
await mv(P.key); await sleep(1300); console.log('after key:', await ev(`document.querySelector('#status').textContent`)); await shot('/tmp/shots/c1.png');
await mv(P.mates[0]); await sleep(900); console.log('after mate:', await ev(`document.querySelector('#status').textContent`), await ev(`document.querySelector('.moves')?.textContent`));
await full('/tmp/shots/c2.png');
