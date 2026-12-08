// Run with Node 22+ and Microsoft Edge (or set BROWSER to a Chromium binary).
// Captures the real page at device scale 1 and operates its rendered controls.
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [size = 'desktop', url = 'http://127.0.0.1:4175/'] = process.argv.slice(2);
const mobile = size === 'mobile';
const width = mobile ? 390 : 1440;
const height = mobile ? 844 : 900;
const out = path.resolve('evidence', 'trilogy', size);
const profile = await mkdtemp(path.join(os.tmpdir(), 'p3r-browser-'));
const edge = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
await mkdir(out, { recursive: true });
const proc = spawn(edge, [
  '--headless=new', '--remote-debugging-port=0', '--disable-extensions', '--disable-background-networking',
  '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required',
  '--disable-features=msEdgeSidebarV2,msEdgeFirstRunExperience',
  '--hide-scrollbars', '--mute-audio', '--user-data-dir=' + profile, 'about:blank'
], { windowsHide: true, stdio: 'ignore' });
proc.on('error', e => console.error(e.message));
const report = { url, viewport: { width, height, mobile, deviceScaleFactor: 1 }, states: [], exceptions: [], resources: [], events: [] };
const reportFile = path.join(out, 'capture.json');
const save = () => writeFile(reportFile, JSON.stringify(report, null, 2));
let ws;
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    try { port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0].trim(); } catch { await sleep(100); }
  }
  if (!port) throw Error('Chromium failed to start.');
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  const target = tabs.find(t => t.type === 'page');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const d = JSON.parse(e.data);
    if (d.id && pending.has(d.id)) {
      const { resolve, reject } = pending.get(d.id);
      pending.delete(d.id);
      d.error ? reject(Error(d.error.message)) : resolve(d.result);
    }
    if (d.method === 'Runtime.exceptionThrown') report.exceptions.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) report.resources.push([d.params.response.status, d.params.response.url]);
    if (d.method === 'Page.domContentEventFired' || d.method === 'Page.loadEventFired') report.events.push([d.method, Date.now()]);
  };
  function cdp(method, params = {}) {
    const id = ++seq;
    return new Promise((resolve,reject) => {pending.set(id,{resolve,reject}); ws.send(JSON.stringify({id,method,params}));});
  }
  async function evaluate(expression) {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  async function until(expr, seconds = 20) {
    const start = Date.now();
    do { if (await evaluate(expr)) return true; await sleep(120); } while (Date.now() - start < seconds * 1000);
    return false;
  }
  await Promise.all([cdp('Page.enable'),cdp('Runtime.enable'),cdp('Network.enable')]);
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile,screenWidth:width,screenHeight:height});
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  if (mobile) await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const check = (ok,msg) => {if (!ok) throw Error(msg)};
  await cdp('Page.navigate',{url});
  check(await until("location.pathname==='/p3' && document.querySelector('nav a[aria-current]')"),'Root redirect');
  async function inspect(scene) {
    check(await until("document.documentElement.dataset.scene === '" + scene + "' && document.querySelector('.portrait img')?.naturalWidth>0"),'Portrait and route');
    const before=await evaluate("document.querySelector('main').getAnimations({subtree:true}).map(a=>a.animationName)");
    check(before.includes({p3:'ripple',p4:'scan',p5:'slash'}[scene]), 'Missing entrance for '+scene);
    await sleep(1800);
    if (scene === 'p3') {
      const device = mobile ? 'mobile' : 'desktop';
      const isPlaying = name => `Array.from(document.querySelectorAll('.portrait video.visible')).some(v => !v.paused && v.currentTime > .12 && v.currentSrc.endsWith('/${device}-${name}.mp4'))`;
      check(await until(isPlaying('dive'), 4), 'Inverted dive did not play');
      const sampleVideo = () => evaluate(`(() => {
        const v = document.querySelector('.portrait video.visible');
        return { file: v.currentSrc.split('/').pop(), time: v.currentTime, duration: v.duration };
      })()`);
      report.dive = await sampleVideo();
      const diveFrame = await cdp('Page.captureScreenshot',{format:'png',fromSurface:true});
      await writeFile(path.join(out,'p3-dive.png'),Buffer.from(diveFrame.data,'base64'));
      check(await until(isPlaying('water'), 8), 'Water loop did not take over');
      check(await evaluate("document.querySelectorAll('.portrait video').length===1 && document.querySelector('.portrait video').loop"), 'Opening clip not retired');
      report.waterStart = await sampleVideo();
      check(await until("document.querySelector('.portrait video').currentTime > document.querySelector('.portrait video').duration - .45", 10), 'Water did not reach the end of its loop');
      check(await until("document.querySelector('.portrait video').currentTime < 1 && !document.querySelector('.portrait video').paused", 3), 'Water did not restart naturally');
      report.waterRestart = await sampleVideo();
      report.divePassed = true;
    }
    const state=await evaluate(`({path:location.pathname,active:document.querySelector('[aria-current=page]').pathname,words:document.querySelector("nav").innerText.trim().split(/\\s+/),empty:document.querySelector('.copy').childElementCount===0,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,remaining:document.querySelector('main').getAnimations({subtree:true}).filter(a=>a.playState==='running').map(a=>a.animationName)})`);
    check(state.path === '/'+scene && state.active === state.path && state.empty && state.words.join(' ')==='P3 P4 P5' && state.width===state.scrollWidth,'Navigation, text or overflow');
    const calendar = await evaluate(`(() => {
      const el = document.querySelector('time.calendar');
      const r = el.getBoundingClientRect(), n = document.querySelector('nav').getBoundingClientRect();
      return { hidden: el.hidden, label: el.getAttribute('aria-label'),
        overlapsNav: r.left<n.right && r.right>n.left && r.top<n.bottom && r.bottom>n.top };
    })()`);
    check(calendar.hidden === (scene === 'p4'), 'Incorrect calendar visibility');
    if (scene !== 'p4') check(calendar.label && !calendar.overlapsNav, 'Calendar and navigation layout');
    check(state.remaining.join() === (scene === 'p3' ? 'waterlight' : ''), 'Unsettled scene '+scene);
    const shot=await cdp('Page.captureScreenshot',{format:'png',fromSurface:true});
    await writeFile(path.join(out,scene+'.png'),Buffer.from(shot.data,'base64'));
    report.states.push({...state,entrance:before});
  }
  async function choose(scene) {
    const point=await evaluate(`(()=>{const r=document.querySelector('a[href="/${scene}"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    if (mobile) {
      await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      for(const type of ['mousePressed','mouseReleased']) await cdp('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});
    }
  }
  await inspect('p3');
  for (const scene of ['p4','p5']) { await choose(scene); await inspect(scene); }
  for (const [action,target] of [['back','p4'],['back','p3'],['forward','p4'],['forward','p5']]) {
    await evaluate('history.'+action+'()');
    check(await until("document.querySelector('a[aria-current]').pathname==='/" +target+ "'"),'History '+action);
  }
  report.historyPassed=true;
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  for (const scene of ['p3','p4','p5']) {
    await cdp('Page.navigate',{url:new URL(scene,url).href});
    check(await until("document.querySelector('a[aria-current]')?.pathname==='/" +scene+ "'"),'Direct URL');
    check(await evaluate("document.querySelector('main').getAnimations({subtree:true}).length===0"),'Reduced motion');
    if (scene === 'p3') check(await until("!document.querySelector('.portrait video') && document.querySelector('.portrait img')?.currentSrc.endsWith('-still.webp') && document.querySelector('.portrait img').naturalWidth>0"),'Reduced motion dive still');
  }
  report.reducedMotionPassed=true;
  // Place the local clock just before midnight to exercise the scheduled update.
  const rollover = await evaluate(`(async () => {
    const RealDate = Date, start = performance.now();
    const testTime = new RealDate(2026, 11, 31, 23, 59, 59, 400).valueOf();
    window.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [testTime + performance.now() - start])); }
    };
    try {
      document.dispatchEvent(new Event('visibilitychange'));
      const clock = document.querySelector('time.calendar'), before = clock.getAttribute('aria-label');
      await new Promise(resolve => setTimeout(resolve, 1100));
      return [before, clock.getAttribute('aria-label')];
    } finally {
      window.Date = RealDate;
      document.dispatchEvent(new Event('visibilitychange'));
    }
  })()`);
  check(rollover[0].includes('12月31日 星期四 深夜 23:59') && rollover[1].includes('1月1日 星期五 深夜 00:00'), 'Calendar midnight rollover');
  report.calendarRollover = rollover;
  check(report.exceptions.length===0 && report.resources.length===0,'Unexpected runtime or resource errors');
} catch(e) {report.failure=e.message; console.error(e);process.exitCode=1;}
finally {await save();if(ws?.readyState===1) ws.send(JSON.stringify({id:999999,method:'Browser.close',params:{}}));await sleep(300);ws?.close();proc.kill();}
