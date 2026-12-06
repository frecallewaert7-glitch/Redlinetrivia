// Renders overlay HTML files to 1080x1920 PNGs (transparent where the page is): node shoot.js <dir>
const { spawn } = require('child_process'); const fs = require('fs'), path = require('path');
const dir = process.argv[2]; const port = 9800 + Math.floor(Math.random() * 100);
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, '--allow-file-access-from-files', '--force-color-profile=srgb', `--user-data-dir=${fs.mkdtempSync('/tmp/chov-')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let list; for (let i = 0; i < 60; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort()) {
    await send('Page.navigate', { url: 'file://' + path.join(dir, f) }); await sleep(350);
    await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(dir, f.replace(/\.html$/, '.png')), Buffer.from(r.result.data, 'base64'));
  }
  console.log('overlays rendered'); ws.close(); chrome.kill();
})();
