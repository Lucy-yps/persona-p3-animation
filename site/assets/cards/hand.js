const expandAt = 295;
const drawTime = 400;
const revealTime = 130;

// The hand can be halfway through a hover, bounce or retraction. Capture that
// pose before changing any classes. A rotated rectangle keeps its center.
function fly(link, layer) {
  const rect = link.getBoundingClientRect();
  const style = getComputedStyle(link);
  const matrix = new DOMMatrixReadOnly(style.transform);
  const angle = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
  const w = parseFloat(style.width), h = parseFloat(style.height);
  const x = rect.left + rect.width / 2 - layer.clientWidth / 2;
  const y = rect.top + rect.height / 2 - layer.clientHeight / 2;
  const size = Math.min(layer.clientWidth * .49 / w, layer.clientHeight * .43 / h);
  const cover = Math.max(layer.clientWidth / w, layer.clientHeight / h) * 1.12;
  const bow = (Math.sign(x) || 1) * w * .52;
  const card = document.createElement('div');
  card.className = 'card played-card';
  card.dataset.page = link.dataset.page;
  const face = link.querySelector('.face').cloneNode(true);
  card.append(face);
  layer.append(card);

  const pose = (ms, dx, dy, tilt, scale, easing = 'linear') => ({
    offset:ms / drawTime, easing,
    transform:`translate3d(${dx}px,${dy}px,0) rotate(${tilt}deg) scale(${scale})`
  });
  card.animate([
    pose(0, x, y, angle, 1, 'ease-out'),
    pose(70, x + bow * .2, y - h * .38, angle * 1.1, 1.1, 'ease-in'),
    pose(144, x * .65 + bow, y * .39, angle * .55, (1.1 + size) / 2, 'cubic-bezier(.2,.6,.3,1)'),
    pose(232, 0, 0, 0, size),
    pose(expandAt, 0, 0, 0, size, 'cubic-bezier(.58,.05,.85,.6)'),
    pose(drawTime, 0, 0, 0, cover)
  ], { duration:drawTime, fill:'both' });
  face.querySelector('b').animate([{opacity:1},{opacity:0}], { delay:expandAt, duration:58, fill:'forwards' });
  return card;
}

// Each middle frame is fully opaque over the entire viewport. Run the two
// halves separately so a slow render cannot uncover the outgoing scene.
const prints = {
  p3: [
    { transform:'scale(0)' },
    { transform:'scale(2)', opacity:1 },
    { transform:'scale(2.7)', opacity:0 }
  ],
  p4: [
    { transform:'translateY(-110%)' }, { transform:'translateY(0)' }, { transform:'translateY(110%)' }
  ],
  p5: [
    { clipPath:'polygon(0 0,0% 0,-45% 100%,0 100%)' },
    { clipPath:'polygon(0 0,145% 0,100% 100%,0 100%)' },
    { clipPath:'polygon(145% 0,145% 0,100% 100%,100% 100%)' }
  ]
};

export function setupHand({ motion, prepare, render }) {
  const hand = document.querySelector('.hand');
  const links = [...hand.querySelectorAll('a')];
  let flight, queued, fade, bounce;

  function reset() {
    bounce?.cancel();
    if (fade) {
      fade.skipTransition();
      fade = null;
      // Back/forward changes the URL before the browser captures the old view.
      // A tap during that capture must not leave the hand on the previous URL.
      const route = location.pathname.slice(1);
      if (document.documentElement.dataset.scene !== route) render(prepare(route), true);
    }
    queued = null;
    if (!flight) return;
    flight.layer.remove();
    flight.link.classList.remove('drawn');
    hand.classList.remove('playing');
    flight = null;
  }

  function crossfade(update) {
    if (!document.startViewTransition) {
      update();
      document.querySelector('main').animate([{opacity:.1},{opacity:1}], { duration:160 });
      return;
    }
    const transition = document.startViewTransition(() => {
      if (fade === transition) update();
    });
    fade = transition;
    transition.finished.then(() => { if (fade === transition) fade = null; });
  }

  async function select(link) {
    if (flight?.covered) {
      queued = link;
      return;
    }
    if (flight?.link === link) return;
    reset();
    if (link.pathname === location.pathname) {
      if (!motion.matches) {
        bounce = link.animate([{translate:'0 0'},{translate:'0 -0.14em'},{translate:'0 0'}],
          { duration:235, easing:'ease-out' });
      }
      return;
    }
    const page = link.dataset.page;
    const media = prepare(page);
    const commit = () => {
      history.pushState(null, '', link.href);
      render(media);
    };
    if (motion.matches) return crossfade(commit);

    const layer = document.createElement('div');
    layer.className = 'card-transition';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
    const job = flight = { link, layer, covered:false };
    const card = fly(link, layer);
    link.classList.add('drawn');
    hand.classList.add('playing');
    const print = document.createElement('div');
    print.className = 'imprint';
    print.dataset.page = page;
    layer.append(print);
    const [start, full, end] = prints[page];
    await print.animate([start, full], {
      delay:expandAt, duration:drawTime - expandAt, easing:'ease-in', fill:'both'
    }).finished;
    if (flight !== job) return;
    job.covered = true;
    commit();
    card.remove();
    link.classList.remove('drawn');
    hand.classList.remove('playing');
    await print.animate([full, end], { duration:revealTime, easing:'ease-out', fill:'forwards' }).finished;
    if (flight !== job) return;
    layer.remove();
    flight = null;
    if (queued) select(queued);
  }

  hand.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(link);
  });
  hand.addEventListener('keydown', event => {
    const index = links.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = {
      ArrowLeft:(index + links.length - 1) % links.length, ArrowRight:(index + 1) % links.length,
      Home:0, End:links.length - 1, ' ':index
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    if (event.key === ' ') select(links[index]);
    else links[target].focus({preventScroll:true});
  });
  window.addEventListener('popstate', () => {
    reset();
    const media = prepare(location.pathname.slice(1));
    crossfade(() => render(media, true));
  });
  motion.addEventListener('change', () => {
    const pending = queued || (flight && !flight.covered && flight.link);
    reset();
    if (pending) select(pending);
  });
}
