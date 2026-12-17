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
const out = path.resolve(process.env.QA_OUTPUT || 'evidence/trilogy', size);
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
  const loaderShown = "document.documentElement.classList.contains('is-loading')";
  async function captureLoader(scene, filename = scene+'-loading') {
    check(await evaluate(loaderShown + " && getComputedStyle(document.querySelector('.scene-loader')).visibility === 'visible'"), 'Missing loader for '+scene);
    if (scene === 'p3') {
      const label = await evaluate("document.querySelector('.loader-tide .loader-status').textContent");
      const fontSize = await evaluate("parseFloat(getComputedStyle(document.querySelector('.loader-tide strong')).fontSize)");
      check(label === 'LOADING' && fontSize >= (mobile ? 106 : 200), 'P3 loading typography');
    }
    if (scene === 'p5') {
      const walkersMoved = await evaluate(`new Promise(resolve => {
        const walkers = [...document.querySelectorAll('.crossing-walker')];
        const positions = () => walkers.map(walker => parseFloat(getComputedStyle(walker).translate));
        const nearest = document.querySelector('.crowd-near .commuter-sway');
        const pose = () => getComputedStyle(nearest).transform;
        const start = positions();
        const firstPose = pose();
        setTimeout(() => {
          const end = positions();
          const fullHeight = nearest.getBoundingClientRect().height >= innerHeight;
          resolve(fullHeight && pose() !== firstPose && end.some((x, i) => x > start[i]) && end.some((x, i) => x < start[i]));
        }, 120);
      })`);
      check(walkersMoved, 'P5 foreground crop, crowd travel or walking motion');
      report.crowdMotionPassed = true;
    }
    const shot = await cdp('Page.captureScreenshot', {format:'png', fromSurface:true});
    await writeFile(path.join(out, filename+'.png'),Buffer.from(shot.data,'base64'));
  }
  async function checkTides() {
    const area = await evaluate(`(() => {
      const {x,y,width,height} = document.querySelector('.lunar-calendar').getBoundingClientRect();
      return {x,y,width,height,scale:752/width};
    })()`);
    const sample = () => evaluate(`(() => {
      const paths = [...document.querySelectorAll('.lunar-tides path')];
      const date = document.querySelector('.lunar-date').getBoundingClientRect();
      return {
        x: paths.map(path => new DOMMatrix(getComputedStyle(path).transform).m41),
        durations: paths.map(path => getComputedStyle(path).animationDuration),
        date: [date.x, date.y]
      };
    })()`);
    const first = await sample();
    for (const frame of [1,2]) {
      if (frame === 2) await sleep(950);
      const image = await cdp('Page.captureScreenshot',{format:'png',clip:area});
      await writeFile(path.join(out,'p3-tide-'+frame+'.png'),Buffer.from(image.data,'base64'));
    }
    const last = await sample();
    check(first.x.length === 4 && new Set(first.durations).size === 4 &&
      last.x.every((x,i) => Math.abs(x - first.x[i]) > 1), 'Calendar waves did not move independently');
    check(first.date.join() === last.date.join(), 'The calendar text moved with the water');
    report.calendarTides = {first,last};
  }
  const home = "document.querySelector('.home-intro')";
  const homeVisible = `location.pathname === '/' && ${home} && getComputedStyle(${home}).display === 'grid'`;
  const p3Entry = "document.querySelector('.home-interests')";
  const opening = "document.querySelector('.home-film')";
  const openingVideo = `${opening}.querySelector('video')`;
  await cdp('Page.navigate', { url: new URL('/', url).href });
  check(await until(homeVisible), 'Homepage intro did not appear');
  report.home = await evaluate(`({ title: document.title, animation: getComputedStyle(${p3Entry}).animationName,
    routes: Array.from(${home}.querySelectorAll('a'), link => link.pathname),
    matchesReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches })`);
  check(report.home.title === 'Persona · 个人作品集' && report.home.animation === 'home-chapter-in' &&
    report.home.routes.join(',') === '/p3,/p4,/p5', 'Homepage title, animation or navigation');
  check(await until(`${opening}.open && ${openingVideo}.currentTime > 1.8`, 8), 'Star opening did not autoplay');
  check(await evaluate(`${openingVideo}.videoWidth === 1920 && ${openingVideo}.videoHeight === 920`),
    'Homepage did not load the sharper opening video');
  check(await evaluate(`(() => {
    const button = document.querySelector('.home-skip');
    const style = getComputedStyle(button);
    return button.textContent.trim() === 'skip' && style.borderTopWidth === '0px' &&
      style.backgroundColor === 'rgba(0, 0, 0, 0)';
  })()`), 'Homepage skip control must be borderless text');
  const openingShot = await cdp('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await writeFile(path.join(out, 'home-opening.png'), Buffer.from(openingShot.data, 'base64'));
  await evaluate(`${openingVideo}.currentTime = ${openingVideo}.duration - .12; true`);
  check(await until(`!${opening}.open`, 3), 'Homepage intro did not close at the end');
  await evaluate("document.querySelector('.home-replay').click(); true");
  check(await until(`${opening}.open && ${openingVideo}.currentTime < 2`, 4), 'Homepage intro did not restart');
  await evaluate("document.querySelector('.home-skip').click(); true");
  check(await evaluate(`!${opening}.open && ${openingVideo}.paused`), 'Homepage intro could not be skipped');
  await evaluate(`Promise.all(${home}.getAnimations({subtree:true}).map(animation => animation.finished))`);
  const homeShot = await cdp('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await writeFile(path.join(out, 'home.png'), Buffer.from(homeShot.data, 'base64'));
  await evaluate(`${p3Entry}.click(); true`);
  check(await until("location.pathname==='/p3' && document.querySelector('.hand a[aria-current]')"), 'Homepage did not open P3');
  await captureLoader('p3');
  async function inspect(scene) {
    check(await until('!('+loaderShown+") && document.querySelector('main').classList.contains('enter')"), 'Scene did not leave the loader');
    if (scene === 'p3') {
      const time = await evaluate("document.querySelector('.portrait video.visible')?.currentTime");
      check(time >= 1.04, 'Loader cleared before the white frames ended');
      report.diveReveal = time;
    }
    const route = `document.documentElement.dataset.scene === '${scene}'`;
    const noPortrait = "document.querySelector('.portrait:empty')?.getClientRects().length === 0";
    if (scene !== 'p3') {
      check(await evaluate(`${route} && ${noPortrait}`), scene + ' kept foreground media after playing the card');
    } else {
      check(await until(route + " && document.querySelector('.portrait img')?.naturalWidth>0"),'Portrait and route');
    }
    const before=await evaluate("document.querySelector('main').getAnimations({subtree:true}).map(a=>a.animationName)");
    if (scene === 'p4') {
      const intro = "document.querySelector('.works-intro')";
      check(await evaluate(`!${intro}.hidden && document.querySelector('.hand').inert`), 'Missing TV opening');
      check(await until(`${intro}.hidden && !document.querySelector('.hand').inert`,8), 'TV hand-off');
      check(await evaluate("document.querySelector('.station-tv').textContent.replace(/\\s/g,'') === 'MYWORKS'"), 'TV title');
    } else {
      check(before.includes({p3:'ripple',p5:'slash'}[scene]), 'Missing entrance for '+scene);
    }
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
    const state=await evaluate(`({path:location.pathname,active:document.querySelector('nav a[aria-current=page]').pathname,words:Array.from(document.querySelectorAll('nav.hand > a'),a=>a.textContent.trim()),empty:document.querySelector('.copy').childElementCount===0,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,remaining:document.querySelector('main').getAnimations({subtree:true}).filter(a=>a.playState==='running').map(a=>a.animationName)})`);
    check(state.path === '/'+scene && state.active === state.path && state.empty === (scene !== 'p5') && state.words.join(' ')==='喜好 作品 理念' && state.width===state.scrollWidth,'Navigation, text or overflow');
    const handReady = await evaluate(`(async () => {
      await document.fonts.ready;
      const faces = [...document.querySelectorAll('.hand .face')];
      return faces.length === 3 && document.fonts.check('900 24px "Fool Titles"', '喜好作品理念') &&
        faces.every(face => {
          const link = face.closest('a');
          const box = face.querySelector('b').getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width/2, box.y + box.height/2);
          const art = getComputedStyle(face,'::before').backgroundImage;
          return art.includes('fool-' + link.dataset.page + '.png') &&
            box.bottom <= innerHeight && link.contains(hit);
        });
    })()`);
    check(handReady, 'Missing tarot art, title font or reachable label on '+scene);
    if (scene === 'p4') {
      state.works = await evaluate(`(async () => {
        const { awards, projects } = await import('/assets/p4/works-data.js');
        const page = document.querySelector('.works');
        const records = Array.from(page.querySelectorAll('.honour h2'));
        const rows = Array.from(page.querySelectorAll('.channel-name'));
        return {
          awards: records.length === awards.length && records.every((el,i) => el.textContent === awards[i].title),
          channels: rows.length === projects.length && rows.every((el,i) => el.textContent.startsWith(projects[i].name)),
          visible: !page.hidden && page.scrollWidth === page.clientWidth
        };
      })()`);
      check(Object.values(state.works).every(Boolean), 'Works page, records or project names');
    }
    if (scene === 'p5') {
      check(await evaluate(noPortrait), 'P5 foreground media reappeared after entrance');
      state.clippings = await evaluate(`(async () => {
        const {scenes} = await import('/scenes.js');
        const message = document.querySelector('.clippings');
        const street = document.querySelector('.street');
        // The rotated letters and lifted cards can extend beyond their parents.
        const boxes = selector => Array.from(document.querySelectorAll(selector), el => el.getBoundingClientRect());
        const pieces = boxes('.clippings .cut-line > span');
        const controls = boxes('time.calendar, nav.hand > a');
        const left = Math.min(...pieces.map(r => r.left)), right = Math.max(...pieces.map(r => r.right));
        const top = Math.min(...pieces.map(r => r.top)), bottom = Math.max(...pieces.map(r => r.bottom));
        return {
          street: street?.naturalWidth > 0 && street.clientWidth === innerWidth &&
            street.clientHeight === innerHeight && getComputedStyle(street).objectFit === 'cover',
          text: message?.textContent === scenes.p5.body && message.querySelectorAll('.cut-line').length === 7 &&
            getComputedStyle(message.querySelector('.initial')).backgroundColor === 'rgb(230, 23, 27)',
          visible: pieces.length > 0 && pieces.every(r => r.width && r.height) &&
            left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight,
          overlap: pieces.some(r => controls.some(c =>
            r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top)),
          width:right-left, height:bottom-top, dx:(left+right-innerWidth)/2, dy:(top+bottom-innerHeight)/2
        };
      })()`);
      const {street,text,visible,overlap,dx,dy} = state.clippings;
      check(street && text && visible, 'Missing P5 background or missing/clipped lettering');
      check(state.clippings.width > width * .5 && state.clippings.height > height * .4, 'P5 lettering is too small');
      check(Math.abs(dx) < width * .05 && Math.abs(dy) < height * .1, 'P5 lettering is off center');
      check(!overlap, 'P5 lettering overlaps calendar or cards');
    }
    const calendar = await evaluate(`(() => {
      const el = document.querySelector('time.calendar');
      const r = el.getBoundingClientRect(), n = document.querySelector('nav').getBoundingClientRect();
      return { hidden: el.hidden, label: el.getAttribute('aria-label'),
        overlapsNav: r.left<n.right && r.right>n.left && r.top<n.bottom && r.bottom>n.top };
    })()`);
    check(calendar.hidden === (scene === 'p4'), 'Incorrect calendar visibility');
    if (scene !== 'p4') check(calendar.label && !calendar.overlapsNav, 'Calendar and navigation layout');
    if (scene === 'p3') {
      check(state.remaining.filter(name => name === 'lunar-tide').length === 4,'Missing calendar animation');
      await checkTides();
    }
    check(state.remaining.filter(name => name !== 'lunar-tide').join() === (scene === 'p3' ? 'waterlight' : ''), 'Unsettled scene '+scene);
    const shot=await cdp('Page.captureScreenshot',{format:'png',fromSurface:true});
    await writeFile(path.join(out,scene+'.png'),Buffer.from(shot.data,'base64'));
    if (scene === 'p4' && await evaluate("document.querySelectorAll('.channel').length > 1")) {
      const channel = "document.querySelector('.channel:nth-of-type(2)')";
      await evaluate(channel + ".focus()");
      for (const type of ['keyDown','keyUp']) await cdp('Input.dispatchKeyEvent',
        {type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':''});
      check(await until(`document.querySelector('.sweep').getAnimations().length === 1`, 1), 'Missing channel sweep');
      check(await until(`!document.querySelector('.broadcast[aria-busy]') &&
        ${channel}.matches('[aria-pressed=true],[aria-expanded=true]') &&
        document.querySelector('.program-info h3').firstChild.textContent === ${channel}.querySelector('.channel-name').firstChild.textContent`),
        'Channel preview does not match selection');
    }
    report.states.push({...state,entrance:before});
  }
  const card = scene => `document.querySelector('nav.hand > a[href="/${scene}"]')`;
  // History and reduced motion use a native view transition or an opacity fallback.
  const fading = `(!!document.activeViewTransition ||
    (CSS.supports('selector(:active-view-transition)') && document.documentElement.matches(':active-view-transition')) ||
    document.querySelector('main').getAnimations().some(a => a.effect.getKeyframes().some(f => 'opacity' in f)))`;
  async function settled(scene) {
    check(await until(`location.pathname === '/${scene}' && document.documentElement.dataset.scene === '${scene}' &&
      ${card(scene)}?.getAttribute('aria-current') === 'page' && document.querySelectorAll('nav [aria-current]').length === 1 &&
      !document.querySelector('.card-transition:not([hidden]),.played-card') && !${fading} && !${loaderShown}`, 4), 'Hand out of sync on ' + scene);
  }
  async function hitPoint(scene) {
    const point = await evaluate(`(() => {
      const link = ${card(scene)}, r = link.getBoundingClientRect();
      const x = r.left + r.width / 2, y = (r.top + Math.min(r.bottom, innerHeight)) / 2;
      return document.elementFromPoint(x, y)?.closest('a') === link && {x,y};
    })()`);
    check(point, 'Covered card ' + scene);
    return point;
  }
  async function choose(scene) {
    const point = await hitPoint(scene);
    if (mobile) {
      await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      for(const type of ['mousePressed','mouseReleased']) await cdp('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});
    }
  }
  // Sample inside the page so CDP latency cannot skip the first frame of a throw.
  report.cards = [];
  async function play(scene, mode = 'normal') {
    await evaluate(`window.addEventListener('click', () => {
      const link = ${card(scene)};
      const box = el => {
        const r = el.getBoundingClientRect();
        return { x:r.left+r.width/2, y:r.top+r.height/2, width:r.width };
      };
      const start = performance.now();
      const trace = window.cardTrace = { from:location.pathname, source:box(link), history:history.length };
      const sample = () => {
        const overlay = document.querySelector('.card-transition:not([hidden])') || ${fading};
        const flight = document.querySelector('.played-card');
        if (flight) {
          const r = box(flight);
          trace.label ??= flight.textContent;
          trace.origin ??= r;
          if (Math.abs(r.x-innerWidth/2) < innerWidth*.2 && Math.abs(r.y-innerHeight/2) < innerHeight*.2 &&
              r.width > trace.source.width * 1.2) trace.centered = true;
        }
        if (overlay) trace.overlay = true;
        if (${loaderShown}) trace.loader = true;
        if (box(link).y < trace.source.y - 1) trace.lifted = true;
        if (location.pathname !== trace.from) trace.covered ??= !!overlay;
        if (trace.overlay && !overlay) trace.ms ??= Math.round(performance.now() - start);
      };
      const changes = new MutationObserver(sample);
      changes.observe(document.body, { childList:true, subtree:true });
      function frame() {
        sample();
        const limit = ${mode === 'bounce' ? 450 : 3000};
        if (!trace.ms && performance.now() - start < limit) requestAnimationFrame(frame);
        else { changes.disconnect(); trace.done = true; }
      }
      requestAnimationFrame(frame);
    }, { capture:true, once:true }); window.cardTrace = null`);
    if (mode === 'reduced') {
      await evaluate(`${card(scene)}.focus()`);
      for (const type of ['keyDown','keyUp']) await cdp('Input.dispatchKeyEvent',
        { type, key:'Enter', code:'Enter', windowsVirtualKeyCode:13, text:type === 'keyDown' ? '\r' : '' });
    } else await choose(scene);
    check(await until('window.cardTrace?.done', 4), 'Card did not play ' + scene);
    const trace = await evaluate('window.cardTrace');
    report.cards.push({scene,mode,...trace});
    const playsCrowd = scene === 'p5' && mode === 'normal';
    if (playsCrowd) await captureLoader('p5','p5-card-crowd');
    check(!!trace.loader === playsCrowd, 'Unexpected loading state on '+scene);
    await settled(scene);
    if (mode === 'bounce') {
      check(trace.lifted && !trace.overlay && await evaluate('history.length') === trace.history, 'Active card did not bounce in place');
    } else if (mode === 'reduced') {
      check(!trace.origin && trace.overlay, 'Reduced motion must fade without flying');
    } else {
      check(trace.covered && trace.centered && trace.ms, 'Missing centered card or route cover ' + scene);
      check(trace.label === await evaluate(card(scene) + '.textContent'), 'Played card label mismatch ' + scene);
      check(Math.hypot(trace.origin.x-trace.source.x, trace.origin.y-trace.source.y) < 4, 'Card origin mismatch ' + scene);
    }
  }
  await inspect('p3');
  await play('p3','bounce');
  if (!mobile) {
    const point = await hitPoint('p4');
    const top = await evaluate(`${card('p4')}.getBoundingClientRect().top`);
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
    check(await until(`${card('p4')}.getBoundingClientRect().top < ${top-1}`, 2), 'Card did not lift on hover');
  }
  for (const scene of ['p4','p5']) {
    await play(scene);
    await inspect(scene);
  }
  for (const [action,target] of [['back','p4'],['back','p3'],['forward','p4'],['forward','p5']]) {
    await evaluate('history.'+action+'()');
    await settled(target);
    check(await evaluate("document.querySelector('.works-intro').hidden"), 'Replayed TV on history navigation');
  }
  report.historyPassed=true;
  await play('p3');
  await choose('p4');
  await choose('p5');
  await settled('p5');
  report.rapidInputPassed = true;
  // The P5 crowd must also play on a direct visit.
  await cdp('Page.navigate',{url:new URL('p5',url).href});
  check(await until(loaderShown + " && document.querySelector('.crowd-near .commuter-sway')", 3), 'Missing direct P5 loader');
  await captureLoader('p5');
  await settled('p5');
  check(await evaluate("document.querySelector('.portrait:empty')?.hidden && document.querySelector('.street').naturalWidth > 0"), 'Direct P5 artwork');
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await cdp('Page.navigate', { url: new URL('/', url).href });
  check(await until(homeVisible) && await until("!document.querySelector('.home-replay').hidden") &&
    await evaluate(`!${opening}.open && ${home}.getAnimations({subtree:true}).length === 0`),
    'Homepage must respect reduced motion');
  for (const scene of ['p3','p4','p5']) {
    await cdp('Page.navigate',{url:new URL(scene,url).href});
    check(await until("document.querySelector('a[aria-current]')?.pathname==='/" +scene+ "'"),'Direct URL');
    check(await evaluate("document.querySelector('main').getAnimations({subtree:true}).length===0"),'Reduced motion');
    check(await evaluate("document.querySelector('.works-intro').hidden"), 'TV opening must respect reduced motion');
    if (scene === 'p3') check(await until("!document.querySelector('.portrait video') && document.querySelector('.portrait img')?.currentSrc.endsWith('-still.webp') && document.querySelector('.portrait img').naturalWidth>0"),'Reduced motion dive still');
    if (scene === 'p5') check(await evaluate("document.querySelector('.crossing-crowd').getAnimations({subtree:true}).length===0"), 'P5 crowd must respect reduced motion');
    check(await until('!('+loaderShown+')'), 'Reduced motion loader did not clear');
  }
  await play('p3','reduced');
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
