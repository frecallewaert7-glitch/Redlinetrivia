// TikTok promo (Dec 2026): hook, all 9 games in ~3 s each, end card. 1080×1920, 60 fps.
// Render: node dev/video/vrec.mjs dev/video/tiktok1.mjs /home/claude/vid/tt1   (add "stills" to check frames only)
const PH = {
  hub: '/index.html', brake: '/brakepoint.html?vdoff=50', radar: '/radar.html?vdoff=60', flag: '/redflag.html?vdoff=22',
  stair: '/staircase.html?vdoff=46', pit: '/pitboard.html?vdoff=53', time: '/timetrial.html?vdoff=58', pole: '/pole.html?vdoff=48',
  chess: '/chess.html?vdoff=58', sudoku: '/sudoku.html?vdoff=58',
};
const C = { brake: '#ff3b3b', radar: '#2de2c2', flag: '#b77bff', stair: '#3ee08b', pit: '#ff8a1f', time: '#4aa8ff', pole: '#a6e22e', chess: '#e0b93a', sudoku: '#ff6fb5' };

export default async ({ ev, pev, D, wait, still, scene, ready, rectOf, tap, tapXY, type, key, drag, wheel, sleep }) => {
  for (const [k, u] of Object.entries(PH)) await D(`add('${k}', '${u}')`);
  for (const k of Object.keys(PH)) await ready(k);
  await sleep(1500); // fonts and data files (real time; the clocks are still at 0)
  const cap = (chip, color, text) => D(`cap(${JSON.stringify(chip)}, ${JSON.stringify(color)}, ${JSON.stringify(text)})`);
  const clean = k => pev(k, `document.querySelector('dialog[open]')?.close(); const n=document.querySelector('#no'); if(n) n.style.visibility='hidden'; scrollTo(0,0);`);
  const at = (k, sel, off = 8) => pev(k, `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(e)scrollTo(0, scrollY + e.getBoundingClientRect().top - ${off})})()`);
  const glide = async (k, sel, off = 8, ms = 450) => { await pev(k, `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(e)__vscroll(scrollY + e.getBoundingClientRect().top - ${off}, ${ms})})()`); };
  const until = async (k, js, max = 6000) => { for (let t = 0; t < max && !(await pev(k, js)); t += 50) await wait(50); };

  // ---------- prep: bring every game to the moment we want to film (nothing is saved) ----------
  const prep = async (k, fn) => { await D(`show('${k}', true)`); await wait(200); await fn(); await wait(200); };
  await prep('hub', async () => { await pev('hub', 'scrollTo(0,0)'); });
  await prep('brake', async () => {
    await pev('brake', `document.querySelector('#splash')?.click()`); await wait(500);
    await pev('brake', `document.querySelector('#mClose')?.click()`); await wait(500);
    await wait(600); await pev('brake', `document.querySelector('#dailyBtn').click()`); await wait(1200);
    if (!(await pev('brake', `document.querySelector('#race')?.offsetParent!==null`))) throw new Error('brake race did not start');
    if (await pev('brake', `!document.querySelector('#modal').hidden`)) { await pev('brake', `document.querySelector('#mClose').click()`); await wait(600); }
    await wait(1600);
  });
  const radarDay = await pev('radar', `fetch('data/radar.json').then(r=>r.json()).then(d=>d.days[61])`, true);
  const mapXY = (lat, lon) => ev(`(()=>{const w=D.win('radar'),s=w.document.querySelector('#map'),vb=s.viewBox.baseVal,r=s.getBoundingClientRect(),f=document.querySelector('#ph-radar iframe').getBoundingClientRect(),k=1000/360;
    const x=((${lon})+180)*k,y=(84-(${lat}))*k;return [f.left+r.left+(x-vb.x)/vb.width*r.width,f.top+r.top+(y-vb.y)/vb.height*r.height]})()`);
  await prep('radar', async () => {
    await clean('radar'); await wait(300);
    // round 1 (Algeria, medium trap) off camera
    await tap('radar', '.size[data-z="m"]'); await wait(200);
    const p = await mapXY(radarDay[0].lat, radarDay[0].lon); await tapXY(p[0], p[1]); await wait(300);
    await tap('radar', '#lock'); await wait(2400); await tap('radar', '#next'); await wait(700);
    await pev('radar', 'scrollTo(0,0)'); await wait(100); await at('radar', '#card', 6); await wait(100);
  });
  await prep('flag', async () => { await clean('flag'); await wait(400); await at('flag', '#card', 6); });
  await prep('stair', async () => {
    await clean('stair'); await wait(400);
    for (const a of ['X', '11', 'Bat']) { await tap('stair', '#ans'); await wait(100); await type(a, 60); await wait(150); await tap('stair', '#go'); await wait(1400);
      await until('stair', `!!document.querySelector('#next')`, 3000); if (await pev('stair', `!!document.querySelector('#next')`)) { await tap('stair', '#next'); await wait(500); } }
    await pev('stair', 'scrollTo(0,0)'); await wait(50); await at('stair', '#card', 6);
  });
  await prep('pit', async () => {
    await clean('pit'); await wait(400);
    for (const v of [60000, 140000, 110000]) { await tap('pit', '#g'); await wait(100); await pev('pit', `document.querySelector('#g').value=''`); await type(String(v), 40); await wait(150); await tap('pit', '#radio button'); await wait(1300); }
    await pev('pit', 'scrollTo(0,0)'); await wait(50); await at('pit', '#card', 6);
  });
  const ttDay = await pev('time', `fetch('data/timetrial.json').then(r=>r.json()).then(d=>d.days[59])`, true);
  const ttPlace = async (i, off) => { await tap('time', `.ev[data-i="${i}"]`); await wait(260); const r = await rectOf('time', '#road'); const y = ttDay.e[i].y + off;
    await tapXY(r[0] - r[2] / 2 + (y - ttDay.lo) / (ttDay.hi - ttDay.lo) * r[2], r[1]); await wait(380); };
  await prep('time', async () => { await clean('time'); await wait(300); await tap('time', '#startB'); await wait(900); for (const [i, o] of [[0, 3], [1, -2], [2, 1], [3, 0]]) await ttPlace(i, o); await at('time', '#road', 70); });
  await prep('pole', async () => { await clean('pole'); await wait(400);
    const its = await pev('pole', `[...document.querySelectorAll('#tray .car')].map(c=>+c.dataset.it).sort((a,b)=>a-b)`);
    for (const it of its.slice(0, 2)) { await tap('pole', `#tray .car[data-it="${it}"]`); await wait(300); }
    await at('pole', '#card', 6); });
  const chessP = await pev('chess', `fetch('data/chess.json').then(r=>r.json()).then(d=>d.days[59])`, true);
  await prep('chess', async () => { await clean('chess'); await wait(400); await at('chess', '.board, #board, .sq', 8); });
  const sudP = await pev('sudoku', `fetch('data/sudoku.json').then(r=>r.json()).then(d=>d.days[59])`, true);
  await prep('sudoku', async () => { await clean('sudoku'); await wait(400); await at('sudoku', '.cell', 10); });
  await D(`show('hub', true)`); await ev(`document.querySelectorAll('.ph').forEach(p=>{if(p.id!=='ph-hub')p.className='ph'})`);

  // ---------- the film ----------
  await scene('a_hook', async () => {
    await wait(120);
    await D(`hook('I made 9 daily<br>games 🎮', 'Can you <em>beat them all?</em>')`);
    await pev('hub', '__vscroll(330, 1700)');
    await wait(900); await still('hook');
    await wait(1500);
    await D(`hook(null)`); await wait(150);
  });

  await scene('b_brake', async () => {
    await D(`show('brake')`); await cap('BRAKE POINT', C.brake, 'Get close to the limit…'); await wait(800); await still('brake_q');
    await tap('brake', '#ans'); await wait(120); await type('Budapest', 60); await wait(180);
    await tap('brake', '#goBtn'); await pev('brake', '__vscroll(scrollY - 60, 380)'); await wait(250);
    if (await pev('brake', `(()=>{const a=document.querySelector('#ask');return !!a && a.offsetParent!==null && !!a.querySelector('[data-k]')})()`)) { await tap('brake', '#ask [data-k]'); }
    await wait(450); await cap('BRAKE POINT', C.brake, '…but <em>don\'t go over</em> 💥'); await wait(450); await still('brake_blown'); await wait(900);
  });

  await scene('c_radar', async () => {
    await D(`show('radar')`); await cap('RADAR TRAP', C.radar, 'Find it on the map 🌍'); await wait(600);
    const t = radarDay[1]; let p = await mapXY(t.lat, t.lon);
    for (let i = 0; i < 9; i++) { await wheel(p[0], p[1], -100); await wait(1000 / 60 * 2); p = await mapXY(t.lat, t.lon); }
    await wait(200); await still('radar_zoom');
    await tap('radar', '.size[data-z="t"]'); await wait(250);
    p = await mapXY(t.lat + 0.05, t.lon - 0.2); await tapXY(p[0], p[1]); await wait(350);
    await tap('radar', '#lock'); await wait(400); await cap('RADAR TRAP', C.radar, 'Tighter = <em>more points</em> 🎯'); await wait(700); await still('radar_hit'); await wait(900);
  });

  await scene('d_flag', async () => {
    await D(`show('flag')`); await cap('RED FLAG', C.flag, '2 are true. <em>1 is fake</em> 🚩'); await wait(1300); await still('flag_q');
    const p = await ev(`(()=>{const w=D.win('flag'),b=[...w.document.querySelectorAll('.opt')].find(x=>x.dataset.s==='2').getBoundingClientRect(),f=document.querySelector('#ph-flag iframe').getBoundingClientRect();return [f.left+b.left+b.width/2,f.top+b.top+b.height/2]})()`);
    await tapXY(p[0], p[1]); await wait(900); await still('flag_a'); await wait(700);
  });

  await scene('e_stair', async () => {
    await D(`show('stair')`); await cap('STAIRCASE', C.stair, 'Each answer <em>1 letter longer</em> 🪜'); await wait(700);
    await tap('stair', '#ans'); await wait(100); await type('Sake', 85); await wait(150); await still('stair_type');
    await tap('stair', '#go'); await wait(1300); await still('stair_climb'); await wait(500);
  });

  await scene('f_pit', async () => {
    await D(`show('pit')`); await cap('PIT BOARD', C.pit, 'Higher or lower? 🔢'); await wait(600);
    for (const v of [116460]) { await tap('pit', '#g'); await wait(80); await pev('pit', `document.querySelector('#g').value=''`); await type(String(v), 45); await wait(120); await tap('pit', '#radio button'); await wait(v === 116460 ? 1500 : 900); }
    await still('pit_hit');
  });

  await scene('g_time', async () => {
    await D(`show('time')`); await cap('TIME TRIAL', C.time, 'Put history <em>in order</em> ⏱️'); await wait(450);
    for (const [i, o] of [[4, -1], [5, 2]]) await ttPlace(i, o);
    await still('time_placed'); await tap('time', '#go'); await wait(1400); await still('time_done');
  });

  await scene('h_pole', async () => {
    await D(`show('pole')`); await cap('POLE POSITION', C.pole, 'Rank them, <em>biggest first</em> 🏁'); await wait(500);
    const its = await pev('pole', `[...document.querySelectorAll('#tray .car')].map(c=>+c.dataset.it).sort((a,b)=>a-b)`);
    for (const it of its) { await tap('pole', `#tray .car[data-it="${it}"]`); await wait(260); }
    await still('pole_set'); await tap('pole', '#go'); await wait(100); await glide('pole', '#gantry', 10, 420); await wait(2200); await still('pole_done');
  });

  const sq = s => (8 - +s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
  const mv = async m => { await tap('chess', `.sq[data-i="${sq(m.slice(0, 2))}"]`); await wait(260); await tap('chess', `.sq[data-i="${sq(m.slice(2, 4))}"]`); await wait(200); };
  await scene('i_chess', async () => {
    await D(`show('chess')`); await cap('', '', '+ a daily <em>mate in 2</em> ♟️'); await wait(600);
    await mv(chessP.key); await wait(750); await mv(chessP.mates[0]); await wait(1000); await still('chess_mate');
  });

  await scene('j_sudoku', async () => {
    await D(`show('sudoku')`); await cap('', '', '+ a daily <em>sudoku</em> 🧩'); await wait(500);
    const empties = [...sudP.p].map((c, i) => c === '0' ? i : -1).filter(i => i >= 0);
    for (const i of empties.slice(0, 4)) { await tap('sudoku', `.cell[data-i="${i}"]`); await wait(120); await tap('sudoku', `#pad button[data-n="${sudP.s[i]}"]`); await wait(170); }
    await still('sudoku'); await wait(300);
  });

  await scene('k_end', async () => {
    await cap('', '', ''); await D(`end('New puzzles <em>every day</em>.<br>Can you beat them? 🏁')`); await wait(1200); await still('end'); await wait(2400);
  });
};
