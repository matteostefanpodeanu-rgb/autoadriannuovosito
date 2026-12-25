(() => {
  const editing = new URLSearchParams(location.search).get('editor') === '1' && window.parent !== window;
  const nodes = [...document.querySelectorAll('[data-edit]')];
  const originals = new Map(nodes.map(node => [node.dataset.edit, {
    text:node.textContent, src:node.getAttribute('src'), scene:node.style.getPropertyValue('--scene-image')
  }]));
  let layout = {};
  let selected = null;
  let pageOrder = '';
  const find = id => nodes.find(node => node.dataset.edit === id);
  const send = message => { if (editing) window.parent.postMessage({channel:'autoadrian-visual', ...message}, location.origin); };
  let motionObserver;
  if ('IntersectionObserver' in window) {
    motionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.remove('visual-wait');
        entry.target.classList.add('visual-in');
        motionObserver.unobserve(entry.target);
      }
    }), {threshold:.08});
  }
  function apply(next) {
    layout = next && typeof next === 'object' ? next : {};
    const order = Array.isArray(layout._order) ? layout._order : ['inventory','method','contact'];
    const orderKey = order.join(',');
    if (orderKey !== pageOrder) {
      const main = document.querySelector('main');
      for (const id of order) if (['inventory','method','contact'].includes(id)) main.append(find(id));
      pageOrder = orderKey;
    }
    for (const node of nodes) {
      const id = node.dataset.edit, original = originals.get(id), value = layout[id] || {};
      if (node.dataset.kind === 'text') node.textContent = typeof value.text === 'string' ? value.text : original.text;
      if (node.dataset.kind === 'image') {
        if (node.tagName === 'IMG') {
          if (value.src || original.src) node.setAttribute('src', value.src || original.src);
        } else node.style.setProperty('--scene-image', value.src ? 'url(' + JSON.stringify(value.src) + ')' : original.scene);
      }
      for (const property of ['color','background-color','translate','scale','opacity','text-align','object-position','font-weight','filter','padding-block']) node.style.removeProperty(property);
      if (value.color) node.style.color = value.color;
      if (value.background) node.style.backgroundColor = value.background;
      if (value.x || value.y) node.style.translate = (value.x || 0) + 'px ' + (value.y || 0) + 'px';
      if (value.scale) node.style.scale = String(value.scale);
      if (value.opacity != null) node.style.opacity = String(value.opacity);
      if (value.align) node.style.textAlign = value.align;
      if (value.weight) node.style.fontWeight = String(value.weight);
      if (value.spacing && ['inventory','contact'].includes(id)) node.style.paddingBlock = value.spacing + 'px';
      if (id === 'hero') {
        node.style.setProperty('--scene-duration', (value.sceneSeconds || 7) + 's');
        node.style.setProperty('--camera-zoom', String(value.cameraZoom || 1.09));
        window.dispatchEvent(new CustomEvent('autoadrian:timing', {detail:value.sceneSeconds || 7}));
      }
      if (node.dataset.kind === 'image' && (value.brightness || value.saturation != null || value.contrast)) {
        node.style.filter = 'brightness(' + (value.brightness ?? 1) + ') saturate(' + (value.saturation ?? 1) + ') contrast(' + (value.contrast ?? 1) + ')';
      }
      if (node.dataset.kind === 'image' && (value.positionX != null || value.positionY != null)) {
        const position = (value.positionX ?? 50) + '% ' + (value.positionY ?? 50) + '%';
        if (node.tagName === 'IMG') node.style.objectPosition = position;
        else node.style.setProperty('--scene-position', position);
      } else if (node.dataset.kind === 'image' && node.tagName !== 'IMG') node.style.removeProperty('--scene-position');
      if (node.dataset.kind === 'image' && node.tagName !== 'IMG' && value.positionX == null && value.positionY == null) {
        node.style.setProperty('--scene-position', id === 'hero-image-2' ? 'center 62%' : 'center center');
      }
      node.classList.toggle('visual-hidden', value.hidden === true);
      node.classList.remove('visual-motion-none','visual-motion-fade','visual-motion-rise','visual-motion-cinema','visual-wait','visual-in');
      if (motionObserver) motionObserver.unobserve(node);
      if (value.motion && value.motion !== 'default') {
        node.classList.add('visual-motion-' + value.motion);
        if (!editing && value.motion !== 'none') {
          if (motionObserver && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            node.classList.add('visual-wait');
            motionObserver.observe(node);
          } else node.classList.add('visual-in');
        }
      }
    }
  }
  window.addEventListener('autoadrian:settings', event => { if (!editing) apply(event.detail.visual_layout); });
  if (!editing) return;
  document.documentElement.classList.add('visual-editing');
  function select(id, scroll = false) {
    if (selected) find(selected)?.classList.remove('visual-selected');
    selected = id;
    const node = find(id);
    if (!node) return;
    node.classList.add('visual-selected');
    if (id.startsWith('hero-image-')) window.dispatchEvent(new CustomEvent('autoadrian:scene', {detail:Number(id.slice(-1)) - 1}));
    if (scroll) node.scrollIntoView({block:'center',behavior:'smooth'});
    send({type:'selected', id});
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.channel !== 'autoadrian-visual') return;
    if (event.data.type === 'layout') apply(event.data.layout);
    if (event.data.type === 'select') select(event.data.id, true);
    if (event.data.type === 'preview-motion' && selected) {
      const node = find(selected);
      if (!node) return;
      if (selected === 'hero' || selected.startsWith('hero-image-')) {
        const cinema = document.querySelector('.cinema');
        cinema.classList.remove('visual-play');
        void cinema.offsetWidth;
        cinema.classList.add('visual-play');
        clearTimeout(cinema.visualTimer);
        cinema.visualTimer = setTimeout(() => cinema.classList.remove('visual-play'), (layout.hero?.sceneSeconds || 9) * 1000);
        return;
      }
      node.dataset.previewMotion = layout[selected]?.motion || 'cinema';
      node.classList.remove('visual-preview-motion');
      void node.offsetWidth;
      node.classList.add('visual-preview-motion');
      node.addEventListener('animationend', () => node.classList.remove('visual-preview-motion'), {once:true});
    }
  });
  let drag = null;
  document.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); }, true);
  document.addEventListener('pointerdown', event => {
    if (event.target.closest('[contenteditable="true"]')) return;
    const node = event.target.closest('[data-edit]');
    if (!node) return;
    event.preventDefault();
    select(node.dataset.edit);
    if (node.dataset.kind === 'text' && event.button === 0) {
      const value = layout[node.dataset.edit] || {};
      drag = {id:node.dataset.edit, x:event.clientX, y:event.clientY, ox:value.x || 0, oy:value.y || 0, moved:false};
    }
  }, true);
  document.addEventListener('pointermove', event => {
    if (!drag) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    if (!drag.moved) { drag.moved = true; send({type:'drag-start'}); }
    const clamp = n => Math.max(-200, Math.min(200, Math.round(n)));
    const change = {x:clamp(drag.ox + dx), y:clamp(drag.oy + dy)};
    find(drag.id).style.translate = change.x + 'px ' + change.y + 'px';
    send({type:'drag', id:drag.id, change});
  }, true);
  const endDrag = () => { if (drag?.moved) send({type:'drag-end'}); drag = null; };
  document.addEventListener('pointerup', endDrag, true);
  document.addEventListener('pointercancel', endDrag, true);
  document.addEventListener('dblclick', event => {
    const node = event.target.closest('[data-kind="text"]');
    if (!node) return;
    event.preventDefault();
    node.contentEditable = 'true'; node.focus();
    node.addEventListener('blur', () => {
      node.contentEditable = 'false';
      send({type:'text', id:node.dataset.edit, text:node.textContent.slice(0,1000)});
    }, {once:true});
  }, true);
  send({type:'ready', layers:nodes.map(node => ({id:node.dataset.edit, kind:node.dataset.kind, label:node.dataset.label, text:node.dataset.kind === 'text' ? originals.get(node.dataset.edit).text : undefined}))});
})();
