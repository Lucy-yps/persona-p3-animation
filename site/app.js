import { scenes } from './scenes.js';
import { paint } from './poster.js';

const stage = document.querySelector('main');
const canvas = stage.querySelector('canvas');
const portrait = stage.querySelector('.portrait');
const copy = stage.querySelector('.copy');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 720px)');
let current;
const calendar = stage.querySelector('.calendar');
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
  const fields = { month, day, date: month + '/' + day, weekday, english: weekdayName.format(now).toUpperCase(), period, clock };
  for (const el of calendar.querySelectorAll('[data-field]')) el.textContent = fields[el.dataset.field];
  calendar.dateTime = now.toISOString();
  calendar.setAttribute('aria-label', `${now.getFullYear()}年${month}月${day}日 星期${weekday} ${period} ${clock}`);
  minuteTimer = setTimeout(updateCalendar, 60000 - (now.getSeconds()*1000 + now.getMilliseconds()));
}
document.addEventListener('visibilitychange', updateCalendar);
window.addEventListener('pageshow', updateCalendar);

function waterSequence(media, character) {
  const still = new Image();
  still.src = media.still;
  still.alt = character + '倒立沉入水中';
  portrait.replaceChildren(still);
  if (motion.matches) return;
  // The first shot opens on white. Keep its end pose for reduced motion and
  // playback failures, without flashing that pose before the opening frame.
  still.hidden = true;
  const revealStill = () => { still.hidden = false; };
  setTimeout(revealStill, 1600);

  function clip(src, loop) {
    const video = document.createElement('video');
    Object.assign(video, { muted: true, playsInline: true, loop, preload: 'auto' });
    video.setAttribute('aria-hidden', 'true');
    video.src = src;
    return video;
  }
  const intro = clip(media.intro, false);
  const water = clip(media.loop, true);
  portrait.append(water, intro);
  function show(video, onFrame) {
    const ready = () => {
      if (!video.isConnected) return;
      video.classList.add('visible');
      onFrame?.();
    };
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(ready);
    else video.addEventListener('playing', ready, {once:true});
    video.play().catch(() => { if (video.isConnected) video.remove(); });
  }
  function handoff() {
    if (intro.isConnected) show(water, () => intro.remove());
  }
  intro.addEventListener('ended', handoff, {once:true});
  intro.addEventListener('error', handoff, {once:true});
  water.addEventListener('error', () => water.remove(), {once:true});
  show(intro, revealStill);
}

function setMedia(scene) {
  for (const old of portrait.querySelectorAll('video')) {
    old.remove();
    old.pause();
    old.removeAttribute('src');
    old.load();
  }
  const cinematic = !!scene.waterSequence && !scene.video && !scene.image;
  stage.classList.toggle('cinematic', cinematic);
  if (cinematic) {
    waterSequence(scene.waterSequence[narrow.matches ? 'mobile' : 'desktop'], scene.character);
    return;
  }
  const image = new Image();
  image.alt = scene.character;
  image.src = scene.image || scene.fallback;
  image.onerror = () => { image.onerror = null; image.src = scene.fallback; };
  portrait.replaceChildren(image);
  if (!scene.video || motion.matches) return;
  const video = document.createElement('video');
  Object.assign(video, { muted: true, playsInline: true, autoplay: true, loop: true });
  video.setAttribute('aria-label', scene.character);
  video.addEventListener('playing', () => { image.hidden = true; }, { once: true });
  const fallback = () => { image.hidden = false; video.remove(); };
  video.addEventListener('error', fallback, { once: true });
  video.src = scene.video;
  portrait.append(video);
  video.play().catch(fallback);
}

function render() {
  current = location.pathname.slice(1);
  const scene = scenes[current];
  document.documentElement.dataset.scene = current;
  updateCalendar();
  document.title = current.toUpperCase() + ' · ' + scene.character;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.pathname === location.pathname) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  copy.replaceChildren();
  for (const [field, tag] of [['title','h1'], ['subtitle','h2'], ['body','p']]) {
    if (!scene[field].trim()) continue;
    const el = document.createElement(tag);
    el.textContent = scene[field];
    copy.append(el);
  }
  copy.hidden = !copy.childElementCount;
  setMedia(scene);
  paint(canvas, current);
  stage.classList.remove('enter');
  void stage.offsetWidth;
  stage.classList.add('enter');
}

document.querySelector('nav').addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.pathname === location.pathname) return;
  history.pushState(null, '', link.href);
  render();
});
window.addEventListener('popstate', render);
motion.addEventListener('change', () => setMedia(scenes[current]));
narrow.addEventListener('change', () => { if (stage.classList.contains('cinematic')) setMedia(scenes[current]); });
new ResizeObserver(() => paint(canvas, current)).observe(stage);
render();
