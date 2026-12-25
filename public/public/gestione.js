(async () => {
const $ = id => document.getElementById(id), say = t => $('msg').textContent = t;
const tab = () => { const id = location.hash.slice(1) || 'richieste'; document.querySelectorAll('section').forEach(x => x.classList.toggle('on', x.id === id)); document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + id)); };
addEventListener('hashchange', tab); tab();
const api = async (u, o) => { const r = await fetch(u, o), d = await r.json().catch(() => null);
  if (d === null) { say(`Errore ${r.status} su ${u}: il server non riconosce questa funzione. Premi “Controlla il sistema”.`); throw new Error('risposta non valida'); } if (!r.ok) { say(r.status === 401 ? 'Accedi prima da “Accesso e annunci”.' : d.error); throw new Error(d.error); } return d; };
const send = (u, method, body) => api(u, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const el = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };
$('check').onclick = async () => {
  const ask = async (u, o) => { try { const r = await fetch(u, { cache: 'no-store', ...o }); return { s: r.status, d: await r.json().catch(() => null) }; } catch { return { s: 0, d: null }; } };
  const s = await ask('/api/session'), l = await ask('/api/lead');
  let t;
  if (!s.d) t = 'Le funzioni del server non rispondono: il sito è pubblicato come file statici. Va pubblicato con “wrangler deploy”.';
  else if (!l.d) t = `La funzione richieste non è pubblicata (errore ${l.s}): online c’è una versione vecchia dei file.`;
  else if (l.s === 401) t = 'La funzione richieste è attiva, ma non hai fatto l’accesso in “Annunci e contenuti”.';
  else if (l.s !== 200) t = `Errore ${l.s}: controlla che il database D1 sia collegato con il nome DB.`;
  else {
    const p = await ask('/api/lead', { method: 'POST', body: JSON.stringify({ name: 'Prova di sistema', contact: '00000', privacy: true }) });
    t = p.s === 200 ? 'Tutto funziona: ho creato una “Prova di sistema”. Ricarica la pagina per vederla, poi eliminala.' : `Il salvataggio fallisce (errore ${p.s}). ${p.d?.error || ''}`;
  }
  say(t);
};
const leads = await api('/api/lead');
const settings = await api('/api/settings');
const month = new Date().toISOString().slice(0, 7);
$('tot').textContent = leads.length;
$('mese').textContent = leads.filter(l => l.created_at.startsWith(month)).length;
$('vendo').textContent = leads.filter(l => l.type === 'vendo').length;
if (!leads.length) $('leads').append(el('p', 'Ancora nessuna richiesta.'));
leads.forEach(l => {
  const box = el('article', ''), row = el('div', ''), del = el('button', 'Elimina'); row.className = 'row'; del.className = 'ghost';
  const link = (t, href) => { const a = el('a', t); a.href = href; row.append(a); };
  if (l.contact.includes('@')) link('Rispondi via email', 'mailto:' + l.contact);
  else { const n = l.contact.replace(/[^\d+]/g, ''); link('Chiama', 'tel:' + n); link('WhatsApp', 'https://wa.me/' + (n.startsWith('+') ? n.slice(1) : '39' + n)); }
  row.append(del);
  if (l.contact.includes('@')) {
    [['presa','Presa in carico'], ['appuntamento','Appuntamento'], l.type === 'vendo' ? ['foto','Chiedi foto'] : ['disponibile','Auto disponibile']].forEach(([kind, t]) => {
      const b = el('button', t), day = document.createElement('input'), time = document.createElement('input'); day.type = 'date'; time.type = 'time'; row.append(b);
      b.onclick = async () => {
        if (kind === 'appuntamento' && !day.isConnected) { row.append(day, time); b.textContent = 'Invia appuntamento'; return; }
        if (kind === 'appuntamento' && !(day.value && time.value)) return say('Scegli giorno e ora.');
        b.disabled = true; say('Invio in corso…');
        const r = await fetch('/api/reply', { method: 'POST', body: JSON.stringify({ id: l.id, kind, day: day.value.split('-').reverse().join('/'), time: time.value }) });
        const d = await r.json().catch(() => ({}));
        if (r.ok) { b.textContent = 'Inviata ✓'; return say('Email inviata.'); }
        b.disabled = false; say(d.error || 'Invio non riuscito.');
      };
    });
  }
  if (!l.contact.includes('@')) {
    const n = l.contact.replace(/[^\d+]/g, ''), to = n.startsWith('+') ? n.slice(1) : '39' + n, hi = `Ciao ${l.name || ''},`.replace(' ,', ',');
    [['Presa in carico', `${hi}\nabbiamo ricevuto la tua richiesta e ce ne stiamo occupando.\n\n*AutoAdrianMotors*`],
     ['Appuntamento', `${hi}\nti proponiamo un appuntamento:\n📅 *Giorno:* \n🕒 *Ora:* \n📍 *Dove:* ${settings.legal_address || ''}\n\nCi confermi?\n*AutoAdrianMotors*`],
     l.type === 'vendo' ? ['Chiedi foto', `${hi}\nper valutare la tua auto ci servono:\n📸 foto esterne e interne\n🔢 chilometri attuali\n🛠️ tagliandi e difetti noti\n\n*AutoAdrianMotors*`] : ['Auto disponibile', `${hi}\nl’auto che ti interessa è disponibile:\n🚘 *${l.car || ''}*\n\nVuoi venire a vederla?\n*AutoAdrianMotors*`]
    ].forEach(([t, text], n) => {
      const kind = ['presa', 'appuntamento', l.type === 'vendo' ? 'foto' : 'disponibile'][n], url = `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
      const b = el('button', t); row.append(b);
      const day = document.createElement('input'), time = document.createElement('input'); day.type = 'date'; time.type = 'time';
      b.onclick = async () => {
        if (!l.wa_ok) return window.open(url, '_blank', 'noopener');
        if (kind === 'appuntamento' && !day.isConnected) { row.append(day, time); b.textContent = 'Invia appuntamento'; return; }
        if (kind === 'appuntamento' && !(day.value && time.value)) return say('Scegli giorno e ora.');
        b.disabled = true;
        const r = await fetch('/api/reply', { method: 'POST', body: JSON.stringify({ id: l.id, kind, day: day.value.split('-').reverse().join('/'), time: time.value }) });
        const d = await r.json().catch(() => ({}));
        b.disabled = false;
        if (r.ok) { b.textContent = 'Inviato ✓'; b.disabled = true; return; }
        say(d.error || 'Invio non riuscito.');
        if (d.setup) { const a = el('a', 'Apri WhatsApp'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; b.replaceWith(a); }
      };
    });
  }
  const edit = el('div', ''); edit.className = 'edit';
  const sel = document.createElement('select'), owner = document.createElement('input'), note = document.createElement('textarea'), save = el('button', 'Salva stato');
  ['nuova','contattato','appuntamento','chiusa','persa'].forEach(v => sel.add(new Option(v[0].toUpperCase() + v.slice(1), v)));
  sel.value = l.status || 'nuova'; owner.value = l.owner || ''; owner.placeholder = 'Seguita da'; note.value = l.note || ''; note.placeholder = 'Note interne';
  edit.append(sel, owner, note, save); box.dataset.status = sel.value;
  save.onclick = async () => { await send('/api/lead', 'PATCH', { id: l.id, status: sel.value, owner: owner.value, note: note.value }); box.dataset.status = sel.value; say('Salvato.'); };
  box.append(el('h3', l.name || 'Senza nome'), el('small', [l.type === 'vendo' ? 'Vuole vendere' : 'Informazioni', l.created_at, l.contact].join(' · ')), el('p', [l.car, l.message].filter(Boolean).join(': ')), row, edit);
  del.onclick = async () => { if (del.textContent === 'Elimina') return del.textContent = 'Conferma eliminazione'; await api('/api/lead?id=' + l.id, { method: 'DELETE' }); box.remove(); };
  $('leads').append(box);
});
const cars = await api('/api/cars');
const sheets = Object.fromEntries((await api('/api/costs')).map(r => [r.car_id, JSON.parse(r.data)]));
cars.forEach(c => sheets[c.id] = { ...sheets[c.id], name: `${c.brand} ${c.model} ${c.year}`, list: c.price });
const euro = n => Math.round(n).toLocaleString('it-IT') + ' €';
const total = d => (+d.buy || 0) + (+d.work || 0) + (+d.paper || 0) + (+d.other || 0);
const totals = () => {
  const all = Object.values(sheets).filter(d => +d.buy), sold = all.filter(d => +d.sold), stock = all.filter(d => !+d.sold);
  const sum = (a, f) => euro(a.reduce((t, d) => t + f(d), 0));
  $('real').textContent = sum(sold, d => d.sold - total(d)); $('expected').textContent = sum(stock, d => d.list - total(d)); $('invested').textContent = sum(stock, total);
};
Object.entries(sheets).forEach(([id, d]) => {
  const box = el('article', ''), grid = el('div', ''), out = el('p', ''), save = el('button', 'Salva'); grid.className = 'edit';
  const show = () => { const end = d.sale_date ? new Date(d.sale_date) : new Date(); out.textContent = `Costo totale ${euro(total(d))} · Guadagno ${+d.sold ? 'realizzato' : 'previsto'} ${+d.buy ? euro((+d.sold || d.list) - total(d)) : '-'}${d.buy_date ? ' · Giorni ' + Math.max(0, Math.floor((end - new Date(d.buy_date)) / 864e5)) : ''}`; };
  [['buy','Prezzo di acquisto','number'],['work','Lavori e ricambi','number'],['paper','Passaggio e pratiche','number'],['other','Altre spese','number'],['sold','Prezzo di vendita','number'],['buy_date','Data acquisto','date'],['sale_date','Data vendita','date']].forEach(([k, t, type]) => {
    const label = el('label', t), input = document.createElement('input'); input.type = type; input.value = d[k] || ''; input.oninput = () => { d[k] = input.value; show(); }; label.append(input); grid.append(label);
  });
  save.onclick = async () => { await send('/api/costs', 'PUT', { car_id: id, data: d }); totals(); say('Salvato.'); };
  box.append(el('h3', d.name || 'Auto rimossa'), out, grid, save); show(); $('sheets').append(box);
});
totals();
['font','animations','section_order'].forEach(k => $(k).value = settings[k] || '');
const patch = async p => { await send('/api/settings', 'PUT', { ...await api('/api/settings'), ...p }); say('Salvato.'); };
$('save').onclick = () => patch({ font: $('font').value, animations: $('animations').value, section_order: $('section_order').value });
let draft;
$('propose').onclick = async () => {
  say('Preparo la proposta…'); draft = await send('/api/seo', 'POST', { notes: $('notes').value }); say('');
  $('proposal').replaceChildren(...['seo_title','seo_description','og_title','og_description'].map(k => { const l = el('label', k.replace('seo_', 'Google: ').replace('og_', 'Social: ')), i = document.createElement('input'); i.value = draft[k] || ''; i.oninput = () => draft[k] = i.value; l.append(i); return l; }));
  $('box').hidden = false;
};
$('approve').onclick = () => patch(Object.fromEntries(['seo_title','seo_description','og_title','og_description'].map(k => [k, String(draft[k] || '')])));
$('dl').onclick = async () => {
  const data = { cars: await api('/api/cars'), settings: await api('/api/settings'), leads: await api('/api/lead'), costs: await api('/api/costs') };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = `backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
};
})();
