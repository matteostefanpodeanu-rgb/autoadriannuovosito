const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const euro = value => new Intl.NumberFormat('it-IT', {style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number(value || 0));
let cars = [];
let currentFilter = 'Tutte';
let siteSettings = {};
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

async function getJSON(url) {
  const response = await fetch(url, {credentials:'same-origin',cache:'no-store'});
  if (!response.ok) throw new Error('Dati non disponibili');
  return response.json();
}

function photosFor(car) {
  return Array.isArray(car.images) && car.images.length ? car.images : [car.image].filter(Boolean);
}

function renderCars() {
  const sort = $('#sort').value;
  const shown = cars.filter(car => currentFilter === 'Tutte' || car.category === currentFilter);
  if (sort === 'price-asc') shown.sort((a,b) => a.price-b.price);
  if (sort === 'price-desc') shown.sort((a,b) => b.price-a.price);
  if (sort === 'year-desc') shown.sort((a,b) => b.year-a.year);
  $('#all-count').textContent = String(cars.length).padStart(2,'0');
  $('#car-grid').innerHTML = shown.length ? shown.map(car => {
    const photos = photosFor(car);
    const image = photos.length ? '<img src="' + safe(photos[0]) + '" alt="' + safe(car.brand + ' ' + car.model) + '" loading="lazy">' : '';
    const dots = photos.length > 1 ? '<div class="car-gallery-nav">' + photos.slice(0,8).map((_,i) => '<button class="' + (i === 0 ? 'active' : '') + '" data-photo-index="' + i + '" aria-label="Foto ' + (i+1) + '"></button>').join('') + '</div>' : '';
    return '<article class="car-card" data-id="' + safe(car.id) + '"><div class="car-photo' + (photos.length ? '' : ' photo-unavailable') + '">' + image +
      dots +
      '<button class="card-arrow" data-details aria-label="Apri scheda ' + safe(car.brand + ' ' + car.model) + '">↗</button></div>' +
      '<div class="car-info"><div class="car-brand">' + safe(car.brand.toUpperCase()) + ' · ' + safe(car.category || 'Usato') + '</div><h3 class="car-title">' + safe(car.model) +
      '</h3><div class="car-meta"><span>' + safe(car.year) + '</span><span>' + Number(car.km).toLocaleString('it-IT') +
      ' km</span><span>' + safe(car.fuel) + '</span></div><div class="car-price-row"><div class="car-price">' + euro(car.price) +
      '</div></div><button class="details-link" data-details>Esplora la scheda <span>↗</span></button></div></article>';
  }).join('') : '<div class="empty">Nessuna auto disponibile per questa selezione. Torna a trovarci presto.</div>';
  $('.inventory-foot').hidden = currentFilter === 'Tutte';
  if ('IntersectionObserver' in window && !reduceMotion.matches && new URLSearchParams(location.search).get('editor') !== '1') {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('card-wait');
      entry.target.classList.add('card-in');
      observer.unobserve(entry.target);
    }), {threshold:.12});
    $$('.car-card').forEach((card, index) => {
      card.style.setProperty('--card-delay', Math.min(index % 3, 2) * 90 + 'ms');
      card.classList.add('card-wait');
      observer.observe(card);
    });
  }
}

document.addEventListener('error', event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  const photo = image.closest('.car-photo');
  if (photo) photo.classList.add('photo-unavailable');
  if (image.classList.contains('dialog-photo')) { image.hidden = true; const empty = $('.detail-gallery-empty'); if (empty) empty.hidden = false; }
}, true);
document.addEventListener('load', event => {
  const image = event.target;
  if (image instanceof HTMLImageElement) image.closest('.car-photo')?.classList.remove('photo-unavailable');
}, true);

let detailPhotos = [], detailIndex = 0;
function selectDetailPhoto(index) {
  if (!detailPhotos.length) return;
  detailIndex = (index + detailPhotos.length) % detailPhotos.length;
  const image = $('.dialog-photo');
  image.hidden = false;
  $('.detail-gallery-empty').hidden = true;
  image.src = detailPhotos[detailIndex];
  const count = $('.detail-count');
  if (count) count.textContent = String(detailIndex + 1).padStart(2,'0') + ' / ' + String(detailPhotos.length).padStart(2,'0');
  $$('.detail-thumbs button').forEach((button,i) => { button.classList.toggle('active',i === detailIndex); button.setAttribute('aria-current',String(i === detailIndex)); });
}
function showDetails(car) {
  detailPhotos = photosFor(car); detailIndex = 0;
  const dialog = $('#car-dialog');
  const gallery = detailPhotos.length
    ? '<img class="dialog-photo" src="' + safe(detailPhotos[0]) + '" alt="' + safe(car.brand + ' ' + car.model) + '"><div class="detail-gallery-empty" hidden>Foto non disponibile</div>'
    : '<div class="detail-gallery-empty">Foto non disponibile</div>';
  const controls = detailPhotos.length > 1 ? '<div class="detail-gallery-controls"><button data-detail-prev aria-label="Foto precedente">←</button><span class="detail-count">01 / ' + String(detailPhotos.length).padStart(2,'0') + '</span><button data-detail-next aria-label="Foto successiva">→</button></div>' +
    '<div class="detail-thumbs">' + detailPhotos.map((url,i) => '<button class="' + (i === 0 ? 'active' : '') + '" data-detail-photo="' + i + '" aria-label="Foto ' + (i+1) + '"><img src="' + safe(url) + '" alt="" loading="lazy"></button>').join('') + '</div>' : '';
  $('#dialog-content').innerHTML = '<div class="dialog-top">AUTOADRIANMOTORS / SCHEDA AUTO</div><div class="dialog-layout"><div class="detail-gallery">' + gallery + controls + '</div>' +
    '<div class="dialog-body"><div class="car-brand">' + safe(car.brand) + '</div><h2>' + safe(car.model) + '</h2><div class="car-meta detail-specs"><span>' + safe(car.year) + '</span><span>' + Number(car.km).toLocaleString('it-IT') +
    ' km</span><span>' + safe(car.fuel) + '</span>' + (car.gear && car.gear !== 'Non specificato' ? '<span>' + safe(car.gear) + '</span>' : '') + '</div><div class="car-price">' +
    euro(car.price) + '</div><p>' + safe(car.description || '') + '</p><button class="primary-action" data-select-car>Chiedi informazioni <span>↗</span></button></div></div>';
  dialog.dataset.car = car.id;
  dialog.showModal();
  dialog.scrollTop = 0;
}

function applySettings(data) {
  siteSettings = data;
  window.dispatchEvent(new CustomEvent('autoadrian:settings', {detail:data}));
  if (data.seo_title) document.title = data.seo_title;
  if (data.seo_description) $('[data-meta-description]').content = data.seo_description;
  if (data.og_title) $('meta[property="og:title"]').content = data.og_title;
  if (data.og_description) $('meta[property="og:description"]').content = data.og_description;
  if (data.og_image) $('[data-og-image]').content = data.og_image;
  $$('[data-setting]').forEach(node => { if (data[node.dataset.setting] != null) node.textContent = data[node.dataset.setting]; });
  const phone = $('[data-contact-phone]');
  phone.hidden = !data.phone;
  if (data.phone) phone.href = 'tel:' + data.phone.replace(/[^+\d]/g,'');
  const email = $('[data-contact-email]');
  email.hidden = !data.email;
  if (data.email) email.href = 'mailto:' + data.email;
  const instagram = $('[data-contact-instagram]');
  instagram.hidden = !data.instagram;
  if (data.instagram && /^https:\/\//i.test(data.instagram)) { instagram.href = data.instagram; instagram.target = '_blank'; instagram.rel = 'noreferrer'; }
  $('[data-contact-address]').hidden = !data.address;
  $('[data-contact-hours]').hidden = !data.opening_hours;
  $('.contact-location').hidden = !data.address && !data.opening_hours;
  const ready = Boolean(whatsappPhone());
  $('#contact-send').hidden = !ready;
  $('#whatsapp-status').textContent = ready ? 'Si apre WhatsApp con il messaggio pronto. Puoi controllarlo prima di inviarlo.' : 'Il contatto WhatsApp sarà disponibile quando il numero aziendale sarà configurato.';
}

function whatsappPhone() {
  const raw = String(siteSettings.phone || '').trim();
  if (!raw.startsWith('+') && !raw.startsWith('00')) return '';
  let digits = raw.replace(/\D/g,'');
  if (digits.startsWith('00')) digits = digits.slice(2);
  return digits.length >= 8 ? digits : '';
}

function fillContactCars() {
  $('#contact-car').innerHTML = '<option value="">Sto ancora cercando</option>' + cars.map(car =>
    '<option value="' + safe(car.id) + '">' + safe(car.brand + ' ' + car.model) + '</option>').join('');
}

$('#filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  currentFilter = button.dataset.filter;
  $$('.filter').forEach(item => item.classList.toggle('active', item === button));
  renderCars();
});
$('#sort').addEventListener('change', renderCars);
$('#show-all').addEventListener('click', () => {
  currentFilter = 'Tutte';
  $$('.filter').forEach(item => item.classList.toggle('active', item.dataset.filter === 'Tutte'));
  $('#sort').value = 'featured';
  renderCars();
  $('#car-grid').scrollIntoView({behavior:reduceMotion.matches ? 'auto' : 'smooth',block:'start'});
});
$('#car-grid').addEventListener('click', event => {
  const card = event.target.closest('.car-card');
  if (!card) return;
  const car = cars.find(item => item.id === card.dataset.id);
  if (!car) return;
  const dot = event.target.closest('[data-photo-index]');
  if (dot) {
    card.querySelector('img').src = photosFor(car)[Number(dot.dataset.photoIndex)];
    [...card.querySelectorAll('[data-photo-index]')].forEach(item => item.classList.toggle('active', item === dot));
  } else if (event.target.closest('[data-details]')) showDetails(car);
});
$('.dialog-close').addEventListener('click', () => $('#car-dialog').close());
$('#car-dialog').addEventListener('click', event => {
  if (event.target === $('#car-dialog')) $('#car-dialog').close();
  if (event.target.closest('[data-detail-prev]')) selectDetailPhoto(detailIndex - 1);
  if (event.target.closest('[data-detail-next]')) selectDetailPhoto(detailIndex + 1);
  const thumb = event.target.closest('[data-detail-photo]');
  if (thumb) selectDetailPhoto(Number(thumb.dataset.detailPhoto));
  if (event.target.closest('[data-select-car]')) {
    $('#contact-car').value = $('#car-dialog').dataset.car;
    $('#car-dialog').close();
    location.hash = 'contatti';
  }
});
$('#car-dialog').addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); selectDetailPhoto(detailIndex - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); selectDetailPhoto(detailIndex + 1); }
});
$('#contact-form').addEventListener('submit', event => {
  event.preventDefault();
  const phone = whatsappPhone();
  if (!phone) return;
  const name = $('#contact-name').value.trim();
  const car = cars.find(item => item.id === $('#contact-car').value);
  const question = $('#contact-message').value.trim();
  const lines = ['Ciao AutoAdrianMotors!'];
  if (name) lines.push('Mi chiamo ' + name + '.');
  if (car) lines.push('Vorrei informazioni per ' + car.brand + ' ' + car.model + ' (' + car.year + ').');
  lines.push(question || 'Vorrei ricevere maggiori informazioni.');
  window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\n\n')), '_blank', 'noopener,noreferrer');
});

const cinema = $('.cinema');
const frames = $$('.cinema-frame');
const sceneButtons = $$('[data-go-scene]');
const sceneNames = ['LUCE ROSSA','LUCE AMBRA','LUCE VIOLA'];
let scene = 0;
let paused = reduceMotion.matches || new URLSearchParams(location.search).get('editor') === '1';
window.autoMotionPaused = () => paused;
let timer;
let sceneSeconds = 9;
function selectScene(index) {
  scene = (index + frames.length) % frames.length;
  frames.forEach((frame,i) => frame.classList.toggle('active', i === scene));
  sceneButtons.forEach((button,i) => {
    button.classList.toggle('active', i === scene);
    if (i === scene) button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  });
  $('.scene-index').textContent = String(scene + 1).padStart(2,'0');
  $('#scene-name').textContent = sceneNames[scene];
}
function scheduleScenes() {
  clearInterval(timer);
  // The cinematic backdrop now follows the page scroll.
}
function updatePause() {
  cinema.classList.toggle('paused', paused);
  document.documentElement.classList.toggle('motion-paused', paused);
  const button = $('.pause-scene');
  button.textContent = paused ? '▶' : 'Ⅱ';
  button.setAttribute('aria-label', paused ? 'Riprendi le animazioni' : 'Metti in pausa le animazioni');
  scheduleScenes();
}
window.addEventListener('autoadrian:scene', event => selectScene(event.detail));
window.addEventListener('autoadrian:timing', event => { sceneSeconds = event.detail; scheduleScenes(); });
sceneButtons.forEach(button => button.addEventListener('click', () => {
  selectScene(Number(button.dataset.goScene));
  scheduleScenes();
}));
$('.pause-scene').addEventListener('click', () => { paused = !paused; updatePause(); });
document.addEventListener('visibilitychange', scheduleScenes);
reduceMotion.addEventListener('change', () => { paused = reduceMotion.matches; updatePause(); });
updatePause();

const menu = $('.menu-toggle');
menu.addEventListener('click', () => {
  const open = $('.main-nav').classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
});
$('.main-nav').addEventListener('click', event => {
  if (event.target.closest('a')) { $('.main-nav').classList.remove('open'); menu.setAttribute('aria-expanded','false'); }
});
const progress = document.createElement('div');
progress.className = 'scroll-progress';
progress.setAttribute('aria-hidden','true');
document.body.append(progress);
let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
    if (!reduceMotion.matches) {
      const method = $('.method-image').getBoundingClientRect();
      const shift = Math.max(-1, Math.min(1, (innerHeight / 2 - method.top - method.height / 2) / innerHeight));
      $('.method-image').style.setProperty('--method-drift', (shift * 28) + 'px');
      $('.cinema-frames').style.setProperty('--pan-y', (Math.min(scrollY, cinema.clientHeight) * .025) + 'px');
    }
    ticking = false;
  });
}, {passive:true});
cinema.addEventListener('pointermove', event => {
  if (reduceMotion.matches || event.pointerType !== 'mouse') return;
  const rect = cinema.getBoundingClientRect();
  const framesLayer = $('.cinema-frames');
  framesLayer.style.setProperty('--pan-x', ((event.clientX - rect.left - rect.width / 2) / rect.width * -9) + 'px');
});
cinema.addEventListener('pointerleave', () => $('.cinema-frames').style.setProperty('--pan-x','0px'));
if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
  }), {threshold:.1});
  document.documentElement.classList.add('reveal-ready');
  $$('.reveal').forEach(node => observer.observe(node));
}
async function init() {
  const [settings, inventory] = await Promise.allSettled([getJSON('/api/settings'), getJSON('/api/cars')]);
  if (settings.status === 'fulfilled') applySettings(settings.value);
  if (inventory.status === 'fulfilled' && Array.isArray(inventory.value)) cars = inventory.value;
  renderCars();
  fillContactCars();
}
init();
