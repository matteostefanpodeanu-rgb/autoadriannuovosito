(async () => {
const $ = id => document.getElementById(id), say = t => $('msg').textContent = t;
const tab = () => { const id = location.hash.slice(1) || 'richieste'; document.querySelectorAll('section').forEach(x => x.classList.toggle('on', x.id === id)); document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + id)); };
addEventListener('hashchange', tab); tab();
const api = async (u, o) => { const r = await fetch(u, o), d = await r.json(); if (!r.ok) { say(r.status === 401 ? 'Accedi prima da “Accesso e annunci”.' : d.error); throw new Error(d.error); } return d; };
const send = (u, method, body) => api(u, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const el = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };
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
  box.append(el('h3', l.name || 'Senza nome'), el('small', [l.type === 'vendo' ? 'Vuole vendere' : 'Informazioni', l.created_at, l.contact].join(' · ')), el('p', [l.car, l.message].filter(Boolean).join(': ')), row);
  del.onclick = async () => { if (del.textContent === 'Elimina') return del.textContent = 'Conferma eliminazione'; await api('/api/lead?id=' + l.id, { method: 'DELETE' }); box.remove(); };
  $('leads').append(box);
});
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
  const data = { cars: await api('/api/cars'), settings: await api('/api/settings'), leads: await api('/api/lead') };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = `backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
};
})();
