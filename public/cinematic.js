(() => {
  const stage = document.querySelector('.cinematic-stage');
  if (!stage) return;
  const scenes = [...stage.querySelectorAll('.stage-scene')];
  const source = [...document.querySelectorAll('.cinema-frame')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 0, frozen = 0, frame = 0;
  const ribbon = document.querySelector('#morph-ribbon');
  const edge = document.querySelector('#morph-edge');
  const glow = document.querySelector('#morph-glow');
  let ambientFrame = 0, lastPaint = 0;
  const editor = new URLSearchParams(location.search).get('editor') === '1';

  function syncImages() {
    source.forEach((element, index) => {
      const style = getComputedStyle(element);
      if (style.backgroundImage && style.backgroundImage !== 'none') {
        scenes[index].style.backgroundImage = style.backgroundImage;
        scenes[index].style.backgroundPosition = style.backgroundPosition;
      }
      scenes[index].style.filter = style.filter;
    });
  }
  function progress() {
    const range = document.documentElement.scrollHeight - innerHeight;
    return range > 0 ? Math.max(0, Math.min(1, scrollY / range)) : 0;
  }
  function paint() {
    frame = 0;
    if (editor) return;
    const p = progress();
    if (!paused && !motion.matches) frozen = p;
    const travel = paused || motion.matches ? frozen : p;
    scenes.forEach((scene, index) => {
      scene.style.opacity = index === selected ? '1' : '0';
    });
    stage.style.setProperty('--stage-y', ((travel - .5) * -4) + 'vh');
    stage.style.setProperty('--stage-x', ((travel - .5) * 2) + 'vw');
    stage.style.setProperty('--stage-scale', String(1.15 + travel * .16));
    const shade = Math.min(.38, Math.max(0, scrollY / Math.max(innerHeight, 1) - .55) * .32);
    stage.style.setProperty('--stage-dark', String(shade));
    drawMorph(travel, frozen * 2);
  }
  function drawMorph(p, time) {
    if (!ribbon || !edge) return;
    const wave = motion.matches || paused ? 0 : Math.sin(time) * 28;
    const x = 1190 - p * 180 + wave;
    const y = 310 + p * 170 - wave * .6;
    const curve = 'M 1530 20 C 1290 55 ' + (x + 190) + ' ' + (y - 110) + ' ' + x + ' ' + y +
      ' C ' + (x - 220) + ' ' + (y + 100) + ' 1110 700 800 950';
    const back = ' C 1090 760 ' + (x - 90) + ' ' + (y + 190) + ' ' + (x + 50) + ' ' + (y + 55) +
      ' C ' + (x + 220) + ' ' + (y - 90) + ' 1400 180 1530 20 Z';
    ribbon.setAttribute('d', curve + back);
    if (glow) glow.setAttribute('d', curve + back);
    edge.setAttribute('d', curve);
  }
  function ambient(now) {
    ambientFrame = 0;
    if (editor || motion.matches || paused || document.hidden) return;
    if (now - lastPaint > 32) {
      lastPaint = now;
      drawMorph(progress(), now / 1800);
    }
    ambientFrame = requestAnimationFrame(ambient);
  }
  function restartAmbient() {
    cancelAnimationFrame(ambientFrame);
    ambientFrame = requestAnimationFrame(ambient);
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  source.forEach(element => new MutationObserver(() => { syncImages(); queue(); })
    .observe(element, {attributes:true, attributeFilter:['style']}));
  document.querySelectorAll('[data-go-scene]').forEach(button => button.addEventListener('click', () => {
    selected = Number(button.dataset.goScene);
    queue();
  }));
  document.querySelector('.pause-scene').addEventListener('click', () => {
    queue();
    restartAmbient();
  });
  window.addEventListener('scroll', queue, {passive:true});
  window.addEventListener('resize', queue, {passive:true});
  window.addEventListener('autoadrian:settings', () => { syncImages(); queue(); });
  motion.addEventListener('change', () => { queue(); restartAmbient(); });
  document.addEventListener('visibilitychange', restartAmbient);
  syncImages();
  if (!motion.matches) frozen = progress();
  queue();
  restartAmbient();
})();
