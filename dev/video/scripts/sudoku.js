await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(700);
await ev(`(()=>{const n=document.querySelector('#no');if(n)n.style.visibility='hidden';scrollTo(0,0)})()`); await sleep(500);
const P = await ev(`fetch('data/sudoku.json').then(r=>r.json()).then(d=>d.days[59])`);
const empties = [...P.p].map((c, i) => c === '0' ? i : -1).filter(i => i >= 0);
mark('start'); await sleep(1200);
for (const i of empties.slice(0, 7)) { await tap(`.cell[data-i="${i}"]`); await sleep(300); await tap(`#pad button[data-n="${P.s[i]}"]`); await sleep(450); }
mark('end'); await sleep(1500);
