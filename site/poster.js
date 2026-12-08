// Draw static print layers at the actual viewport size. Animation runs on
// separate compositor layers, so a settled scene needs no canvas frame loop.
function polygon(c, points, color) {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  c.fill();
}

function tide(c, w, h, x, y, mobile) {
  const sky = c.createLinearGradient(0, h, w*.8, 0);
  sky.addColorStop(0,'#021430'); sky.addColorStop(.52,'#07367b'); sky.addColorStop(1,'#147ebb');
  c.fillStyle=sky; c.fillRect(0,0,w,h);
  const r = h*(mobile ? .31 : .38);
  // A lunar disc with fine, irregular horizontal water reflections.
  c.save();
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.clip();
  const moon = c.createLinearGradient(0,y-r,0,y+r);
  moon.addColorStop(0,'#ccf8f1'); moon.addColorStop(.55,'#80e4eb'); moon.addColorStop(1,'#228cc7');
  c.fillStyle=moon; c.fillRect(x-r,y-r,2*r,2*r);
  for (let i=0; i<115; i++) {
    const row = y-r+i*r/55, start=x+r*Math.sin(i*7.3);
    const band = r*(.22+.23*Math.cos(i*2.47));
    c.fillStyle=i%4 ? '#d4fffa66' : '#147cc664';
    c.fillRect(start,row,band,1+i%3);
  }
  c.restore();
  // Contour lines come in and out of the water as a family of waves.
  for(let i=0;i<112;i++) {
    c.beginPath();
    for(let j=0;j<=140;j++) {
      const t=j/140, phase=i*.013;
      const curve=.07*Math.sin(t*8+phase)+.04*Math.sin(t*15-phase)
        -.2*t+.055*Math.cos(t*4-i*.022);
      const yy=h*(.66+i*.0048+curve);
      if (j) c.lineTo(w*t,yy); else c.moveTo(0,yy);
    }
    c.strokeStyle=i%11<2 ? '#55d7eb8a' : i%4===0 ? '#3598be93' : '#143d75';
    c.lineWidth=i%11===0 ? 1.9 : .8; c.stroke();
  }
  // Tiny points of reflected light, denser near the water line.
  for(let i=1;i<200;i++) {
    const u=(i*.618034)%1, v=(i*.754878)%1;
    c.fillStyle=i%5 ? '#8acfe354' : '#afecf4a8';
    c.fillRect(u*w,v*v*h*.98, i%14===0 ? 2 : 1, 1);
  }
}

function broadcast(c,w,h,x,y,mobile) {
  c.fillStyle='#f6c91b'; c.fillRect(0,0,w,h);
  c.save(); c.translate(x,y+h*.09); c.rotate(-.085);
  const ww = mobile ? w*1.05 : Math.max(w*.61,h*.85), hh=h*.74;
  const frame=(dw,dh,offset,color) => {
    c.beginPath(); c.roundRect(-dw/2+offset,-dh/2+offset,dw,dh,Math.min(dw,dh)*.16);
    c.fillStyle=color; c.fill();
  };
  frame(ww,hh,h*.022,'#ef8518'); frame(ww,hh,0,'#2b2b31');
  frame(ww*.975,hh*.969,0,'#f6db60'); frame(ww*.938,hh*.93,0,'#36343a');
  frame(ww*.912,hh*.891,0,'#e6ad1e'); c.clip();
  const palette=['#ffee72','#e8be24','#f8df40','#f29a22','#d5663a','#679894'];
  for(let i=0;i<6;i++){c.fillStyle=palette[i];c.fillRect(-ww/2+ww*i/6,-hh/2,ww/6+1,hh);}
  c.fillStyle='#26262e';c.fillRect(-ww/2,hh*.27,ww,hh*.035);
  for(let i=0;i<26;i++){
    c.fillStyle=i%2 ? '#f5df5d' : '#282831';
    c.fillRect(-ww/2+i*ww/26,hh*.31,ww/26+1,hh*.07);
  }
  c.restore();
  for(let i=0;i<43;i++) {
    const left=w*(.023+(i*.619)%1*.25), top=h*(.12+(i*.751)%1*.63);
    c.fillStyle='#ba891d55'; c.fillRect(left,top,1+w*((i*11)%19)/1100,1);
  }
}

function heist(c,w,h,x,y,mobile) {
  c.fillStyle='#e51d3b';c.fillRect(0,0,w,h);
  const r=h*(mobile?.36:.39);
  c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
  c.fillStyle='#fff1dc';c.fillRect(x-r,y-r,2*r,2*r);
  const step=Math.max(5,h*.009);
  for(let row=0;row<2*r/step;row++){
    for(let col=0;col<2*r/step;col++){
      const weight=row*step/(2*r);
      c.beginPath();c.arc(x-r+(col+.5*(row%2))*step,y-r+row*step,step*(.055+.45*weight**2),0,Math.PI*2);
      c.fillStyle='#d5273e';c.fill();
    }
  }
  c.restore();
  const slash=(points,color)=>polygon(c,points.map(([a,b])=>[a*w,b*h]),color);
  slash([[0,0],[.28,0],[0,.21]],'#251a25');
  slash([[0,.16],[.31,0],[.36,0],[0,.19]],'#fff1dc');
  slash([[0,.96],[.52,.64],[.46,.71],[.67,.64],[.22,1],[0,1]],'#ac1732');
  slash([[0,1],[.51,.77],[.4,.85],[.65,.76],[.27,1]],'#191820');
  slash([[.82,1],[1,.67],[1,1]],'#17161d');
  slash([[.91,1],[1,.81],[1,.84]],'#fff1dc');
}

export function paint(canvas, scene) {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if (!w || !h || !scene) return;
  const scale=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d');
  c.scale(scale,scale);
  const mobile=w<=720;
  const x=w*(mobile?.64:.69),y=h*(mobile?.425:.43);
  ({p3:tide,p4:broadcast,p5:heist})[scene](c,w,h,x,y,mobile);
}
