(() => {
  const view = document.querySelector('#view-site');
  const intro = view.querySelector('.page-intro');
  intro.querySelector('p').textContent = 'Seleziona e modifica direttamente gli elementi della vetrina. Anteprima, movimento e pubblicazione sono collegati.';
  const panel = document.createElement('div');
  panel.className = 'visual-workspace';
  panel.innerHTML = `
    <div class="visual-toolbar">
      <div><strong>Editor visuale</strong><small id="visual-state">Caricamento della vetrina…</small></div>
      <div class="visual-tools">
        <button type="button" id="visual-undo" title="Annulla">↶</button>
        <button type="button" id="visual-redo" title="Ripristina">↷</button>
        <select id="visual-device" aria-label="Dimensione anteprima"><option value="desktop">Desktop</option><option value="mobile">Mobile</option></select>
        <button type="button" id="visual-fullscreen">⛶ Espandi</button>
        <button type="button" class="visual-publish" id="visual-publish">Pubblica sulla vetrina ↗</button>
      </div>
    </div>
    <div class="visual-body">
      <div class="visual-stage"><div class="visual-frame-wrap"><iframe id="visual-frame" title="Vetrina AutoAdrianMotors modificabile"></iframe></div><div class="visual-load-error" hidden><p>Impossibile caricare l’anteprima. Riprova o verifica che l’ultima versione sia stata pubblicata.</p><button type="button" id="visual-retry">Ricarica anteprima</button></div></div>
      <aside class="visual-inspector">
        <div class="visual-inspector-head"><span>PROPRIETÀ</span><strong id="visual-selection">Seleziona un elemento</strong></div>
        <label>Livello<select id="visual-layers"><option value="">Caricamento…</option></select></label>
        <p class="visual-help">Clicca sulla pagina o scegli un livello. Trascina i testi per spostarli. Un doppio clic permette di scrivere sulla pagina.</p>
        <div id="visual-fields"></div>
        <button type="button" id="visual-preview-motion">▷ Anteprima movimento</button>
        <button type="button" id="visual-reset">Ripristina elemento</button>
      </aside>
    </div>`;
  intro.after(panel);
  const legacy = document.createElement('button');
  legacy.type = 'button'; legacy.className = 'visual-legacy-toggle'; legacy.textContent = 'Recapiti e SEO';
  panel.after(legacy);
  legacy.addEventListener('click', () => {
    const open = view.classList.toggle('show-legacy');
    legacy.textContent = open ? 'Chiudi recapiti e SEO' : 'Recapiti e SEO';
  });
  const frame = panel.querySelector('#visual-frame');
  const frameWrap = panel.querySelector('.visual-frame-wrap');
  const stage = panel.querySelector('.visual-stage');
  const loadError = panel.querySelector('.visual-load-error');
  let loadTimer;
  function loadPreview() {
    ready = false;
    loadError.hidden = true;
    frameWrap.hidden = false;
    layersSelect.replaceChildren(new Option('Caricamento…',''));
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => {
      if (ready) return;
      frameWrap.hidden = true;
      loadError.hidden = false;
      status('Anteprima non disponibile');
    }, 15000);
    frame.src = '/?editor=1&preview=' + Date.now();
    status('Caricamento anteprima…');
  }
  panel.querySelector('#visual-retry').addEventListener('click', loadPreview);
  let device = 'desktop';
  function fitFrame() {
    const width = device === 'mobile' ? 390 : 1280;
    const available = frameWrap.clientWidth;
    if (!available) return;
    const scale = Math.min(1, available / width);
    frame.style.width = width + 'px';
    frame.style.height = (frameWrap.clientHeight / scale) + 'px';
    frame.style.transform = 'scale(' + scale + ')';
  }
  if ('ResizeObserver' in window) new ResizeObserver(fitFrame).observe(frameWrap);
  else window.addEventListener('resize', fitFrame);
  const fields = panel.querySelector('#visual-fields');
  const layersSelect = panel.querySelector('#visual-layers');
  const state = panel.querySelector('#visual-state');
  const publish = panel.querySelector('#visual-publish');
  const undo = panel.querySelector('#visual-undo');
  const redo = panel.querySelector('#visual-redo');
  const copy = value => JSON.parse(JSON.stringify(value || {}));
  let draft = {}, saved = {}, history = [{}], cursor = 0, selected = '', layers = [], ready = false, focusSnapshot = null;
  const post = message => frame.contentWindow?.postMessage({channel:'autoadrian-visual', ...message}, location.origin);
  const dirty = () => JSON.stringify(draft) !== JSON.stringify(saved);
  function status(message) {
    state.textContent = message || (!ready ? 'Caricamento anteprima…' : dirty() ? 'Modifiche da pubblicare' : 'Vetrina sincronizzata');
    undo.disabled = cursor === 0;
    redo.disabled = cursor >= history.length - 1;
    publish.disabled = !ready || !dirty();
  }
  function render(send = true) {
    if (ready && send) post({type:'layout', layout:draft});
    status();
  }
  function commit() {
    if (JSON.stringify(history[cursor]) === JSON.stringify(draft)) { status(); return; }
    history = history.slice(0, cursor + 1);
    history.push(copy(draft));
    if (history.length > 80) history.shift();
    cursor = history.length - 1;
    status();
  }
  function loadSaved() {
    saved = copy(siteData.visual_layout);
    draft = copy(saved); history = [copy(draft)]; cursor = 0;
    render(); if (selected) renderFields();
  }
  function setValue(key, value) {
    if (!selected) return;
    draft[selected] = {...(draft[selected] || {}), [key]:value};
    render();
  }
  function addField(label, control) {
    const wrapper = document.createElement('label');
    wrapper.textContent = label;
    wrapper.append(control); fields.append(wrapper);
  }
  function bindControl(control, key, read = node => node.value) {
    control.addEventListener('input', () => setValue(key, read(control)));
    control.addEventListener('change', () => { commit(); });
  }
  function input(label, key, type, value, options = {}) {
    const node = document.createElement('input'); node.type = type; node.value = value;
    for (const [name, val] of Object.entries(options)) node.setAttribute(name, val);
    bindControl(node, key, type === 'range' ? item => Number(item.value) : item => item.value);
    addField(label, node);
  }
  function renderFields() {
    fields.replaceChildren();
    const layer = layers.find(item => item.id === selected);
    panel.querySelector('#visual-selection').textContent = layer?.label || 'Seleziona un elemento';
    layersSelect.value = selected;
    if (!layer) return;
    const value = draft[selected] || {};
    if (layer.kind === 'text') {
      const text = document.createElement('textarea'); text.rows = 4; text.maxLength = 1000;
      text.value = value.text ?? layer.text ?? '';
      bindControl(text, 'text'); addField('Testo', text);
      input('Colore testo', 'color', 'color', value.color || '#f4f1eb');
      input('Dimensione', 'scale', 'range', value.scale ?? 1, {min:.6,max:2,step:.05});
      const weight = document.createElement('select');
      for (const number of [400,500,600,700,800]) weight.add(new Option(String(number), String(number)));
      weight.value = String(value.weight || 600);
      bindControl(weight, 'weight', node => Number(node.value)); addField('Peso carattere', weight);
      input('Posizione orizzontale', 'x', 'range', value.x ?? 0, {min:-200,max:200,step:1});
      input('Posizione verticale', 'y', 'range', value.y ?? 0, {min:-200,max:200,step:1});
    }
    if (layer.kind === 'image') {
      const url = document.createElement('input'); url.type = 'url'; url.placeholder = 'https://…'; url.value = value.src || '';
      url.addEventListener('change', () => {
        if (url.value && !/^https:\/\//i.test(url.value)) { url.setCustomValidity('Usa un URL HTTPS.'); url.reportValidity(); return; }
        url.setCustomValidity(''); setValue('src', url.value || undefined); commit();
      });
      addField('URL immagine', url);
      const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp,image/avif';
      file.addEventListener('change', async () => {
        const selectedFile = file.files?.[0]; if (!selectedFile) return;
        const id = selected; file.disabled = true; status('Caricamento immagine…');
        try {
          const form = new FormData(); form.append('file', await preparePhoto(selectedFile));
          const response = await fetch('/api/media', {method:'POST', credentials:'same-origin', body:form});
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || 'Caricamento non riuscito.');
          draft[id] = {...(draft[id] || {}), src:result.url}; commit(); render();
          if (selected === id) renderFields();
        } catch (error) { status(error.message); }
        finally { file.disabled = false; file.value = ''; }
      });
      addField('Carica dal computer', file);
      input('Inquadratura orizzontale', 'positionX', 'range', value.positionX ?? 50, {min:0,max:100,step:1});
      input('Inquadratura verticale', 'positionY', 'range', value.positionY ?? 55, {min:0,max:100,step:1});
      input('Luminosità', 'brightness', 'range', value.brightness ?? 1, {min:.5,max:1.5,step:.05});
      input('Saturazione', 'saturation', 'range', value.saturation ?? 1, {min:0,max:2,step:.05});
      input('Contrasto', 'contrast', 'range', value.contrast ?? 1, {min:.6,max:1.6,step:.05});
    }
    if (layer.kind === 'section') {
      input('Colore sfondo', 'background', 'color', value.background || '#141415');
      if (selected === 'hero') {
        input('Durata scena in secondi', 'sceneSeconds', 'range', value.sceneSeconds ?? 9, {min:4,max:20,step:1});
        input('Avvicinamento camera', 'cameraZoom', 'range', value.cameraZoom ?? 1.09, {min:1.02,max:1.2,step:.01});
      }
      if (['inventory','contact'].includes(selected)) input('Spazio verticale', 'spacing', 'range', value.spacing ?? 120, {min:20,max:200,step:5});
      if (['inventory','method','contact'].includes(selected)) {
        const row = document.createElement('div'); row.className = 'visual-tools';
        const order = draft._order || ['inventory','method','contact'];
        for (const [direction, label] of [[-1,'↑ Sezione'],[1,'↓ Sezione']]) {
          const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
          const index = order.indexOf(selected);
          button.disabled = index + direction < 0 || index + direction >= order.length;
          button.addEventListener('click', () => {
            const next = [...order]; [next[index],next[index+direction]] = [next[index+direction],next[index]];
            draft._order = next; commit(); render(); renderFields();
          });
          row.append(button);
        }
        fields.append(row);
      }
    }
    input('Opacità', 'opacity', 'range', value.opacity ?? 1, {min:.1,max:1,step:.05});
    const align = document.createElement('select');
    for (const [key,label] of [['','Predefinito'],['left','Sinistra'],['center','Centro'],['right','Destra']]) align.add(new Option(label,key));
    align.value = value.align || '';
    bindControl(align, 'align'); addField('Allineamento testo', align);
    const motion = document.createElement('select');
    for (const [key,label] of [['default','Predefinito'],['none','Nessuno'],['fade','Dissolvenza'],['rise','Salita'],['cinema','Ingresso cinematografico']]) motion.add(new Option(label,key));
    motion.value = value.motion || 'default';
    bindControl(motion, 'motion'); addField('Movimento allo scorrimento', motion);
    const hidden = document.createElement('input'); hidden.type = 'checkbox'; hidden.checked = value.hidden === true;
    bindControl(hidden, 'hidden', node => node.checked); addField('Nascondi elemento', hidden);
    const ai = document.createElement('div'); ai.className = 'visual-ai';
    const prompt = document.createElement('textarea'); prompt.rows = 2;
    prompt.placeholder = 'Indicazione creativa facoltativa';
    ai.append(prompt);
    const result = document.createElement('div'); result.className = 'visual-ai-result';
    async function suggest(mode) {
      const id = selected;
      const current = draft[id] || {};
      result.textContent = 'Preparazione del suggerimento…';
      try {
        const description = mode === 'visual-text'
          ? 'Riscrivi questo testo: ' + (current.text ?? layer.text ?? '') + '. Indicazione: ' + (prompt.value || 'Rendilo chiaro e incisivo per AutoAdrianMotors.')
          : 'Livello: ' + layer.label + ' (' + layer.kind + '). Testo: ' + (current.text ?? layer.text ?? '') +
            '. Stile attuale: ' + JSON.stringify(current) + '. Richiesta: ' + (prompt.value || 'Proponi uno stile cinematografico coerente con AutoAdrianMotors.');
        const suggestion = await api('/api/assist', {method:'POST',body:JSON.stringify({mode,description})});
        if (selected !== id) return;
        result.replaceChildren();
        const preview = document.createElement('pre');
        preview.textContent = mode === 'visual-text' ? suggestion.text : JSON.stringify(suggestion,null,2);
        const apply = document.createElement('button'); apply.type = 'button'; apply.textContent = 'Applica al livello';
        apply.addEventListener('click', () => {
          const next = {...(draft[id] || {})};
          if (mode === 'visual-text' && typeof suggestion.text === 'string') next.text = suggestion.text.slice(0,1000);
          if (mode === 'visual-style') {
            for (const key of ['color','background']) if (/^#[0-9a-f]{6}$/i.test(suggestion[key] || '')) next[key] = suggestion[key];
            const ranges = {scale:[.6,2],opacity:[.1,1],brightness:[.5,1.5],saturation:[0,2],contrast:[.6,1.6],sceneSeconds:[4,20],cameraZoom:[1.02,1.2]};
            for (const [key,[min,max]] of Object.entries(ranges)) {
              if (Number.isFinite(suggestion[key])) next[key] = Math.max(min, Math.min(max, suggestion[key]));
            }
            if (['default','none','fade','rise','cinema'].includes(suggestion.motion)) next.motion = suggestion.motion;
          }
          draft[id] = next; commit(); render(); renderFields();
        });
        result.append(preview, apply);
      } catch (error) { result.textContent = error.message; }
    }
    for (const [mode,label] of [['visual-style','✦ Suggerisci stile AI'], ...(layer.kind === 'text' ? [['visual-text','✦ Migliora testo con AI']] : [])]) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
      button.addEventListener('click', () => suggest(mode)); ai.append(button);
    }
    ai.append(result); fields.append(ai);
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.channel !== 'autoadrian-visual') return;
    const message = event.data;
    if (message.type === 'ready') {
      clearTimeout(loadTimer);
      loadError.hidden = true;
      frameWrap.hidden = false;
      layers = message.layers; ready = true;
      layersSelect.replaceChildren(new Option('Seleziona un livello',''));
      for (const layer of layers) layersSelect.add(new Option(layer.label, layer.id));
      render();
    }
    if (message.type === 'selected') { selected = message.id; renderFields(); }
    if (message.type === 'drag') { draft[message.id] = {...(draft[message.id] || {}), ...message.change}; status(); }
    if (message.type === 'drag-end') { commit(); renderFields(); }
    if (message.type === 'text') { draft[message.id] = {...(draft[message.id] || {}), text:message.text}; commit(); render(); renderFields(); }
  });
  layersSelect.addEventListener('change', () => { if (layersSelect.value) post({type:'select',id:layersSelect.value}); });
  undo.addEventListener('click', () => { if (cursor > 0) { draft = copy(history[--cursor]); render(); renderFields(); } });
  redo.addEventListener('click', () => { if (cursor < history.length - 1) { draft = copy(history[++cursor]); render(); renderFields(); } });
  panel.querySelector('#visual-reset').addEventListener('click', () => {
    if (!selected) return;
    delete draft[selected]; commit(); render(); renderFields();
  });
  panel.querySelector('#visual-preview-motion').addEventListener('click', () => post({type:'preview-motion'}));
  panel.querySelector('#visual-device').addEventListener('change', event => {
    device = event.target.value;
    panel.classList.toggle('visual-mobile', device === 'mobile');
    fitFrame();
  });
  panel.querySelector('#visual-fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (panel.requestFullscreen) await panel.requestFullscreen();
    } catch { status('Schermo intero non disponibile in questo browser.'); }
  });
  document.addEventListener('fullscreenchange', fitFrame);
  publish.addEventListener('click', async () => {
    publish.disabled = true; status('Pubblicazione in corso…');
    try {
      siteData = await api('/api/settings', {method:'PUT',body:JSON.stringify({...siteData, visual_layout:draft})});
      saved = copy(siteData.visual_layout); draft = copy(saved); commit(); render(); fillSiteForm();
      status('Pubblicato sulla vetrina'); toast('Vetrina aggiornata');
    } catch (error) { status(error.message); }
  });
  window.addEventListener('autoadrian:admin-loaded', loadSaved);
  loadPreview();
})();
