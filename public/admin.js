const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const siteFields = new Set($$('[data-site]').map(field => field.dataset.site));
let cars = [];
let siteData = {};
let filterStatus = 'all';
let editingId = null;
let lastDraft = null;
let editingImages = [];

const euro = value => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Number(value || 0));
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);

async function api(url, options = {}) {
  const response = await fetch(url, { ...options, credentials: 'same-origin', headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } });
  let body = {};
  try { body = await response.json(); } catch { /* use the HTTP status below */ }
  if (!response.ok) throw new Error(body.error || `Operazione non riuscita (${response.status}).`);
  return body;
}
function toast(message) {
  const node = $('#admin-toast'); node.textContent = message; node.classList.add('show');
  setTimeout(() => node.classList.remove('show'), 2800);
}
function openApp() { $('#login-screen').hidden = true; $('#admin-app').hidden = false; loadAll(); }
function go(view) {
  $$('.view').forEach(section => section.classList.toggle('active', section.id === `view-${view}`));
  $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('#crumb-title').textContent = { overview:'Panoramica', inventory:'Annunci auto', site:'Contenuti sito', assistant:'Studio AI' }[view];
  if (view.startsWith('g-')) {
    const name = view.slice(2);
    $('#view-manage').classList.add('active');
    $('#manage-frame').src = `/gestione.html?embed=${Date.now()}#${name}`;
    $('#crumb-title').textContent = { richieste:'Richieste', costi:'Costi e guadagni', seo:'SEO', aspetto:'Aspetto', backup:'Backup' }[name];
  }
  $('#sidebar').classList.remove('open');
  if (view === 'site') renderSitePreview();
  if (view === 'inventory') renderInventory();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
async function loadAll() {
  try {
    [cars, siteData] = await Promise.all([api('/api/cars'), api('/api/settings')]);
    renderAll();
    window.dispatchEvent(new CustomEvent('autoadrian:admin-loaded'));
  } catch (error) { toast(error.message); }
}
function renderAll() { renderInventory(); renderOverview(); fillSiteForm(); updateAiTargets(); }

function renderOverview() {
  const live = cars.filter(car => car.status === 'published');
  const drafts = cars.filter(car => car.status === 'draft');
  $('#stat-live').textContent = live.length;
  $('#stat-drafts').textContent = drafts.length;
  $('#nav-count').textContent = cars.length;
  $('#filter-total').textContent = cars.length;
  $('#recent-cars').innerHTML = cars.length ? cars.slice(0, 5).map(car => `<div class="recent-item"><img src="${escapeHTML(car.image || '')}" alt=""><div><b>${escapeHTML(car.brand)} ${escapeHTML(car.model)}</b><small>${escapeHTML(String(car.year))} · ${euro(car.price)} · ${Number(car.km || 0).toLocaleString('it-IT')} km</small></div><span class="state-pill ${car.status === 'draft' ? 'draft' : ''}">${car.status === 'draft' ? 'BOZZA' : 'IN VETRINA'}</span></div>`).join('') : '<div class="empty-state"><strong>Il tuo inventario è pronto per partire.</strong>Aggiungi la prima auto per mostrarla qui.</div>';
}
function renderInventory() {
  const search = ($('#car-search')?.value || '').trim().toLowerCase();
  let shown = cars.filter(car => (filterStatus === 'all' || car.status === filterStatus) && `${car.brand} ${car.model}`.toLowerCase().includes(search));
  const sort = $('#car-sort')?.value || 'updated';
  if (sort === 'price-asc') shown.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') shown.sort((a, b) => b.price - a.price);
  if (sort === 'year-desc') shown.sort((a, b) => b.year - a.year);
  $('#filter-total').textContent = cars.length;
  $('#inventory-list').innerHTML = shown.length ? shown.map(car => `<article class="vehicle-row"><img src="${escapeHTML(car.image || '')}" alt="${escapeHTML(car.brand + ' ' + car.model)}"><div class="vehicle-main"><b>${escapeHTML(car.brand)} ${escapeHTML(car.model)}</b><small>${escapeHTML(String(car.year))} · ${Number(car.km || 0).toLocaleString('it-IT')} km</small></div><div class="vehicle-cell"><span>${euro(car.price)}</span><small>PREZZO</small></div><div class="vehicle-cell"><span>${escapeHTML(car.category)}</span><small>CATEGORIA</small></div><div class="vehicle-cell"><span class="state-pill ${car.status === 'draft' ? 'draft' : ''}">${car.status === 'draft' ? 'BOZZA' : 'PUBBLICATO'}</span><small>STATO</small></div><div class="vehicle-actions"><button class="icon-action" data-action="edit" data-id="${escapeHTML(car.id)}" aria-label="Modifica ${escapeHTML(car.model)}">✎</button><button class="icon-action" data-action="duplicate" data-id="${escapeHTML(car.id)}" aria-label="Duplica ${escapeHTML(car.model)}">⧉</button><button class="icon-action" data-action="toggle" data-id="${escapeHTML(car.id)}" aria-label="${car.status === 'draft' ? 'Pubblica' : 'Rimetti in bozza'}">${car.status === 'draft' ? '↗' : '◷'}</button><button class="icon-action delete" data-action="delete" data-id="${escapeHTML(car.id)}" aria-label="Elimina ${escapeHTML(car.model)}">×</button></div></article>`).join('') : '<div class="empty-state"><strong>Nessun annuncio in questa vista.</strong>Prova a cambiare filtro o aggiungi un’auto.</div>';
  updateAiTargets();
}

function setForm(car = {}) {
  editingId = car.id || null;
  $('#dialog-title').textContent = editingId ? 'Modifica annuncio' : 'Nuovo annuncio';
  $('#car-id').value = car.id || '';
  for (const key of ['brand', 'model', 'price', 'year', 'km', 'fuel', 'gear', 'category', 'image', 'description', 'status']) {
    const field = $(`#f-${key}`);
    if (field) {
      const value = car[key] ?? ({ status:'draft', gear:'Non specificato', category:'Altro' }[key] || '');
      if (field.tagName === 'SELECT' && value && ![...field.options].some(option => option.value === value)) field.add(new Option(value, value));
      field.value = value;
    }
  }
  $('#f-work').value = car.work_notes || '';
  editingImages = Array.isArray(car.images) ? [...car.images] : (car.image ? [car.image] : []);
  renderPhotoGallery();
  $('#delete-car').classList.toggle('hidden', !editingId);
  $('#car-ai-message').textContent = '';
  $('.car-extra').open = false;
  showImagePreview(car.image || '');
  $('#car-dialog').classList.remove('hidden');
}
function closeCar() { $('#car-dialog').classList.add('hidden'); }
function showImagePreview(url) {
  const image = $('#image-preview-img');
  if (url) { image.src = url; image.hidden = false; image.onerror = () => { image.hidden = true; }; }
  else image.hidden = true;
}
function renderPhotoGallery() {
  $('#photo-gallery').innerHTML = editingImages.map((url, index) => `<div class="photo-thumb"><img src="${escapeHTML(url)}" alt="Foto ${index + 1}" loading="lazy"><span>${index === 0 ? 'COPERTINA' : String(index + 1).padStart(2, '0')}</span><button type="button" data-remove-photo="${index}" aria-label="Rimuovi foto">×</button></div>`).join('');
  showImagePreview(editingImages[0] || '');
}
async function preparePhoto(file) {
  if (file.size <= 1500000) return file;
  if (file.size > 12 * 1024 * 1024) throw new Error('Ogni foto deve essere inferiore a 12 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    let scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Impossibile preparare la foto.');
    for (let attempt = 0; attempt < 8; attempt++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', Math.max(.5, .88 - attempt * .05)));
      if (blob && blob.size <= 1500000) return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', {type:'image/jpeg'});
      scale *= .8;
    }
    throw new Error('Impossibile ridurre la foto a 1,5 MB.');
  } finally { bitmap.close(); }
}
async function uploadPhotos(files) {
  const selected = [...files];
  if (!selected.length) return;
  if (editingImages.length + selected.length > 20) { toast('Puoi inserire al massimo 20 foto per annuncio.'); return; }
  const input = $('#f-images'); input.disabled = true; $('#car-ai-message').textContent = `Caricamento di ${selected.length} foto…`;
  try {
    for (const file of selected) {
      const form = new FormData(); form.append('file', await preparePhoto(file));
      const response = await fetch('/api/media', { method:'POST', credentials:'same-origin', body:form });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Caricamento non riuscito (${response.status}).`);
      editingImages.push(result.url);
    }
    renderPhotoGallery(); $('#car-ai-message').textContent = `${selected.length} foto caricate. Salva l’annuncio per applicarle.`;
  } catch (error) { $('#car-ai-message').textContent = error.message; }
  finally { input.disabled = false; input.value = ''; }
}
function fillSiteForm() {
  $$('[data-site]').forEach(field => { field.value = siteData[field.dataset.site] ?? ''; });
  $('#site-color-text').value = siteData.primary_color || '#c9342e';
  renderSitePreview();
}
function renderSitePreview() {
  const title = [siteData.hero_title, siteData.hero_accent].filter(Boolean).join(' ');
  $('#preview-kicker').textContent = siteData.hero_kicker || '';
  $('#preview-title').textContent = title || 'La tua homepage';
  $('#preview-description').textContent = siteData.hero_description || '';
  $('#preview-swatch').style.background = siteData.primary_color || '#c9342e';
  $('#site-color').value = siteData.primary_color || '#c9342e';
}
function collectSite() {
  const values = {};
  $$('[data-site]').forEach(field => { values[field.dataset.site] = field.value.trim(); });
  values.primary_color = $('#site-color-text').value.trim();
  values.visual_layout = siteData.visual_layout || {};
  return values;
}
async function saveSite() {
  const values = collectSite(); $('#save-state').textContent = 'Salvataggio…';
  try {
    siteData = await api('/api/settings', { method:'PUT', body:JSON.stringify(values) });
    fillSiteForm(); $('#save-state').textContent = 'Salvato · la vetrina è aggiornata'; toast('Contenuti del sito aggiornati');
  } catch (error) { $('#save-state').textContent = 'Salvataggio non riuscito'; toast(error.message); }
}
function updateAiTargets() {
  const select = $('#ai-target');
  if (!select) return;
  const previous = select.value;
  select.innerHTML = cars.map(car => `<option value="${escapeHTML(car.id)}">${escapeHTML(car.brand)} ${escapeHTML(car.model)} · ${car.status === 'draft' ? 'bozza' : 'online'}</option>`).join('');
  if (cars.some(car => car.id === previous)) select.value = previous;
  const hasCars = cars.length > 0;
  select.disabled = !hasCars;
  if (!hasCars) select.innerHTML = '<option value="">Aggiungi prima un annuncio</option>';
}
function csvEscape(value) { const text = String(value ?? ''); return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text; }
function parseCSV(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && text[i + 1] === '\n') i++; row.push(cell); if (row.some(value => value.trim())) rows.push(row); row = []; cell = ''; }
    else cell += char;
  }
  row.push(cell); if (row.some(value => value.trim())) rows.push(row);
  if (rows.length < 2) throw new Error('Il CSV deve contenere intestazioni e almeno una riga.');
  const headers = rows.shift().map(value => value.replace(/^\uFEFF/, '').trim().toLowerCase().replaceAll(' ', '_'));
  return rows.map(values => Object.fromEntries(headers.map((key, index) => [key, values[index]?.trim() || ''])));
}
function numberFromCSV(value) { return Number(String(value || '').replace(/[^\d,.-]/g, '').replaceAll('.', '').replace(',', '.')) || 0; }
async function importCSV(file) {
  const rows = parseCSV(await file.text()); let imported = 0; const errors = [];
  for (const [index, row] of rows.entries()) {
    const car = {
      brand:row.brand || row.marca || '', model:row.model || row.modello || '', price:numberFromCSV(row.price || row.prezzo),
      year:numberFromCSV(row.year || row.anno), km:numberFromCSV(row.km || row.chilometri), fuel:row.fuel || row.alimentazione || 'Non specificato',
      gear:row.gear || row.cambio || 'Non specificato', category:row.category || row.categoria || 'Altro', image:row.image || row.foto || '',
      description:row.description || row.descrizione || '', work_notes:row.work_notes || row.lavori || '', images:row.images ? String(row.images).split('|') : (row.image || row.foto ? [row.image || row.foto] : []), status:'draft'
    };
    try { const saved = await api('/api/cars', { method:'POST', body:JSON.stringify(car) }); cars.unshift(saved); imported++; }
    catch (error) { errors.push(`Riga ${index + 2}: ${error.message}`); }
  }
  renderAll();
  toast(errors.length ? `Importate ${imported} bozze · ${errors.length} righe da correggere` : `Importate ${imported} bozze da rivedere`);
}
function showAiMode() {
  const optimize = $('#ai-mode').value === 'optimize-car';
  $('#ai-target').classList.toggle('hidden', !optimize);
  $('#ai-target-label').classList.toggle('hidden', !optimize);
  if (optimize) $('#ai-prompt').placeholder = 'Es. rendi il testo più chiaro, mantieni i dati tecnici e valorizza i lavori già eseguiti…';
  else $('#ai-prompt').placeholder = 'Scrivi la richiesta e aggiungi i dati reali. L’AI prepara una bozza completa da rivedere.';
}
function presentDraft(draft, mode, targetId = '') {
  lastDraft = { draft, mode, targetId };
  $('#ai-output').textContent = Object.entries(draft).map(([key, value]) => `${key.replaceAll('_', ' ').toUpperCase()}\n${Array.isArray(value) ? value.map(item => `• ${item}`).join('\n') : value}`).join('\n\n');
  $('#ai-result').classList.remove('hidden');
  $('#apply-site-draft').classList.toggle('hidden', !['site', 'seo'].includes(mode));
  $('#apply-car-draft').classList.toggle('hidden', !['car', 'optimize-car'].includes(mode));
}
function applySiteDraft(draft) {
  siteData = { ...siteData, ...Object.fromEntries(Object.entries(draft).filter(([key]) => siteFields.has(key))) };
  fillSiteForm(); go('site'); $('#save-state').textContent = 'Bozza AI: controlla e salva per pubblicare';
  toast('Bozza portata nell’editor. Controllala e salva.');
}

$('#login-form').addEventListener('submit', async event => {
  event.preventDefault(); const button = event.submitter; button.disabled = true; $('#login-message').textContent = 'Accesso in corso…';
  try { await api('/api/session', { method:'POST', body:JSON.stringify({ password:$('#login-password').value }) }); $('#login-password').value = ''; openApp(); }
  catch (error) { $('#login-message').textContent = error.message; }
  finally { button.disabled = false; }
});
(async () => {
  try {
    const session = await api('/api/session');
    if (session.configured && session.authenticated) openApp();
    else $('#login-message').textContent = session.configured ? 'Inserisci la password gestori configurata su Cloudflare.' : 'Configura ADMIN_PASSWORD e ADMIN_SESSION_SECRET nei secrets del Worker.';
  } catch { $('#login-message').textContent = 'Il servizio non è raggiungibile. Controlla il deploy del Worker.'; }
})();
$('#logout').addEventListener('click', async () => { try { await api('/api/session', { method:'DELETE' }); } finally { location.href = '/'; } });
$$('.nav-item').forEach(button => button.addEventListener('click', () => go(button.dataset.view)));
$$('[data-goto]').forEach(button => button.addEventListener('click', () => { go(button.dataset.goto); if (button.dataset.newCar === 'true') setForm(); if (button.dataset.aiMode) { $('#ai-mode').value = button.dataset.aiMode; showAiMode(); } }));
$('#new-car').addEventListener('click', () => setForm()); $('#close-car').addEventListener('click', closeCar); $('#cancel-car').addEventListener('click', closeCar);
$('#car-dialog').addEventListener('click', event => { if (event.target.id === 'car-dialog') closeCar(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeCar(); });

$('#inventory-list').addEventListener('click', async event => {
  const action = event.target.closest('[data-action]'); if (!action) return;
  const car = cars.find(item => item.id === action.dataset.id); if (!car) return;
  if (action.dataset.action === 'edit') { setForm(car); return; }
  if (action.dataset.action === 'duplicate') { setForm({ ...car, id:undefined, status:'draft', model:`${car.model} · copia` }); return; }
  if (action.dataset.action === 'delete') {
    if (!confirm(`Eliminare ${car.brand} ${car.model}?`)) return;
    try { await api(`/api/cars/${encodeURIComponent(car.id)}`, { method:'DELETE' }); cars = cars.filter(item => item.id !== car.id); renderAll(); toast('Annuncio eliminato'); }
    catch (error) { toast(error.message); }
    return;
  }
  if (action.dataset.action === 'toggle') {
    try {
      const updated = await api(`/api/cars/${encodeURIComponent(car.id)}`, { method:'PATCH', body:JSON.stringify({ ...car, status:car.status === 'published' ? 'draft' : 'published' }) });
      cars = cars.map(item => item.id === car.id ? updated : item); renderAll(); toast(updated.status === 'published' ? 'Auto pubblicata' : 'Auto rimessa in bozza');
    } catch (error) { toast(error.message); }
  }
});
$('#car-search').addEventListener('input', renderInventory); $('#car-sort').addEventListener('change', renderInventory);
$$('.status-filter').forEach(button => button.addEventListener('click', () => { filterStatus = button.dataset.status; $$('.status-filter').forEach(item => item.classList.toggle('active', item === button)); renderInventory(); }));

$('#car-form').addEventListener('submit', async event => {
  event.preventDefault(); const button = event.submitter; button.disabled = true;
  const car = { brand:$('#f-brand').value.trim(), model:$('#f-model').value.trim(), price:Number($('#f-price').value), year:Number($('#f-year').value), km:Number($('#f-km').value), fuel:$('#f-fuel').value, gear:$('#f-gear').value, category:$('#f-category').value, image:editingImages[0] || $('#f-image').value.trim(), images:editingImages, description:$('#f-description').value.trim(), work_notes:$('#f-work').value.trim(), status:$('#f-status').value };
  try {
    const saved = editingId ? await api(`/api/cars/${encodeURIComponent(editingId)}`, { method:'PATCH', body:JSON.stringify(car) }) : await api('/api/cars', { method:'POST', body:JSON.stringify(car) });
    cars = editingId ? cars.map(item => item.id === editingId ? saved : item) : [saved, ...cars]; closeCar(); renderAll(); toast(saved.status === 'draft' ? 'Bozza salvata' : 'Annuncio salvato e pubblicato');
  } catch (error) { toast(error.message); }
  finally { button.disabled = false; }
});
$('#delete-car').addEventListener('click', async () => {
  if (!editingId) return; const car = cars.find(item => item.id === editingId);
  if (!confirm(`Eliminare ${car.brand} ${car.model}?`)) return;
  try { await api(`/api/cars/${encodeURIComponent(editingId)}`, { method:'DELETE' }); cars = cars.filter(item => item.id !== editingId); closeCar(); renderAll(); toast('Annuncio eliminato'); }
  catch (error) { toast(error.message); }
});
$('#f-image').addEventListener('change', event => { const url = event.target.value.trim(); if (url && !/^https:\/\//i.test(url)) { toast('La foto collegata deve avere un URL HTTPS.'); return; } editingImages = url ? [url, ...editingImages.filter(item => item !== url)] : editingImages.filter(item => item.startsWith('/media/')); renderPhotoGallery(); });
$('#f-images').addEventListener('change', event => uploadPhotos(event.target.files));
$('#photo-gallery').addEventListener('click', event => { const button = event.target.closest('[data-remove-photo]'); if (!button) return; editingImages.splice(Number(button.dataset.removePhoto), 1); $('#f-image').value = editingImages[0]?.startsWith('https://') ? editingImages[0] : ''; renderPhotoGallery(); });
$('#car-ai-button').addEventListener('click', async event => {
  for (const key of ['brand','model','price','year','km','fuel']) {
    const field = $(`#f-${key}`);
    if (!field.reportValidity()) return;
  }
  if ($('#f-description').value.trim() && !confirm('Sostituire la descrizione attuale con una nuova?')) return;
  const car = Object.fromEntries(['brand','model','price','year','km','fuel','gear','category'].map(key => [key, $(`#f-${key}`).value]));
  car.work_notes = $('#f-work').value.trim();
  const button = event.currentTarget; button.disabled = true; $('#car-ai-message').textContent = 'Preparazione della descrizione…';
  try {
    const draft = await api('/api/assist', { method:'POST', body:JSON.stringify({ mode:'car-copy', car }) });
    $('#f-description').value = draft.description;
    $('#car-ai-message').textContent = 'Descrizione pronta. Puoi modificarla prima di salvare.';
  } catch (error) { $('#car-ai-message').textContent = error.message; }
  finally { button.disabled = false; }
});

$$('[data-site]').forEach(field => field.addEventListener('input', () => { siteData[field.dataset.site] = field.value; renderSitePreview(); $('#save-state').textContent = 'Modifiche non salvate'; }));
$('#site-color').addEventListener('input', event => { $('#site-color-text').value = event.target.value; siteData.primary_color = event.target.value; renderSitePreview(); $('#save-state').textContent = 'Modifiche non salvate'; });
$('#site-color-text').addEventListener('input', event => { if (/^#[0-9a-f]{6}$/i.test(event.target.value)) { $('#site-color').value = event.target.value; siteData.primary_color = event.target.value; renderSitePreview(); $('#save-state').textContent = 'Modifiche non salvate'; } });
$('#save-site-top').addEventListener('click', saveSite); $('#save-site-bottom').addEventListener('click', saveSite);

$('#ai-mode').addEventListener('change', showAiMode);
$('#ask-ai').addEventListener('click', async event => {
  const button = event.currentTarget, mode = $('#ai-mode').value, prompt = $('#ai-prompt').value.trim();
  const payload = { mode, description:prompt };
  let targetId = '';
  if (mode === 'site' || mode === 'seo') payload.current = siteData;
  if (mode === 'optimize-car') {
    targetId = $('#ai-target').value;
    payload.car = cars.find(car => car.id === targetId);
    if (!payload.car) { toast('Scegli un annuncio da ottimizzare.'); return; }
  }
  button.disabled = true; button.textContent = 'Sto preparando…';
  try { const draft = await api('/api/assist', { method:'POST', body:JSON.stringify(payload) }); presentDraft(draft, mode, targetId); }
  catch (error) { toast(error.message); }
  finally { button.disabled = false; button.innerHTML = 'Prepara una bozza <span>↗</span>'; }
});
$$('[data-prompt]').forEach(button => button.addEventListener('click', () => {
  $('#ai-prompt').value = button.dataset.prompt; $('#ai-prompt').focus();
  $('#ai-mode').value = button.dataset.prompt.toLowerCase().includes('auto') ? 'car' : 'site'; showAiMode();
}));
$('#apply-site-draft').addEventListener('click', () => { if (lastDraft && ['site','seo'].includes(lastDraft.mode)) applySiteDraft(lastDraft.draft); });
$('#apply-car-draft').addEventListener('click', () => {
  if (!lastDraft || !['car','optimize-car'].includes(lastDraft.mode)) return;
  const prior = lastDraft.mode === 'optimize-car' ? cars.find(car => car.id === lastDraft.targetId) : null;
  setForm({ ...prior, ...lastDraft.draft, id:prior?.id, status:prior?.status || 'draft' });
  $('#car-ai-message').textContent = 'Bozza AI trasferita. Completa i dati e controlla i lavori prima di salvare.';
  go('inventory');
});
$('#new-ai').addEventListener('click', () => { $('#ai-prompt').value = ''; $('#ai-result').classList.add('hidden'); });
$('#copy-ai').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#ai-output').textContent); toast('Bozza copiata'); } catch { toast('Copia non disponibile in questo browser'); } });
$('#menu-toggle').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
$('#export-cars').addEventListener('click', () => {
  const columns = ['brand','model','price','year','km','fuel','gear','category','image','images','description','work_notes','status'];
  const csv = [columns.join(','), ...cars.map(car => columns.map(key => csvEscape(key === 'images' ? (car.images || []).join('|') : car[key])).join(','))].join('\r\n');
  const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type:'text/csv;charset=utf-8' })); link.download = 'autoadrianmotors-annunci.csv'; link.click(); URL.revokeObjectURL(link.href);
});
$('#import-cars').addEventListener('click', () => $('#csv-file').click());
$('#csv-file').addEventListener('change', async event => {
  const file = event.target.files?.[0]; if (!file) return;
  try { await importCSV(file); } catch (error) { toast(error.message); }
  finally { event.target.value = ''; }
});
showAiMode();

// dopo un salvataggio nel riquadro, ricarica i contenuti per non sovrascriverli
addEventListener('message', e => { if (e.origin === location.origin && e.data === 'settings-saved') loadAll(); });

// numero di richieste nuove accanto alla voce del menu
async function leadBadge() {
  if (document.hidden || $('#admin-app').hidden) return;
  const r = await fetch('/api/lead', { cache: 'no-store' }).catch(() => null);
  if (!r?.ok) return;
  const n = (await r.json()).filter(l => (l.status || 'nuova') === 'nuova').length;
  const item = $('[data-view="g-richieste"]');
  let badge = item.querySelector('.nav-count');
  if (!badge) { badge = document.createElement('span'); badge.className = 'nav-count'; item.append(badge); }
  badge.textContent = n;
}
setInterval(leadBadge, 8000);
setTimeout(leadBadge, 1500);
