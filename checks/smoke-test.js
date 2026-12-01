// AetherOS verification harness (jsdom). Needs jsdom installed:
//   npm install jsdom   (in any scratch dir; this repo has no dependencies)
// Run from this directory: node smoke-test.js
const fs = require('fs');
const { JSDOM } = require('jsdom');

const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const errors = [];
const results = [];
function ok(name, cond, detail) {
  results.push((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' - ' + detail : ''));
  if (!cond) errors.push(name);
}

const dom = new JSDOM(html, {
  url: 'https://frozen-in-flames.github.io/aetheros-spatial-web-desktop/',
  runScripts: 'dangerously',
  resources: 'usable',
  pretendToBeVisual: true,
  beforeParse(window) {
    window.addEventListener('error', (e) => errors.push('window error: ' + e.message));
  }
});

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

(async () => {
  await sleep(6000); // let CDNs load and boot run
  const { window } = dom;
  const { document } = window;

  ok('CDN libs loaded', typeof window.THREE !== 'undefined' && typeof window.lucide !== 'undefined' && typeof window.tailwind !== 'undefined',
    'THREE=' + typeof window.THREE + ' lucide=' + typeof window.lucide + ' tailwind=' + typeof window.tailwind);
  ok('CDN error overlay hidden', !document.getElementById('cdn-error').classList.contains('open'));
  ok('terminal open by default', document.querySelectorAll('.aether-window').length === 1);
  ok('terminal welcome text', document.body.textContent.includes('Welcome to AetherOS'));
  ok('status bar Local only', document.body.textContent.includes('Local only'));
  ok('status bar no fake Online', !document.body.textContent.includes('(Online)'));
  ok('clock ticking', /[A-Za-z]{3} [A-Za-z]{3} \d{1,2}/.test(document.getElementById('clock').textContent));
  ok('taskbar has 5 app buttons', document.querySelectorAll('.dock-btn').length === 5);
  ok('starfield canvas present, or WebGL fallback notified',
    document.querySelectorAll('#scene-container canvas').length === 1 ||
    document.getElementById('notif-list').textContent.includes('WebGL is unavailable'),
    'jsdom has no WebGL, so the designed fallback path is the expected result here');
  ok('no forbidden string in live DOM', !document.documentElement.outerHTML.toLowerCase().includes('gem' + 'ini'));

  // Launch all apps
  for (const id of ['scribe', 'helix', 'paint', 'vrclip']) window.launchApp(id);
  await sleep(500);
  ok('all 5 windows open', document.querySelectorAll('.aether-window').length === 5);
  window.launchApp('scribe');
  await sleep(200);
  ok('relaunch focuses, no duplicate', document.querySelectorAll('.aether-window').length === 5);

  // Terminal: run commands
  const termInput = document.querySelector('.term-input');
  function typeCmd(cmd) {
    termInput.value = cmd;
    termInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  }
  typeCmd('help'); typeCmd('ls'); typeCmd('time'); typeCmd('echo hello aether'); typeCmd('aether'); typeCmd('boguscmd');
  await sleep(300);
  const termText = document.querySelector('.term-output').textContent;
  ok('terminal help output', termText.includes('Available commands'));
  ok('terminal ls lists User folders', termText.includes('Documents') && termText.includes('Images') && termText.includes('Projects'));
  ok('terminal echo output', termText.includes('hello aether'));
  ok('terminal aether output', termText.includes('AetherOS v1.0.3'));
  ok('unknown command red error, console alive', termText.includes('Command not found: boguscmd'));
  typeCmd('echo still alive');
  await sleep(200);
  ok('console still works after error', document.querySelector('.term-output').textContent.includes('still alive'));

  // Scribe save, then Helix cross-app read
  const scribeArea = document.querySelector('textarea');
  scribeArea.value = 'SMOKE TEST NOTE 98765';
  const scribeWin = [...document.querySelectorAll('.aether-window')].find(w => w.textContent.includes('Scribe Text Editor'));
  const saveBtn = [...scribeWin.querySelectorAll('button')].find(b => b.textContent === 'Save');
  saveBtn.click();
  await sleep(300);
  const stored = JSON.parse(window.localStorage.getItem('aetherOS_filesystem'));
  ok('Scribe save persisted to localStorage', stored.User.Documents['notes.scribe'] === 'SMOKE TEST NOTE 98765');
  ok('Scribe status shows Saved', scribeWin.textContent.includes('Saved to notes.scribe'));

  // Helix: open notes.scribe, modal shows first 500 chars
  const helixWin = [...document.querySelectorAll('.aether-window')].find(w => w.textContent.includes('Helix File Manager'));
  const fileRow = [...helixWin.querySelectorAll('.file-row')].find(r => r.textContent.trim() === 'notes.scribe');
  fileRow.click();
  await sleep(300);
  ok('Helix modal shows saved Scribe text', document.getElementById('modal-message').textContent.includes('SMOKE TEST NOTE 98765'));
  document.querySelector('#modal-buttons button').click();

  // VR-Clip: label visible, render button notifies
  const vrWin = [...document.querySelectorAll('.aether-window')].find(w => w.textContent.includes('VR-Clip Studio'));
  ok('VR-Clip Conceptual Module label visible', vrWin.textContent.includes('Conceptual Module'));
  const renderBtn = [...vrWin.querySelectorAll('button')].find(b => b.textContent.includes('Render to AetherLink'));
  renderBtn.click();
  await sleep(200);
  ok('render button posts not-implemented notification', document.getElementById('notif-list').textContent.includes('not implemented'));

  // Minimize/restore via taskbar chip
  const paintWin = [...document.querySelectorAll('.aether-window')].find(w => w.textContent.includes('Prism Paint'));
  const minBtn = paintWin.querySelector('.btn-min');
  minBtn.click();
  await sleep(200);
  ok('minimize hides window and adds chip', paintWin.style.display === 'none' && document.querySelectorAll('.min-chip').length === 1);
  document.querySelector('.min-chip').click();
  await sleep(200);
  ok('chip click restores window', paintWin.style.display === 'flex');

  // Maximize/restore
  const maxBtn = paintWin.querySelector('.btn-max');
  maxBtn.click();
  await sleep(200);
  ok('maximize fills viewport', paintWin.style.width === '100vw');
  maxBtn.click();
  await sleep(200);
  ok('restore returns saved size', paintWin.style.width === '600px');

  // Close with confirm modal
  const closeBtn = paintWin.querySelector('.btn-close');
  closeBtn.click();
  await sleep(200);
  ok('close shows confirm modal', document.getElementById('modal-root').classList.contains('open'));
  const confirmBtn = [...document.querySelectorAll('#modal-buttons button')].find(b => b.textContent === 'Close');
  confirmBtn.click();
  await sleep(200);
  ok('confirm closes window', document.querySelectorAll('.aether-window').length === 4);

  // Notifications: count and dismiss
  ok('notification center lists entries', document.querySelectorAll('.notif-item').length > 0);
  const before = document.querySelectorAll('.notif-item').length;
  document.querySelector('.notif-item .notif-dismiss').click();
  await sleep(200);
  ok('dismiss removes entry', document.querySelectorAll('.notif-item').length === before - 1);

  // Drag and resize via synthetic pointer events
  const termWin = [...document.querySelectorAll('.aether-window')].find(w => w.textContent.includes('AetherOS Terminal'));
  const beforeLeft = termWin.offsetLeft, beforeTop = termWin.offsetTop;
  const titlebar = termWin.querySelector('.aether-titlebar');
  titlebar.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 200, clientY: 70, bubbles: true }));
  window.dispatchEvent(new window.PointerEvent('pointermove', { clientX: 300, clientY: 170, bubbles: true }));
  window.dispatchEvent(new window.PointerEvent('pointerup', { bubbles: true }));
  await sleep(200);
  ok('drag moves window by pointer delta',
    termWin.style.left === (Math.max(0, Math.min(window.innerWidth - 60, beforeLeft + 100))) + 'px' &&
    termWin.style.top === (Math.max(36, Math.min(window.innerHeight - 60, beforeTop + 100))) + 'px',
    'left ' + beforeLeft + ' -> ' + termWin.style.left + ', top ' + beforeTop + ' -> ' + termWin.style.top);
  // Note: jsdom reports offsetWidth/offsetHeight as 0 (no layout engine),
  // so the resize handler starts from 0 there; use large deltas and expect
  // the handler's own arithmetic (0 + delta, clamped to the 300x200 minimum).
  const beforeW = parseInt(termWin.style.width, 10), beforeH = parseInt(termWin.style.height, 10);
  const se = termWin.querySelector('.resizer.se');
  const termLeft = parseInt(termWin.style.left, 10), termTop = parseInt(termWin.style.top, 10);
  se.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: termLeft + beforeW, clientY: termTop + beforeH, bubbles: true }));
  window.dispatchEvent(new window.PointerEvent('pointermove', { clientX: termLeft + beforeW + 800, clientY: termTop + beforeH + 600, bubbles: true }));
  window.dispatchEvent(new window.PointerEvent('pointerup', { bubbles: true }));
  await sleep(200);
  ok('corner resize grows window', parseInt(termWin.style.width, 10) === 800 && parseInt(termWin.style.height, 10) === 564,
    beforeW + 'x' + beforeH + ' -> ' + termWin.style.width + 'x' + termWin.style.height +
    ' (564 = 600 minus the 36px status-bar clamp, which fires here because jsdom reports offsetTop as 0; in a real browser the window top is already at or below 36px)');

  // True reload persistence: fresh page load seeded with the saved storage
  const snapshot = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    snapshot[k] = window.localStorage.getItem(k);
  }
  const dom4 = new JSDOM(html, {
    url: 'https://frozen-in-flames.github.io/aetheros-spatial-web-desktop/',
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    beforeParse(w) { for (const k of Object.keys(snapshot)) w.localStorage.setItem(k, snapshot[k]); }
  });
  await sleep(6000);
  dom4.window.launchApp('scribe');
  await sleep(400);
  const scribeArea4 = dom4.window.document.querySelector('textarea');
  ok('saved text survives a fresh page load', scribeArea4 && scribeArea4.value === 'SMOKE TEST NOTE 98765');

  // Negative control: corrupted stored value falls back with notification.
  // Seed the corruption inside the same instance via beforeParse, so the
  // page scripts read it on boot.
  const dom2 = new JSDOM(html, {
    url: 'https://frozen-in-flames.github.io/aetheros-spatial-web-desktop/',
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    beforeParse(window) { window.localStorage.setItem('aetherOS_filesystem', '{corrupted!!!'); }
  });
  await sleep(6000);
  const stored2 = JSON.parse(dom2.window.localStorage.getItem('aetherOS_filesystem'));
  ok('corrupted value falls back to seed defaults', stored2.User.Documents['README.txt'].includes('Welcome to AetherOS'));
  ok('corrupted fallback posts notification', dom2.window.document.getElementById('notif-list').textContent.includes('corrupted'));

  // Negative control: cleared localStorage boots to seed defaults
  const dom3 = new JSDOM(html, { url: 'https://frozen-in-flames.github.io/aetheros-spatial-web-desktop/', runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true });
  await sleep(6000);
  const stored3 = JSON.parse(dom3.window.localStorage.getItem('aetherOS_filesystem'));
  ok('cleared storage boots to seed defaults', stored3.User.Documents['notes.scribe'].includes('My first note'));

  console.log(results.join('\n'));
  console.log(errors.length ? '\nSMOKE FAILURES: ' + errors.join('; ') : '\nALL SMOKE CHECKS PASSED');
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error('harness error:', e); process.exit(2); });
