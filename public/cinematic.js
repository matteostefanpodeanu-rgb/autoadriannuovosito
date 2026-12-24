(() => {
  const stage = document.querySelector('.cinematic-stage');
  const canvas = stage?.querySelector('canvas');
  const ctx = canvas?.getContext('2d', {alpha:false});
  if (!ctx) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const editor = new URLSearchParams(location.search).get('editor') === '1';
  const hero = document.querySelector('.cinema');
  const palettes = [
    [[255,69,55],[255,157,72],[180,48,142],[57,66,169]],
    [[255,105,47],[255,201,101],[203,52,79],[106,45,128]],
    [[185,57,255],[255,88,150],[75,90,255],[31,172,211]]
  ];
  let colors = palettes[0].map(c => [...c]), target = 0;
  let w = 1, h = 1, scroll = 0, pointerX = 0, pointerY = 0, px = 0, py = 0;
  let raf = 0, last = 0, drawn = 0, time = 0, flowFrame = 0;
  const grain = document.createElement('canvas');
  grain.width = grain.height = 140;
  const g = grain.getContext('2d');
  const pixels = g.createImageData(140,140);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = Math.random() * 255;
    pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = n;
    pixels.data[i+3] = 255;
  }
  g.putImageData(pixels,0,0);
  stage.querySelector('.film-grain').style.backgroundImage = 'url(' + grain.toDataURL() + ')';
  function resize() {
    w = innerWidth; h = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.35);
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw();
  }
  function rgba(c,a) { return 'rgba(' + c.map(Math.round).join(',') + ',' + a + ')'; }
  function bloom(x,y,r,c,a) {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,rgba(c,a));
    gradient.addColorStop(.42,rgba(c,a*.42));
    gradient.addColorStop(1,rgba(c,0));
    ctx.fillStyle = gradient; ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function draw() {
    const t = time, p = scroll;
    const base = ctx.createLinearGradient(0,h,w,0);
    base.addColorStop(0,'#100e19'); base.addColorStop(.5,'#201221'); base.addColorStop(1,'#101629');
    ctx.fillStyle = base; ctx.fillRect(0,0,w,h);
    if (hero.style.backgroundColor) {
      ctx.save(); ctx.globalAlpha = .35;
      ctx.fillStyle = hero.style.backgroundColor; ctx.fillRect(0,0,w,h); ctx.restore();
    }
    const dx = px * w * .07, dy = py * h * .06;
    bloom(w*(.76 + .06*Math.sin(t*.21)) + dx,h*(.36 + .10*Math.cos(t*.17)) + dy,Math.max(w,h)*.61,colors[0],.72);
    bloom(w*(.92 - .12*p) - dx,h*(.72 + .08*Math.sin(t*.23)),Math.max(w,h)*.48,colors[2],.54);
    bloom(w*(.42 + .12*p),h*(.12 + .14*Math.cos(t*.19)),Math.max(w,h)*.38,colors[3],.48);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const unit = Math.max(w,h);
    function point(u, offset, layer) {
      return h*(.75 - .52*u + .19*Math.sin(u*4.7 + t*.25 + layer*.35 + p*2.7)) +
        offset + dy + h*.08*Math.sin(u*7.5 - t*.19 + layer*.5);
    }
    function trace(offset,layer,reverse) {
      const count = 48;
      for (let j = 0; j <= count; j++) {
        const u = reverse ? 1-j/count : j/count;
        const x = (u*1.35-.18)*w + dx;
        const y = point(u,offset,layer);
        if (j === 0 && !reverse) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
    }
    for (let layer = 0; layer < 5; layer++) {
      const offset = (layer-2)*h*.075;
      const thickness = h*(.10 + layer*.012);
      const ink = ctx.createLinearGradient(0,0,w,h*.3);
      ink.addColorStop(0,rgba(colors[3],0));
      ink.addColorStop(.25,rgba(colors[3],.12));
      ink.addColorStop(.53,rgba(colors[2],.32));
      ink.addColorStop(.78,rgba(colors[layer%2],.58));
      ink.addColorStop(1,rgba(colors[1],.12));
      ctx.beginPath(); trace(offset,layer,false); trace(offset+thickness,layer,true);
      ctx.closePath(); ctx.fillStyle = ink; ctx.fill();
      for (let line = 0; line < 6; line++) {
        ctx.beginPath(); trace(offset + thickness*line/6,layer,false);
        ctx.strokeStyle = rgba(colors[line%2 ? 1 : 0], .06 + line*.023);
        ctx.lineWidth = line === 0 ? 1.3 : .65; ctx.stroke();
      }
    }
    bloom(w*.79+dx,h*.36+dy,unit*.12,colors[1],.24);
    ctx.restore();
  }
  function tick(now) {
    raf = 0;
    if (document.hidden) return;
    const paused = typeof window.autoMotionPaused === 'function' && window.autoMotionPaused();
    const dt = last ? Math.min(50,now-last) : 0; last = now;
    if (!motion.matches && !paused && !editor) time += dt/1000;
    for (let c=0;c<colors.length;c++) for (let j=0;j<3;j++)
      colors[c][j] += (palettes[target][c][j]-colors[c][j]) * (motion.matches || paused || editor ? 1 : .075);
    px += (pointerX-px)*.045; py += (pointerY-py)*.045;
    if (now - drawn > 30 || motion.matches || paused || editor) { draw(); drawn = now; }
    if (!motion.matches && !paused && !editor) raf = requestAnimationFrame(tick);
  }
  function request() { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }
  function updateFlow() {
    flowFrame = 0;
    const max = document.documentElement.scrollHeight-innerHeight;
    if (!pausedNow() || editor) scroll = max > 0 ? Math.max(0,Math.min(1,scrollY/max)) : 0;
    const local = Math.min(1,Math.max(0,scrollY/Math.max(1,innerHeight)));
    if (!motion.matches && !editor && !pausedNow()) {
      hero.style.setProperty('--hero-flow', String(local));
      document.querySelectorAll('.flow-layer').forEach((el,i) => {
        const rect = el.getBoundingClientRect();
        const v = Math.max(-1,Math.min(1,(rect.top+rect.height/2-innerHeight/2)/innerHeight));
        el.style.setProperty('--flow-y', (v*(i%2 ? -25 : 35))+'px');
        el.style.setProperty('--flow-x', (v*(i%2 ? 12 : -12))+'px');
      });
    }
    request();
  }
  function pausedNow() { return typeof window.autoMotionPaused === 'function' && window.autoMotionPaused(); }
  function queueFlow() { if (!flowFrame) flowFrame = requestAnimationFrame(updateFlow); }
  if (!editor) document.querySelectorAll('.section-heading,.method-copy,.contact-copy,.contact-form,.inventory-tools,.trust-strip').forEach(el => el.classList.add('flow-layer'));
  window.addEventListener('scroll',queueFlow,{passive:true});
  window.addEventListener('resize',() => { resize(); queueFlow(); },{passive:true});
  window.addEventListener('pointermove',event => {
    if (motion.matches || pausedNow() || event.pointerType !== 'mouse') return;
    pointerX = (event.clientX/w-.5)*2; pointerY = (event.clientY/h-.5)*2;
  },{passive:true});
  window.addEventListener('pointerleave',() => { pointerX = pointerY = 0; });
  document.querySelectorAll('[data-go-scene]').forEach(button => button.addEventListener('click',() => {
    target = Number(button.dataset.goScene); request();
  }));
  window.addEventListener('autoadrian:scene',event => { target = Number(event.detail) || 0; request(); });
  document.querySelector('.pause-scene').addEventListener('click',() => { cancelAnimationFrame(raf); raf=0; request(); });
  motion.addEventListener('change',() => { cancelAnimationFrame(raf); raf=0; request(); });
  document.addEventListener('visibilitychange',() => { cancelAnimationFrame(raf); raf=0; request(); });
  new MutationObserver(request).observe(hero,{attributes:true,attributeFilter:['style']});
  resize(); queueFlow(); request();
})();
