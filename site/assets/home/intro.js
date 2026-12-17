const dialog = document.querySelector('.home-film');
const video = dialog.querySelector('video');
const skip = dialog.querySelector('.home-skip');
const replay = document.querySelector('.home-replay');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let startupTimer;

function dismiss() {
  clearTimeout(startupTimer);
  if (!dialog.open) return;
  video.pause();
  dialog.close();
}

function playOpening() {
  if (dialog.open) return;
  if (video.error) video.load();
  if (video.readyState) video.currentTime = 0;
  video.muted = true;
  dialog.showModal();
  startupTimer = setTimeout(dismiss, 6500);
  video.play().catch(error => {
    if (error.name !== 'AbortError') dismiss();
  });
}

skip.addEventListener('click', dismiss);
replay.addEventListener('click', playOpening);
video.addEventListener('playing', () => clearTimeout(startupTimer));
video.addEventListener('ended', dismiss);
video.addEventListener('error', dismiss);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  dismiss();
});
motion.addEventListener('change', () => {
  if (motion.matches) dismiss();
});

if (typeof dialog.showModal === 'function' && video.canPlayType('video/mp4')) {
  replay.hidden = false;
  if (!motion.matches) playOpening();
}
