// Draw static print layers at the actual viewport size. Animation runs on
// separate compositor layers, so a settled scene needs no canvas frame loop.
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

export function paint(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  const mobile = w <= 720;
  tide(c, w, h, w * (mobile ? .64 : .69), h * (mobile ? .425 : .43), mobile);
}
