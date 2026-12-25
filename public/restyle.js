(() => {
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
if (typeof showDetails === 'function') {
  const open = showDetails;
  window.showDetails = car => {
    const from = document.querySelector('.car-card[data-id="' + CSS.escape(car.id) + '"] .car-photo')?.getBoundingClientRect();
    open(car);
    const list = document.createElement('dl'); list.className = 'spec';
    [['Marca',car.brand],['Modello',car.model],['Anno',car.year],['Chilometri',Number(car.km).toLocaleString('it-IT')],['Alimentazione',car.fuel],['Cambio',car.gear],['Categoria',car.category],['Lavori eseguiti',car.work_notes]].forEach(([k,v]) => {
      if (!v || v === 'Non specificato') return;
      const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k; dd.textContent = v; row.append(dt, dd); list.append(row);
    });
    const link = document.createElement('a'); link.href = '/auto/' + encodeURIComponent(car.id); link.textContent = 'Pagina di questa auto';
    document.querySelector('.dialog-body [data-select-car]')?.before(list, link);
    document.querySelector('.detail-specs')?.remove();
    const photo = document.querySelector('.dialog-photo');
    if (!from || !photo || reduce.matches) return;
    photo.decode().then(() => {
      const to = photo.getBoundingClientRect();
      photo.animate([{transformOrigin:'0 0',transform:`translate(${from.x-to.x}px,${from.y-to.y}px) scale(${from.width/to.width},${from.height/to.height})`},{transformOrigin:'0 0',transform:'none'}],{duration:750,easing:'cubic-bezier(.22,1,.36,1)'});
      document.querySelector('.dialog-body').animate([{opacity:0,translate:'0 40px'},{opacity:1,translate:'0'}],{duration:600,delay:200,fill:'backwards',easing:'ease-out'});
    }).catch(() => {});
  };
}
if (window !== top) return;
const script = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };
const read = () => { try { const c = JSON.parse(localStorage.getItem('consent')); return c && Date.now() - c.t < 15552e6 ? c : null; } catch { return null; } };
function track(c, s) {
  const ga = c.a && /^G-[A-Z0-9]+$/.test(s.ga_id) ? s.ga_id : '', ads = c.m && /^AW-\d+$/.test(s.ads_id) ? s.ads_id : '';
  if (ga || ads) {
    window.dataLayer = []; const g = function () { dataLayer.push(arguments); };
    const yes = v => v ? 'granted' : 'denied';
    window.gtag = g; g('consent', 'default', {analytics_storage:yes(c.a), ad_storage:yes(c.m), ad_user_data:yes(c.m), ad_personalization:yes(c.m)});
    g('js', new Date()); [ga, ads].filter(Boolean).forEach(id => g('config', id));
    script('https://www.googletagmanager.com/gtag/js?id=' + (ga || ads));
  }
  if (c.m && /^\d+$/.test(s.meta_pixel)) {
    const f = window.fbq = function () { f.callMethod ? f.callMethod(...arguments) : f.queue.push(arguments); };
    f.queue = []; f.loaded = true; f.version = '2.0'; window._fbq = f;
    f('init', s.meta_pixel); f('track', 'PageView'); script('https://connect.facebook.net/en_US/fbevents.js');
  }
}
function banner() {
  document.querySelector('.consent')?.remove();
  const box = document.createElement('div'); box.className = 'consent'; box.setAttribute('role','dialog'); box.setAttribute('aria-label','Cookie');
  box.innerHTML = '<p>Usiamo strumenti di statistica e pubblicità solo se acconsenti. <a href="/privacy.html#cookie">Informativa</a></p><label><input type="checkbox" id="c-a"> Statistiche (Google Analytics)</label><label><input type="checkbox" id="c-m"> Pubblicità (Google, Meta)</label><button data-c="no">Rifiuta</button><button data-c="yes">Accetta tutti</button><button data-c="sel">Salva scelta</button>';
  box.addEventListener('click', e => {
    const k = e.target.dataset.c; if (!k) return;
    const pick = id => k === 'yes' || (k === 'sel' && box.querySelector(id).checked);
    try { localStorage.setItem('consent', JSON.stringify({a:pick('#c-a'), m:pick('#c-m'), t:Date.now()})); } catch {}
    location.reload();
  });
  document.body.append(box);
}
fetch('/api/settings').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(s => {
  document.querySelectorAll('[data-legal]').forEach(n => n.textContent = s[n.dataset.legal] || '[da completare]');
  document.documentElement.classList.toggle('no-anim', s.animations === 'no');
  if (s.font) document.documentElement.classList.add('font-' + s.font);
  const main = document.querySelector('#contatti')?.parentElement;
  if (main && s.section_order) s.section_order.split(',').forEach(id => { const n = document.getElementById(id); if (n) main.append(n); });
  const form = document.getElementById('contact-form');
  if (form) {
    const extra = document.createElement('div');
    extra.innerHTML = '<label>Richiesta <select name="type"><option value="info">Informazioni su un’auto</option><option value="vendo">Voglio vendere la mia auto</option></select></label><label>Telefono o email <input name="contact" maxlength="120" autocomplete="tel"></label><input class="hp" name="website" tabindex="-1" aria-hidden="true"><label><input type="checkbox" name="privacy"> Ho letto l’<a href="/privacy.html">informativa privacy</a></label><button type="button" class="primary-action">Invia richiesta</button><p role="status"></p>';
    form.append(extra);
    const q = n => extra.querySelector('[name=' + n + ']'), out = extra.querySelector('[role=status]');
    extra.querySelector('button').onclick = async () => {
      const car = document.getElementById('contact-car');
      const r = await fetch('/api/lead', {method:'POST', body:JSON.stringify({type:q('type').value, contact:q('contact').value, website:q('website').value, privacy:q('privacy').checked, name:document.getElementById('contact-name').value, car:car.value ? car.selectedOptions[0].textContent : '', message:document.getElementById('contact-message').value})}).catch(() => null);
      out.textContent = r?.ok ? 'Richiesta inviata, ti ricontattiamo.' : (await r?.json().catch(() => null))?.error || 'Invio non riuscito, riprova.';
      if (r?.ok) { window.gtag?.('event', 'generate_lead'); window.fbq?.('track', 'Lead'); }
    };
  }
  document.addEventListener('click', e => {
    const href = e.target.closest('a')?.getAttribute('href') || '';
    if (/^(tel:|mailto:)/.test(href)) { window.gtag?.('event', 'contact', {method: href.split(':')[0]}); window.fbq?.('track', 'Contact'); }
  });
  form?.addEventListener('submit', () => { window.gtag?.('event', 'contact', {method:'whatsapp'}); window.fbq?.('track', 'Contact'); });
  const foot = document.querySelector('footer');
  if (foot) {
    const line = document.createElement('div'); line.className = 'legal-line';
    const info = document.createElement('p');
    info.textContent = [s.company_name, s.vat && 'P.IVA ' + s.vat, s.legal_address, s.rea && 'REA ' + s.rea, s.pec && 'PEC ' + s.pec].filter(Boolean).join(', ');
    line.innerHTML = '<a href="/privacy.html">Privacy e cookie</a><button type="button">Preferenze cookie</button>';
    line.prepend(info); line.querySelector('button').onclick = banner; foot.append(line);
  }
  if (!(s.ga_id || s.ads_id || s.meta_pixel)) return;
  const c = read(); c ? track(c, s) : banner();
});
})();
