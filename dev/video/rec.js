// Gameplay recorder: node rec.js <url> <outDir> <script.js> [dayOffset]
// Phone-sized headless Chrome (405x720 CSS px at 2.667x = 1080x1920), real mouse events with a visible touch dot,
// human-speed typing, clock shifted by dayOffset days. Writes outDir/clip.mp4 (30 fps) and outDir/marks.json.
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const [url, out, script, OFF = '0'] = process.argv.slice(2);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'f'), { recursive: true });
const W = 405, H = 720, DPR = 1080 / 405;
const port = 9400 + Math.floor(Math.random() * 400);
const prof = fs.mkdtempSync('/tmp/chprof-');
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--mute-audio', `--remote-debugging-port=${port}`, '--allow-file-access-from-files', `--user-data-dir=${prof}`, '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHIM = `(()=>{const OFF=${+OFF}*864e5,RD=Date;class D extends RD{constructor(...a){if(a.length===0)super(RD.now()+OFF);else super(...a);}static now(){return RD.now()+OFF;}}
D.UTC=RD.UTC;D.parse=RD.parse;window.Date=D;
const add=()=>{if(document.getElementById('__tapl'))return;const st=document.createElement('style');st.textContent='#__tapl{position:fixed;inset:0;pointer-events:none;z-index:2147483647}#__tapl i{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 0 3px rgba(255,255,255,.85),0 2px 10px rgba(0,0,0,.35);animation:__tp .55s ease-out forwards}@keyframes __tp{0%{transform:scale(.45);opacity:1}70%{opacity:.75}100%{transform:scale(1.25);opacity:0}}'+(window.__css||'');document.head.appendChild(st);const l=document.createElement('div');l.id='__tapl';document.body.appendChild(l);
addEventListener('pointerdown',e=>{if(!e.isTrusted)return;const i=document.createElement('i');i.style.left=e.clientX+'px';i.style.top=e.clientY+'px';l.appendChild(i);setTimeout(()=>i.remove(),700);},true);};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();})();`;
(async () => {
  let list; for (let i = 0; i < 60; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}, errs = [], frames = [];
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Page.screencastFrame') { const f = path.join(out, 'f', String(frames.length).padStart(5, '0') + '.jpg'); fs.writeFileSync(f, Buffer.from(d.params.data, 'base64')); frames.push([f, d.params.metadata.timestamp]); send('Page.screencastFrameAck', { sessionId: d.params.sessionId }); }
    if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: SHIM });
  const ev = async js => { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error'); return r.result?.result?.value; };
  const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse' });
  const tapXY = async (x, y, hold = 70) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await mouse('mousePressed', x, y); await sleep(hold); await mouse('mouseReleased', x, y); };
  const rect = async sel => { const need = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();if(r.top<8||r.bottom>innerHeight-8){e.scrollIntoView({block:'center',behavior:'smooth'});return 1}return 0})()`);
    if (need === null) return null; if (need) await sleep(550);
    return ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]})()`); };
  const tap = async (sel, dx = 0, dy = 0) => { const r = await rect(sel); if (!r) throw new Error('no element ' + sel); await tapXY(r[0] + dx * r[2] / 2, r[1] + dy * r[3] / 2); };
  const type = async (text, ms = 120) => { for (const ch of text) { await send('Input.insertText', { text: ch }); await sleep(ms * (0.6 + Math.random() * 0.8)); } };
  const key = async k => { const codes = { Enter: 13, Backspace: 8 }; await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, windowsVirtualKeyCode: codes[k] || 0 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, windowsVirtualKeyCode: codes[k] || 0 }); };
  const scroll = async (dy, x = W / 2, y = H / 2, steps = 12) => { for (let i = 0; i < steps; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy / steps }); await sleep(28); } };
  const marks = {}; let t0 = null; const mark = n => { marks[n] = Date.now() / 1000; };
  await send('Page.navigate', { url }); await sleep(1800);
  await send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
  const wall0 = Date.now() / 1000;
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  try { await new AsyncFunction('ev', 'tap', 'tapXY', 'type', 'key', 'scroll', 'sleep', 'mark', 'rect', 'send', fs.readFileSync(script, 'utf8'))(ev, tap, tapXY, type, key, scroll, sleep, mark, rect, send); }
  catch (e) { console.log('SCRIPT ERROR', e.message); }
  await sleep(300); const wallEnd = Date.now() / 1000; await send("Page.stopScreencast"); await sleep(300);
  ws.close(); chrome.kill();
  if (!frames.length) { console.log('no frames'); process.exit(1); }
  // frame timestamps are wall-clock seconds; marks are relative to the first frame
  const f0 = frames[0][1]; for (const k in marks) marks[k] = +(marks[k] - f0).toFixed(3);
  fs.writeFileSync(path.join(out, 'marks.json'), JSON.stringify(marks, null, 1));
  const end = wallEnd;
  let lst = ''; frames.forEach(([f, t], i) => { const nt = i + 1 < frames.length ? frames[i + 1][1] : end; lst += `file '${f}'\nduration ${Math.max(0.001, nt - t).toFixed(4)}\n`; });
  lst += `file '${frames[frames.length - 1][0]}'\n`; fs.writeFileSync(path.join(out, 'list.txt'), lst);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(out, 'list.txt'), '-vf', 'fps=30,scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', path.join(out, 'tmp.mp4')]);
  fs.renameSync(path.join(out, 'tmp.mp4'), path.join(out, 'clip.mp4'));
  const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(out, 'clip.mp4')]).toString().trim();
  console.log('clip', out, dur + 's', frames.length, 'frames', JSON.stringify(marks), errs.length ? 'PAGE ERRORS: ' + errs.join(' | ') : 'no page errors');
  fs.rmSync(prof, { recursive: true, force: true });
})();
