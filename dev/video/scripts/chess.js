await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
await ev(`(()=>{const n=document.querySelector('#no');if(n)n.style.visibility='hidden';scrollTo(0,0)})()`); await sleep(500);
const P = await ev(`fetch('data/chess.json').then(r=>r.json()).then(d=>d.days[59])`);
const sq = s => (8 - +s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
const mv = async m => { await tap(`.sq[data-i="${sq(m.slice(0, 2))}"]`); await sleep(500); await tap(`.sq[data-i="${sq(m.slice(2, 4))}"]`); await sleep(400); if (m[4]) await tap(`.promo button[data-p="${m[4]}"]`).catch(() => {}); };
mark('start'); await sleep(2200);
await mv(P.key); mark('key'); await sleep(2200);
await mv(P.mates[0]); mark('mate'); await sleep(3000);
mark('end');
