// Frame-exact video recorder. node dev/video/vrec.mjs <timeline.mjs> <outDir> [stills]
// Serves the repo over http, opens director.html (1080×1920) in headless Chrome with the virtual clock (vshim.js)
// in every frame, then runs the timeline: prep (no frames saved), then scenes. Each scene is one mp4 (60 fps,
// every frame exactly 1/60 s of page time, so the video cannot stutter). "stills" saves only the frames the timeline
// marks with still(), for checking before a full render.
import { spawn, execFileSync } from 'child_process';
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const [tlPath, OUT, MODE = 'video'] = process.argv.slice(2);
const FPS = 60, DT = 1000 / FPS;
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HPORT = 8700 + Math.floor(Math.random() * 200), CPORT = 9500 + Math.floor(Math.random() * 300);
const server = spawn('python3', ['-m', 'http.server', String(HPORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
const prof = fs.mkdtempSync('/tmp/vprof-');
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--mute-audio', `--remote-debugging-port=${CPORT}`,
  `--user-data-dir=${prof}`, '--force-color-profile=srgb', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill(); } catch (e) {} try { server.kill(); } catch (e) {} };
process.on('exit', cleanup);

let list; for (let i = 0; i < 80; i++) { try { list = await (await fetch(`http://127.0.0.1:${CPORT}/json/list`)).json(); if (list.length) break; } catch (e) {} await sleep(250); }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = {}, errs = [];
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
  if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push(d.params.args.map(a => a.value ?? a.description).join(' ')); };
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 540, height: 960, deviceScaleFactor: 2, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(path.join(HERE, 'vshim.js'), 'utf8') });
const ev = async (js, awaitPromise = false) => { const r = await send('Runtime.evaluate', { expression: js, awaitPromise, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error((r.result.exceptionDetails.exception?.description || 'eval error') + '\n  in: ' + js.slice(0, 200)); return r.result?.result?.value; };
await send('Page.navigate', { url: `http://127.0.0.1:${HPORT}/dev/video/director.html` });
for (let i = 0; i < 80 && !(await ev('!!window.D').catch(() => false)); i++) await sleep(100);

// ---- recording state
let capturing = false, ff = null, frameNo = 0, sceneName = '', stillNo = 0;
const scenes = [];
const frame = async () => {
  await ev('D.step(' + DT + ')');
  frameNo++;
  if (capturing && MODE === 'video') {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true });
    const buf = Buffer.from(r.result.data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res));
  }
};
const wait = async ms => { const n = Math.round(ms / DT); for (let i = 0; i < n; i++) await frame(); };
const still = async name => { if (MODE !== 'stills') return; const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  fs.writeFileSync(path.join(OUT, `${String(++stillNo).padStart(2, '0')}_${name}.jpg`), Buffer.from(r.result.data, 'base64')); };
const scene = async (name, fn) => {
  sceneName = name; capturing = true; const f0 = frameNo;
  const tmp = path.join(OUT, `${name}.tmp.mp4`), fin = path.join(OUT, `${name}.mp4`);
  if (MODE === 'video') {
    ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-crf', '17', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', tmp], { stdio: ['pipe', 'ignore', 'inherit'] });
  }
  await fn();
  capturing = false;
  if (MODE === 'video') { const code = await new Promise(res => { ff.on('close', res); ff.stdin.end(); }); if (code !== 0) throw new Error('ffmpeg failed ' + name); fs.renameSync(tmp, fin); scenes.push(fin); }
  console.log(`scene ${name}: ${((frameNo - f0) / FPS).toFixed(2)} s`);
};

// ---- phone helpers (id = phone name)
const win = pid => `D.win(${JSON.stringify(pid)})`;
const pev = (pid, js, awaitPromise = false) => ev(`${win(pid)}.eval(${JSON.stringify(js)})`, awaitPromise);
const ready = async pid => { for (let i = 0; i < 100; i++) { if (await ev(`(()=>{try{const w=${win(pid)};return w.document.readyState==='complete'&&!!w.__vstep}catch(e){return false}})()`)) return; await sleep(100); } throw new Error('phone not ready ' + pid); };
// position of an element of a phone, in director CSS px; scrolls it into view first (smoothly, on the clock)
const rectOf = async (pid, sel, scroll = true) => {
  const q = `(()=>{const e=${win(pid)}.document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect(),f=document.querySelector('#ph-${pid} iframe').getBoundingClientRect(),H=${win(pid)}.innerHeight;return [f.left+r.left+r.width/2,f.top+r.top+r.height/2,r.width,r.height,r.top,r.bottom,H]})()`;
  let r = await ev(q); if (!r) return null;
  if (scroll && (r[4] < 6 || r[5] > r[6] - 6)) { await pev(pid, `__vscroll(scrollY + ${r[4]} - (innerHeight - ${r[3]}) / 2, 380)`); await wait(420); r = await ev(q); }
  return r;
};
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse', ...extra });
const tapXY = async (x, y, hold = 60) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await mouse('mousePressed', x, y); await wait(hold); await mouse('mouseReleased', x, y); };
const tap = async (pid, sel, dx = 0, dy = 0) => { const r = await rectOf(pid, sel); if (!r) throw new Error(`no element ${sel} in ${pid}`); await tapXY(r[0] + dx * r[2] / 2, r[1] + dy * r[3] / 2); };
const type = async (text, ms = 70) => { for (const ch of text) { await send('Input.insertText', { text: ch }); await wait(ms); } };
const key = async k => { const c = { Enter: 13, Backspace: 8 }[k] || 0; await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, windowsVirtualKeyCode: c }); if (k === 'Enter') await send('Input.dispatchKeyEvent', { type: 'char', key: k, text: '\r', windowsVirtualKeyCode: c }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, windowsVirtualKeyCode: c }); };
const drag = async (x0, y0, x1, y1, ms = 300) => { const n = Math.max(2, Math.round(ms / DT)); await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y: y0 }); await mouse('mousePressed', x0, y0);
  for (let i = 1; i <= n; i++) { const k = i / n, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e, button: 'left', buttons: 1 }); await frame(); }
  await mouse('mouseReleased', x1, y1); };
const wheel = (x, y, deltaY) => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY });
const D = js => ev('D.' + js);

const api = { ev, pev, D, frame, wait, still, scene, ready, rectOf, tap, tapXY, type, key, drag, wheel, send, sleep, HPORT };
const tl = await import(pathToFileURL(path.resolve(tlPath)).href);
try { await tl.default(api); }
catch (e) { console.log('TIMELINE ERROR:', e.message); }
if (errs.length) console.log('PAGE ERRORS:\n ' + [...new Set(errs)].slice(0, 12).join('\n '));
if (MODE === 'video' && scenes.length) {
  fs.writeFileSync(path.join(OUT, 'list.txt'), scenes.map(s => `file '${s}'`).join('\n') + '\n');
  console.log('scenes:', scenes.length, 'frames:', frameNo);
}
ws.close(); cleanup();
await sleep(500); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {}
process.exit(0);
