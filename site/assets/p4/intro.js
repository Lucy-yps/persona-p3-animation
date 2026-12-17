import { butterfly, television } from './television.js';

const clamp = n => Math.max(0, Math.min(n, 1));
const mix = (a, b, t) => a + (b - a) * t;

// Timed poses use seconds so that a slow frame does not delay the hand-off.
function pose(time, frames) {
  let end = 1;
  while (end < frames.length - 1 && frames[end][0] < time) end++;
  const a = frames[end - 1], b = frames[end];
  const t = clamp((time - a[0]) / (b[0] - a[0]));
  return a.slice(1).map((v, i) => mix(v, b[i + 1], t));
}

const camera = [
  [.26,0],[.60,.02],[.93,.049],[1.25,.075],[1.875,.15],[2.2,.196],
  [2.5,.242],[2.93,.296],[3.125,.324],[3.75,.407],[4.375,.47],[5,.554],[5.625,.69],[6.25,.864]
];
// x and y in the frame, span, tilt, and the angle of the wing beat.
const flight = [
  [.84,-.45,1.35,1.04,-48,0],[.96,.06,.83,1.26,-30,63],[1.09,.37,.19,.93,7,108],
  [1.16,.57,.32,.88,19,42],[1.25,.75,.13,.63,3,108],[1.36,.65,.31,.34,-24,12],
  [1.50,.55,.19,.16,-15,62],[1.64,.51,.27,.12,-29,-18],[1.78,.465,.19,.11,-4,66],
  [1.89,.492,.30,.105,31,-15],[1.97,.52,.33,.1,23,63],[2.08,.516,.18,.103,1,-24],
  [2.17,.51,.28,.095,-9,49],[2.25,.51,.368,.105,0,-9],[2.34,.515,.36,.104,0,-33],
  [2.47,.516,.345,.115,0,9],[2.59,.518,.34,.132,0,-8],[2.65,.52,.34,.13,0,-33]
];

const aperture = new Path2D('M0 -1 Q.08 -.08 1 0 Q.08 .08 0 1 Q-.08 .08 -1 0 Q-.08 -.08 0 -1');
const glint = new Path2D('M0 -1 C.09 -.13 .13 -.09 1 0 C.13 .09 .09 .13 0 1 C-.09 .13 -.13 .09 -1 0 C-.13 -.09 -.09 -.13 0 -1');
const starColours = ['white','#03fafd','white','#ff3280','white','#ff9845','white'];
const lemon = '#fffc22';

function shape(ctx, path, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = colour;
  ctx.fill(path);
  ctx.restore();
}

// Eight mirrored wedges form a chequered tunnel around the star aperture.
function tunnel(ctx, radius, time) {
  ctx.fillStyle = 'black';
  ctx.fillRect(-16,-16,32,32);
  ctx.save();
  ctx.scale(radius, radius);
  for (let sector = 0; sector < 8; sector++) {
    ctx.save();
    ctx.rotate(Math.floor(sector / 2) * Math.PI / 2);
    if (sector % 2) ctx.scale(-1,1);
    ctx.clip(new Path2D('M0 0L0 -9L9 -9Z'));
    if (radius < .56) {
      const bands = ctx.createLinearGradient(0,-1,.64,-1.64);
      ['#fff','#19fbff','#ffe52b','#fff','#ff7300','#fff73d','#c6ee00','#187500','#fff'].forEach(
        (colour,i) => { bands.addColorStop(i/9,colour); bands.addColorStop((i+1)/9,colour); }
      );
      ctx.fillStyle = bands;
      for (let i=0; i<4; i++) {
        for (let j=0; j<4; j++) {
          if ((i + j) % 2 === 0) ctx.fillRect(.63*j,-.63*(i+1),.63,.63);
        }
      }
    }
    ctx.restore();
  }
  ctx.restore();
  const rings = [[1.65,'#f40004'],[1.41,'black'],[1.31,'white'],[1.23,'black'],
    [1.18,'white'],[1.13,'black'],[1.08,'white'],[1.03,'black'],[.96,lemon],[.81,'black']];
  // The checkerboard and outer stripes pass the camera first.
  for (const [size,colour] of rings) {
    const speed = size > 1 ? 7 : size > .9 ? 1.25 : 0;
    shape(ctx,aperture,0,0,radius*size*(1+speed*time*time),colour);
  }
  ctx.scale(radius*.68,radius*.68);
  ctx.clip(aperture);
  ctx.scale(1/(radius*.68),1/(radius*.68));
}

function sky(ctx, time, w, h, unit) {
  const scale = ctx.canvas.width / w;
  ctx.setTransform(scale, 0, 0, scale, ctx.canvas.width/2, ctx.canvas.height/2);
  ctx.save();
  if (time < .93) {
    const [radius] = pose(time, [[0,.18],[.24,.32],[.38,.39],[.625,.56],[.77,.88],[.93,2]]);
    const size = Math.max(w,h*1.65);
    ctx.scale(size,size);
    tunnel(ctx,radius,time);
    ctx.scale(1/size,1/size);
  }
  const r = Math.hypot(w,h) / 2;
  if (time < 2.88) {
    const blue = ctx.createRadialGradient(0,0,0,0,0,unit*.55);
    blue.addColorStop(0,'#040241');
    blue.addColorStop(.74,'#060478');
    ctx.fillStyle = blue;
    ctx.fillRect(-w/2,-h/2,w,h);
  }
  if (time > 2.53) {
    ctx.fillStyle = lemon;
    ctx.beginPath();
    ctx.arc(0,0,r*clamp((time-2.53)/.34)+1,0,2*Math.PI);
    ctx.fill();
  }

  const travel = time * .24 + .43 * Math.min(1,time);
  for (let n=0; n<62; n++) {
    const a = 2.4*n, depth = (n*.732 + travel) % 1;
    const d = r * depth * depth;
    const x = Math.sin(a)*d, y = Math.cos(a)*d;
    if (Math.abs(x)>w*.56 || Math.abs(y)>h*.6) continue;
    const size = unit*depth*(.011+.008*Math.sin(6*time+3*n)) * (n%11 === 0 ? 3 : 1);
    const colour = starColours[n % starColours.length];
    if (colour !== 'white') shape(ctx,glint,x,y,size*1.34,colour);
    shape(ctx,glint,x,y,size,'white');
  }
  ctx.restore();
}

function move(node, value) {
  node.setAttribute('transform',value);
}

function flap(bug, time, w, h, unit, screen) {
  const visible = time >= .84 && time < 2.56;
  bug.style.display = visible ? '' : 'none';
  if (!visible) return;
  const [x,y,span,tilt,beat] = pose(time, flight);
  const scale = span * unit / 307;
  const landing = clamp((time - 2.17)/.10);
  const cx = mix(x*w,w/2+screen*.064,landing);
  const cy = mix(y*h,h/2-screen*.42,landing);
  const tuck = clamp((time - 2.23)/.19);
  move(bug,`translate(${cx} ${cy}) rotate(${tilt}) scale(${scale} ${scale*(1-.6*tuck)})`);
  bug.style.setProperty('--cells', 1-tuck);
  // On the downstroke the forewing travels farther than the trailing edge.
  // Keep the two tips on opposite sides of the body even in close-up.
  const down = clamp(beat/108);
  for (const side of [-1,1]) {
    const wing = bug.querySelector(side === -1 ? '.left' : '.right');
    const yaw = Math.sin(time*17)*8*(1-landing);
    const fold = 1+.11*side*Math.sin(14*time);
    const angle = Math.min(0,beat)+side*yaw;
    move(wing, `scale(${side*fold} 1) rotate(${angle}) matrix(${1-.29*down} ${1.54*down} ${.28*down} ${1+.28*down} 0 0)`);
  }
  bug.style.opacity = clamp((2.56-time)/.1);
}

export function setupIntro(page, motion) {
  const button = document.querySelector('.works-intro');
  const canvas = button.querySelector('canvas');
  const art = button.querySelector('.ident-art');
  const logo = page.querySelector('.station-tv');
  const hand = document.querySelector('.hand');
  logo.innerHTML = `<svg aria-hidden="true" viewBox="-224 -312 530 570">${television('station')}</svg>`;
  art.innerHTML = television('intro') + butterfly;
  const tv = art.querySelector('.television');
  const bug = art.querySelector('.butterfly');
  const aerial = tv.querySelector('.aerial');
  const frame = tv.querySelector('.cabinet');
  const rays = tv.querySelector('.rainbow');
  const sync = tv.querySelector('.sync');
  const roll = tv.querySelector('.roll');
  const echo = roll.querySelector('.echo');
  let raf, start, returnFocus;

  function draw(now) {
    start ??= now;
    const t = now === undefined ? 0 : Math.max(0, (now - start)/1000);
    if (t >= 6.82) return stop();
    const w = button.clientWidth, h = button.clientHeight;
    const ratio = Math.min(devicePixelRatio,1.5);
    if (canvas.width !== Math.round(w*ratio) || canvas.height !== Math.round(h*ratio)) {
      canvas.width = Math.round(w*ratio);
      canvas.height = Math.round(h*ratio);
    }
    const unit = Math.min(h*1.84, w*1.63, Math.max(w,h*1.42));
    sky(canvas.getContext('2d'),t,w,h,unit);
    const [zoom] = pose(t,camera);
    // Keep the entire wordmark visible on a portrait phone during the push in.
    const screen = unit * zoom - Math.max(0,unit*.864-w*.98) * clamp((zoom-.45)/.414);
    flap(bug,t,w,h,unit,screen);
    frame.style.display = t < 2.59 ? 'none' : '';
    aerial.style.display = t < 2.41 ? 'none' : '';
    const [ears] = pose(t,[[2.41,.05],[2.59,.4],[2.79,1.1],[2.96,1]]);
    move(aerial,`translate(24 -145) scale(${ears}) translate(-24 145)`);
    const [sx,sy] = pose(t,[[2.55,1,1],[2.65,1.55,.53],[2.79,.74,1.34],[2.94,1,1],[3.04,1.04,.94],[3.16,1,1]]);
    const [spread] = pose(t,[[2.76,.001],[2.97,1.2],[3.08,1]]);
    move(rays,`scale(1 ${spread})`);
    sync.setAttribute('visibility', t>=3.02 && t<3.18 ? 'visible' : 'hidden');
    sync.setAttribute('fill', t<3.1 ? 'black' : 'white');
    move(sync,`scale(${t<3.1?1:.17} 1)`);
    roll.style.display = t < 3.18 ? 'none' : '';
    echo.setAttribute('visibility', t < 3.37 ? 'visible' : 'hidden');
    const [shift] = pose(t,[[3.18,205],[3.29,101],[3.37,-8],[3.44,0]]);
    move(roll,`translate(0 ${shift})`);

    // Land the very same drawing in the real heading, including after a resize.
    const progress = clamp((t-6.23)/.59);
    const settle = progress*progress*(3-2*progress);
    let x = w/2, y = h/2, size = screen/360;
    if (settle) {
      const target = logo.getBoundingClientRect();
      x = mix(x,target.left+target.width*224/530,settle);
      y = mix(y,target.top+target.height*312/570,settle);
      size = mix(size,target.width/530,settle);
    }
    move(tv,`translate(${x} ${y}) scale(${size*sx} ${size*sy})`);
    canvas.style.opacity = 1 - settle;
    raf = requestAnimationFrame(draw);
  }

  function stop() {
    if (button.hidden) return;
    cancelAnimationFrame(raf);
    const restore = document.activeElement === button;
    button.hidden = true;
    page.inert = hand.inert = false;
    page.classList.remove('intro-running');
    if (restore) returnFocus.focus({preventScroll:true});
  }

  function play() {
    if (motion.matches || !button.hidden) return;
    returnFocus = hand.contains(document.activeElement) ? document.activeElement : logo;
    page.scrollTop = 0;
    page.inert = hand.inert = true;
    page.classList.add('intro-running');
    button.hidden = false;
    button.focus({preventScroll:true});
    // Paint the first pose immediately. Start counting from the first browser
    // frame so that page layout on a cold load cannot swallow the opening.
    start = undefined;
    draw();
  }

  function updateMotion() {
    if (motion.matches) stop();
    logo.disabled = motion.matches;
    logo.title = motion.matches ? '' : '重播片头';
    logo.setAttribute('aria-label',motion.matches ? 'MY WORKS' : 'MY WORKS，重播片头');
  }
  updateMotion();
  motion.addEventListener('change',updateMotion);
  button.addEventListener('click',stop);
  window.addEventListener('keydown',event => {
    if (!button.hidden && event.key === 'Escape') stop();
  });
  logo.addEventListener('click',play);
  return {play,stop};
}
