import { scenes } from './scenes.js';
import { paint } from './poster.js';
import { setupInterests } from './assets/p3/interests.js';
import { setupWorks } from './assets/p4/works.js';
import { setupHand } from './assets/cards/hand.js';

const stage = document.getElementById('stage');
const canvas = stage.querySelector('canvas');
const street = stage.querySelector('.street');
const portrait = stage.querySelector('.portrait');
const copy = stage.querySelector('.copy');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 720px)');
const root = document.documentElement;
const showInterests = setupInterests(scenes.p3, motion);
const showWorks = setupWorks(motion);
let current;
let sceneEntry = 0;
let holdTimer;
let loadTimer;
const calendar = stage.querySelector('.calendar');
const tabTitles = {
  p3: '我的爱好',
  p4: '我的作品',
  p5: '我的理念'
};
const weekdayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
let minuteTimer;

function updateCalendar() {
  clearTimeout(minuteTimer);
  calendar.hidden = current !== 'p3' && current !== 'p5';
  if (calendar.hidden || document.hidden) return;
  const now = new Date();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const hour = now.getHours();
  const period = hour < 5 ? '深夜' : hour < 8 ? '清晨' : hour < 12 ? '上午' :
    hour < 18 ? '下午' : hour < 23 ? '夜晚' : '深夜';
  const clock = [hour, now.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
  const weekday = '日一二三四五六'[now.getDay()];
  const english = weekdayName.format(now).toUpperCase();
  const lunarDay = [0, 6].includes(now.getDay()) ? 'WEEKEND' : english;
  const fields = { month, day, date: month + '/' + day, weekday, english, lunarDay, period, clock };
  for (const el of calendar.querySelectorAll('[data-field]')) el.textContent = fields[el.dataset.field];
  calendar.dateTime = now.toISOString();
  calendar.setAttribute('aria-label', `${now.getFullYear()}年${month}月${day}日 星期${weekday} ${period} ${clock}`);
  minuteTimer = setTimeout(updateCalendar, 60000 - (now.getSeconds()*1000 + now.getMilliseconds()));
}
document.addEventListener('visibilitychange', updateCalendar);
window.addEventListener('pageshow', updateCalendar);

function whenVideoFrame(video, ready, after = 0) {
  if (video.requestVideoFrameCallback) {
    const present = (_, frame) => {
      if (!video.isConnected) return;
      if (frame.mediaTime >= after) ready();
      else video.requestVideoFrameCallback(present);
    };
    video.requestVideoFrameCallback(present);
    return;
  }
  const present = () => {
    if (!video.isConnected || video.currentTime < after) return;
    video.removeEventListener('timeupdate', present);
    ready();
  };
  video.addEventListener('timeupdate', present);
}

function clip(src, loop) {
  const video = document.createElement('video');
  Object.assign(video, { muted:true, playsInline:true, loop, preload:'auto' });
  video.setAttribute('aria-hidden', 'true');
  video.src = src;
  return video;
}

function waterMedia(scene) {
  if (scene.waterSequence && !scene.video && !scene.image) {
    return scene.waterSequence[narrow.matches ? 'mobile' : 'desktop'];
  }
}

// Load the incoming still during the draw. Seek past the blank opening of
// the dive while the old scene is still on screen, without starting playback.
const diveStart = 1.05;
function prepare(page) {
  if (page === 'p4') return {};
  if (page === 'p5') {
    street.loading = 'eager';
    return { background: street };
  }
  const scene = scenes[page];
  const media = waterMedia(scene);
  const image = new Image();
  image.src = media?.still || scene.image || scene.fallback;
  if (!media || motion.matches) return { image };
  const intro = clip(media.intro, false);
  intro.currentTime = diveStart;
  return { image, intro, media };
}

function waterSequence(media, character, ready, prepared) {
  const still = prepared?.image || new Image();
  if (still.getAttribute('src') !== media.still) still.src = media.still;
  still.alt = character + '倒立沉入水中';
  portrait.replaceChildren(still);
  const useStill = () => still.decode().then(ready, ready);
  if (motion.matches) {
    useStill();
    return;
  }

  const intro = prepared?.media === media ? prepared.intro : clip(media.intro, false);
  const water = clip(media.loop, true);
  portrait.append(water, intro);
  function show(video, onFrame, onFailure, after) {
    whenVideoFrame(video, () => {
      video.classList.add('visible');
      onFrame();
    }, after);
    video.addEventListener('error', onFailure, {once:true});
    video.play().catch(onFailure);
  }
  function handoff() {
    if (!water.isConnected || !water.paused) return;
    const removeIntro = () => { intro.remove(); ready(); };
    show(water, removeIntro, () => {
      water.remove();
      intro.remove();
      useStill();
    });
  }
  intro.addEventListener('ended', handoff, {once:true});
  // Both aspect ratios start with about one second of pure white.
  show(intro, ready, () => {
    if (!intro.isConnected) return;
    intro.remove();
    useStill();
    handoff();
  }, diveStart);
}

function setMedia(scene, ready, prepared) {
  for (const old of portrait.querySelectorAll('video')) {
    old.remove();
    old.pause();
    old.removeAttribute('src');
    old.load();
  }
  const media = waterMedia(scene);
  stage.classList.toggle('cinematic', !!media);
  portrait.hidden = scene === scenes.p5 || scene === scenes.p4;
  if (portrait.hidden) {
    portrait.replaceChildren();
    if (scene === scenes.p4) return ready();
    const { background } = prepared || prepare('p5');
    background.decode().then(ready, ready);
    return;
  }
  if (media) {
    waterSequence(media, scene.character, ready, prepared);
    return;
  }
  const image = prepared?.image || new Image();
  image.alt = scene.character;
  image.addEventListener('load', ready, {once:true});
  image.src = scene.image || scene.fallback;
  image.onerror = () => { image.onerror = null; image.src = scene.fallback; };
  portrait.replaceChildren(image);
  if (!scene.video || motion.matches) return;
  const video = document.createElement('video');
  Object.assign(video, { muted: true, playsInline: true, autoplay: true, loop: true });
  video.setAttribute('aria-label', scene.character);
  whenVideoFrame(video, () => { video.classList.add('visible'); image.hidden = true; ready(); });
  const fallback = () => { image.hidden = false; video.remove(); };
  video.addEventListener('error', fallback, { once: true });
  video.src = scene.video;
  portrait.append(video);
  video.play().catch(fallback);
}

function enterScene(prepared) {
  clearTimeout(holdTimer);
  clearTimeout(loadTimer);
  const entry = ++sceneEntry;
  // P5's crowd is part of the entrance, even when the hand preloaded the street.
  const playCrowd = current === 'p5' && !motion.matches;
  const waitsForArtwork = playCrowd || (!prepared && current !== 'p4');
  const minimum = playCrowd ? 1100 : 420;
  const earliest = performance.now() + (motion.matches ? 0 : minimum);
  let revealed = false;
  root.classList.toggle('is-loading', waitsForArtwork);
  stage.classList.remove('enter');
  void stage.offsetWidth;

  function reveal() {
    if (entry !== sceneEntry || revealed) return;
    revealed = true;
    clearTimeout(holdTimer);
    clearTimeout(loadTimer);
    stage.classList.add('enter');
    root.classList.remove('is-loading');
  }

  if (waitsForArtwork) loadTimer = setTimeout(reveal, 3200);
  setMedia(scenes[current], () => {
    if (!waitsForArtwork || entry !== sceneEntry || revealed) return;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(reveal, Math.max(0, earliest - performance.now()));
  }, prepared);
  if (!waitsForArtwork) reveal();
}

// Keep the lettering selectable and the tilt of every cutting stable on return.
function setClippings(paragraph, { body, redLetters = [] }) {
  paragraph.className = 'clippings';
  const tilts = [-9, 6, -4, -2, 2, -4, 1, 3, 6, -2, 0, -5, 8];
  for (const [index, line] of body.split('\n').entries()) {
    const row = document.createElement('span');
    row.className = 'cut-line';
    const previous = paragraph.lastElementChild;
    if (previous) previous.append('\n');
    const first = line.search(/[^，。]/);
    for (const [i, char] of Array.from(line).entries()) {
      const piece = document.createElement('span');
      const offset = i - first;
      piece.textContent = char;
      piece.style.rotate = (offset === 0 ? -10 : tilts[(i + index * 5) % tilts.length]) + 'deg';
      if (/[，。]/.test(char)) piece.className = 'mark';
      else if (offset === 0) piece.className = 'initial';
      else if (redLetters[index]?.includes(char)) piece.className = 'accent';
      // Hang a leading full stop on the preceding line without changing the source text.
      (offset < 0 && previous ? previous : row).append(piece);
    }
    paragraph.append(row);
  }
}

function render(prepared, fromHistory = false) {
  const page = location.pathname.match(/^\/(p[345])\/?$/)?.[1];
  if (!page) return;
  current = page;
  const scene = scenes[page];
  root.dataset.scene = current;
  showInterests(current === 'p3');
  showWorks(current === 'p4', fromHistory);
  updateCalendar();
  document.title = tabTitles[page];
  for (const link of document.querySelectorAll('.hand a')) {
    if (link.dataset.page === page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  copy.replaceChildren();
  for (const [field, tag] of [['title','h1'], ['subtitle','h2'], ['body','p']]) {
    if (!scene[field].trim()) continue;
    const el = document.createElement(tag);
    if (current === 'p5' && field === 'body') setClippings(el, scene);
    else el.textContent = scene[field];
    copy.append(el);
  }
  copy.hidden = !copy.childElementCount;
  enterScene(prepared);
  paintBackdrop();
}

function paintBackdrop() {
  if (current === 'p3' && !stage.classList.contains('cinematic')) paint(canvas);
}

setupHand({ motion, prepare, render });
motion.addEventListener('change', () => {
  if (current === 'p3' || root.classList.contains('is-loading')) enterScene(prepare(current));
});
narrow.addEventListener('change', () => { if (stage.classList.contains('cinematic')) enterScene(); });
new ResizeObserver(paintBackdrop).observe(stage);
render();
