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
    document.querySelector('.dialog-body [data-select-car]')?.before(list);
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
    extra.className = 'extra';
    extra.innerHTML = '<label class="f-type">Richiesta <select name="type"><option value="info">Informazioni su un’auto</option><option value="vendo">Voglio vendere la mia auto</option></select></label><label class="f-phone">Telefono <input name="phone" type="tel" maxlength="30" autocomplete="tel"></label><label class="f-email">Email <input name="email" type="email" maxlength="120" autocomplete="email"></label><fieldset class="f-pref"><legend>Come vuoi essere contattato?</legend><label><input type="radio" name="pref" value="email"> Email</label><label><input type="radio" name="pref" value="whatsapp"> WhatsApp</label><label><input type="radio" name="pref" value="entrambi" checked> Entrambi</label></fieldset><input class="hp" name="x_trap" autocomplete="off" tabindex="-1" aria-hidden="true"><label class="f-privacy"><input type="checkbox" name="privacy"> Ho letto l’<a href="/privacy.html">informativa privacy</a></label><button type="button" class="primary-action">Invia richiesta</button><p role="status"></p>';
    form.append(extra);
    const q = n => extra.querySelector('[name=' + n + ']'), out = extra.querySelector('[role=status]');
    const sell = document.createElement('div'); sell.className = 'sell'; sell.hidden = true;
    sell.innerHTML = '<label>Marca e modello <input data-s="Auto" maxlength="80"></label><label>Anno <input data-s="Anno" inputmode="numeric" maxlength="4"></label><label>Chilometri <input data-s="Km" inputmode="numeric" maxlength="7"></label><label>Prezzo richiesto <input data-s="Prezzo" inputmode="numeric" maxlength="9"></label>';
    extra.querySelector('.f-type').after(sell);
    const toggle = () => sell.hidden = q('type').value !== 'vendo';
    q('type').onchange = toggle;
    const band = document.createElement('button'); band.type = 'button'; band.className = 'primary-action sell-band'; band.textContent = 'Vendici la tua auto';
    band.onclick = () => { q('type').value = 'vendo'; toggle(); form.scrollIntoView({behavior:'smooth'}); };
    document.querySelector('.contact-copy > p')?.after(band);
    extra.querySelector('button').onclick = async () => {
      const car = document.getElementById('contact-car');
      const r = await fetch('/api/lead', {method:'POST', keepalive:true, body:JSON.stringify({type:q('type').value, phone:q('phone').value, email:q('email').value, pref:extra.querySelector('[name=pref]:checked').value, privacy:q('privacy').checked, name:document.getElementById('contact-name').value, car:car.value ? car.selectedOptions[0].textContent : '', message:[...(sell.hidden ? [] : [...sell.querySelectorAll('input')].filter(i => i.value).map(i => i.dataset.s + ': ' + i.value)), document.getElementById('contact-message').value].filter(Boolean).join(', ')})}).catch(() => null);
      out.textContent = r?.ok ? 'Richiesta inviata, ti ricontattiamo.' : (await r?.json().catch(() => null))?.error || 'Invio non riuscito, riprova.';
      if (r?.ok) { window.gtag?.('event', 'generate_lead'); window.fbq?.('track', 'Lead'); }
    };
  }
  document.addEventListener('click', e => {
    const href = e.target.closest('a')?.getAttribute('href') || '';
    if (/^(tel:|mailto:)/.test(href)) { window.gtag?.('event', 'contact', {method: href.split(':')[0]}); window.fbq?.('track', 'Contact'); }
  });
  form?.addEventListener('submit', () => { window.gtag?.('event', 'contact', {method:'whatsapp'}); window.fbq?.('track', 'Contact'); });
  // anche WhatsApp e il tasto Invio devono registrare la richiesta nel pannello
  document.addEventListener('submit', e => {
    if (e.target !== form || !form) return;
    const v = n => form.querySelector('[name=' + n + ']'), asked = form.querySelector('[name=pref]:checked').value;
    const pref = asked !== 'entrambi' ? asked : !v('phone').value.trim() && v('email').value ? 'email' : !v('email').value && v('phone').value.trim() ? 'whatsapp' : 'entrambi';
    const missing = (pref !== 'whatsapp' && !v('email').value.includes('@')) ? 'Inserisci la tua email.' : (pref !== 'email' && v('phone').value.replace(/\D/g, '').length < 6) ? 'Inserisci il tuo telefono.' : !v('privacy').checked ? 'Spunta l’informativa privacy.' : '';
    if (missing) { e.preventDefault(); e.stopPropagation(); const out = form.querySelector('.extra [role=status]'); out.textContent = missing; out.scrollIntoView({block:'center', behavior:'smooth'}); return; }
    form.querySelector('.extra > button').click();
  }, true);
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
