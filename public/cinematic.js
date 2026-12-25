(() => {
  const root = document.documentElement;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const editor = new URLSearchParams(location.search).get('editor') === '1';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => editor || (window.autoMotionPaused ? window.autoMotionPaused() : reduce.matches);
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const set = (el, name, value) => el.style.setProperty(name, value);

  const ignition = $('.ignition');
  let seen = false;
  try { seen = sessionStorage.getItem('aam-ignition') === '1'; sessionStorage.setItem('aam-ignition', '1'); } catch {}
  if (editor || reduce.matches || seen) { ignition.remove(); root.classList.add('lit'); }
  else {
    const finish = () => { root.classList.add('lit'); ignition.classList.add('off'); setTimeout(() => ignition.remove(), 900); };
    const panel = document.createElement('div'); panel.className = 'engine';
    panel.innerHTML = '<button type="button">ACCENDI IL MOTORE</button><button type="button">Entra senza audio</button>';
    ignition.removeAttribute('aria-hidden'); ignition.append(panel);
    const [go, skip] = panel.children;
    const t = setTimeout(finish, 8000);
    skip.onclick = () => { clearTimeout(t); finish(); };
    go.onclick = () => {
      clearTimeout(t); panel.remove(); window.engineSound?.();
      ignition.getAnimations({subtree:true}).forEach(a => { a.cancel(); a.play(); });
      setTimeout(finish, 3200);
    };
  }
  const bar = $('.topbar');
  const solid = () => bar.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', solid, {passive:true}); solid();
  if (editor) return;
  root.classList.add('motion-ready');

  const cinema = $('.cinema'), pin = $('.cinema-pin'), road = $('.trust-strip'), method = $('.method');
  const rig = $('.rig'), steps = $$('.method-steps > div'), spots = $$('.spot');
  const ribbonA = $('.ribbon-a .ribbon-track'), ribbonB = $('.ribbon-b .ribbon-track');
  const needle = $('.needle'), tachArc = $('.tach .rev-arc'), footer = $('footer');

  // Repeat the three claims so both ribbons loop without gaps (copies are not editable).
  function buildRibbons() {
    ribbonA.querySelectorAll('.copy').forEach(n => n.remove());
    ribbonB.textContent = '';
    const source = ribbonA.querySelector('.ribbon-set');
    const copy = () => {
      const c = source.cloneNode(true);
      c.classList.add('copy'); c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('[data-edit]').forEach(n => { n.removeAttribute('data-edit'); n.removeAttribute('data-kind'); });
      return c;
    };
    for (let i = 0; i < 3; i++) ribbonA.append(copy());
    for (let i = 0; i < 4; i++) ribbonB.append(copy());
  }

  // Titles come in letter by letter, like a speedometer filling up.
  function split() {
    $$('h1 [data-edit], h2 [data-edit]').forEach(node => {
      if (node.querySelector('.ch')) return;
      const text = node.textContent;
      node.setAttribute('aria-label', text);
      node.textContent = '';
      let i = 0;
      text.split(/(\s+)/).forEach(word => {
        if (!word.trim()) { node.append(word); return; }
        const w = document.createElement('span'); w.className = 'word'; w.setAttribute('aria-hidden', 'true');
        [...word].forEach(letter => {
          const c = document.createElement('span'); c.className = 'ch'; c.textContent = letter;
          set(c, '--i', i++); w.append(c);
        });
        node.append(w);
      });
    });
    buildRibbons();
  }

  const seeing = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-visible'); seeing.unobserve(e.target); }
  }), {threshold:.08});
  $$('.section-heading, .contact-copy, .contact-form, .method-copy').forEach(n => seeing.observe(n));
  window.addEventListener('autoadrian:cars', () => $$('.car-card').forEach(card => { card.classList.add('card-wait'); seeing.observe(card); }));
  let ready = false;
  const start = () => { if (ready) return; ready = true; split(); };
  window.addEventListener('autoadrian:ready', start);
  setTimeout(start, 2500);

  // Cursor works as a torch in the dark garage; cards tilt toward it.
  let mx = .68, my = .55, tx = mx, ty = my, lastMove = -9999;
  pin.addEventListener('pointermove', e => {
    const r = pin.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; lastMove = performance.now();
  }, {passive:true});
  const grid = $('#car-grid');
  grid.addEventListener('pointermove', e => {
    const card = e.target.closest('.car-card');
    if (!card || e.pointerType !== 'mouse' || still()) return;
    const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    set(card, '--rx', ((.5 - y) * 7) + 'deg'); set(card, '--ry', ((x - .5) * 9) + 'deg');
    set(card, '--gx', x * 100 + '%'); set(card, '--gy', y * 100 + '%');
  });
  grid.addEventListener('pointerout', e => {
    const card = e.target.closest('.car-card');
    if (card && !card.contains(e.relatedTarget)) { set(card, '--rx', '0deg'); set(card, '--ry', '0deg'); }
  });

  // Dust in the headlights (hero) and light trails (road scene).
  function surface(canvas) {
    const ctx = canvas.getContext('2d'); const s = {canvas, ctx, w:0, h:0, on:true};
    s.size = () => {
      const d = Math.min(devicePixelRatio || 1, 1.5);
      s.w = canvas.clientWidth; s.h = canvas.clientHeight;
      canvas.width = s.w * d; canvas.height = s.h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    s.size();
    new IntersectionObserver(([e]) => s.on = e.isIntersecting).observe(canvas);
    return s;
  }
  const dust = surface($('.dust')), trails = surface($('.trails'));
  const motes = Array.from({length:90}, () => ({x:Math.random(), y:Math.random(), r:Math.random()*1.7+.3, v:Math.random()*.5+.2}));
  const streaks = Array.from({length:46}, (_, i) => ({x:Math.random(), y:.08 + Math.random()*.86, len:.08+Math.random()*.3, v:.15+Math.random()*.55, red:i%2===0, t:Math.random()*2+.6}));
  addEventListener('resize', () => { dust.size(); trails.size(); }, {passive:true});

  let lastY = scrollY, speed = 0, offset = 0, last = 0, time = 0, scrolledOnce = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (document.hidden) return;
    const vh = innerHeight, y = scrollY;
    const delta = y - lastY; lastY = y;
    speed += (Math.min(1, Math.abs(delta) / 60) - speed) * .08;
    const max = root.scrollHeight - vh;
    set(root, '--progress', max > 0 ? y / max : 0);
    const moving = !still();
    set(root, '--speed', moving ? speed.toFixed(3) : 0);
    const rev = moving ? clamp(.14 + speed * .86) : .14;
    needle.setAttribute('transform', 'rotate(' + (-135 + rev * 270) + ' 50 50)');
    tachArc.style.strokeDashoffset = String(100 - rev * 75);

    // Method: scrubbed by scroll even when autoplay is paused, since the visitor drives it.
    const m = method.getBoundingClientRect();
    const mp = clamp(-m.top / Math.max(1, m.height - vh));
    const step = mp < .3 ? 0 : mp < .66 ? 1 : 2;
    steps.forEach((s, i) => s.classList.toggle('on', i === step));
    spots.forEach((s, i) => s.classList.toggle('on', i === step));
    method.dataset.step = step;
    set(method, '--scan', mp);

    if (!moving) return;
    time += dt;
    const h = cinema.getBoundingClientRect();
    set(cinema, '--out', clamp(-h.top / Math.max(1, h.height - vh)).toFixed(4));
    if (now - lastMove > 2500) { tx = .62 + Math.sin(time * .55) * .24; ty = .56 + Math.sin(time * .9) * .12; }
    mx += (tx - mx) * .09; my += (ty - my) * .09;
    set(pin, '--mx', (mx * 100).toFixed(2) + '%'); set(pin, '--my', (my * 100).toFixed(2) + '%');
    set(pin, '--px', (mx - .5).toFixed(3)); set(pin, '--py', (my - .5).toFixed(3));

    const rr = road.getBoundingClientRect();
    if (rr.top < vh && rr.bottom > 0) {
      set(road, '--pass', clamp((vh - rr.top) / (vh + rr.height)).toFixed(4));
      offset += dt * 70 + Math.abs(delta) * .7;
      const wa = ribbonA.firstElementChild.offsetWidth || 1;
      ribbonA.style.transform = 'translate3d(' + (-(offset % wa)) + 'px,0,0)';
      ribbonB.style.transform = 'translate3d(' + ((offset % wa) - wa) + 'px,0,0)';
    }
    const f = footer.getBoundingClientRect();
    if (f.top < vh) set(footer, '--stretch', clamp((vh - f.top) / f.height).toFixed(3));

    if (dust.on) {
      const {ctx, w, h:dh} = dust; ctx.clearRect(0, 0, w, dh);
      for (const p of motes) {
        p.y -= p.v * dt * .045; p.x += Math.sin(time * p.v + p.y * 9) * dt * .008;
        if (p.y < 0) { p.y = 1; p.x = Math.random(); }
        const d = Math.hypot((p.x - mx) * w, (p.y - my) * dh);
        ctx.fillStyle = 'rgba(220,232,255,' + clamp(1 - d / 380) * .8 + ')';
        ctx.beginPath(); ctx.arc(p.x * w, p.y * dh, p.r, 0, 7); ctx.fill();
      }
    }
    if (trails.on) {
      const {ctx, w, h:th} = trails; ctx.clearRect(0, 0, w, th);
      ctx.globalCompositeOperation = 'lighter';
      for (const s of streaks) {
        const dir = s.red ? 1 : -1;
        s.x += dir * s.v * dt * (1 + speed * 7);
        if (s.x > 1.4) s.x = -.4; if (s.x < -.4) s.x = 1.4;
        const head = s.x * w, tail = head - dir * s.len * w * (1 + speed * 2.5);
        const g = ctx.createLinearGradient(tail, 0, head, 0);
        const c = s.red ? '255,42,31' : '214,230,255';
        g.addColorStop(0, 'rgba(' + c + ',0)'); g.addColorStop(1, 'rgba(' + c + ',.75)');
        ctx.strokeStyle = g; ctx.lineWidth = s.t; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tail, s.y * th); ctx.lineTo(head, s.y * th); ctx.stroke();
      }
    }
  }
  requestAnimationFrame(frame);
})();
