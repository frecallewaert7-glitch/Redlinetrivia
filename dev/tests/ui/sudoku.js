// Sudoku walkthrough: enter a wrong number (clash), then fill every empty cell from the solution
await ev(`document.querySelector('dialog[open]')?.close()`); await sleep(500);
const P = await ev(`fetch('data/sudoku.json').then(r=>r.json()).then(d=>d.days[0])`);
const empties = [...P.p].map((c, i) => c === '0' ? i : -1).filter(i => i >= 0);
const put = (i, n) => ev(`(()=>{document.querySelector('.cell[data-i="${i}"]').click();document.querySelector('#pad button[data-n="${n}"]').click();})()`);
const i0 = empties[0], clash = P.s[[...Array(9).keys()].map(c => Math.floor(i0 / 9) * 9 + c).find(j => P.p[j] !== '0')];
await put(i0, clash); await sleep(200); console.log('clash shown:', await ev(`document.querySelector('.cell[data-i="${i0}"]').classList.contains('bad')`));
await shot('/tmp/shots/s0.png');
for (const i of empties) await put(i, P.s[i]);
await sleep(900); console.log(await ev(`document.querySelector('.fin h2')?.textContent + ' ' + document.querySelector('.fin .pts')?.textContent`));
await full('/tmp/shots/s1.png');
