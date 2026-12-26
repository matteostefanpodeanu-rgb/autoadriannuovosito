(() => {
const $ = id => document.getElementById(id), token = location.hash.slice(1);
let data, day, hour;
const nice = d => new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
const button = (text, on, click) => { const b = document.createElement('button'); b.textContent = text; b.className = on ? '' : 'ghost'; b.onclick = click; return b; };
function draw() {
  $('app').hidden = false;
  $('hello').textContent = `Ciao ${data.name || ''}`; $('car').textContent = data.car;
  const when = data.at ? `${nice(data.at.slice(0, 10))} alle ${data.at.slice(11)}` : '';
  $('current').textContent = { confermato: 'Confermato: ' + when, proposto: `Hai proposto ${when}. Attendi la nostra conferma.`, offerto: `Ti proponiamo ${when}.` }[data.state] || 'Non hai ancora un appuntamento.';
  $('accept').hidden = data.state !== 'offerto'; $('cancel').hidden = !data.state;
  $('days').replaceChildren(...data.slots.map(s => button(nice(s.day), s.day === day, () => { day = s.day; hour = ''; draw(); })));
  const free = data.slots.find(s => s.day === day)?.hours || [];
  $('hours').replaceChildren(...free.map(h => button(h, h === hour, () => { hour = h; draw(); })));
  $('book').hidden = !free.includes(hour); $('book').textContent = hour ? `Conferma ${nice(day)} alle ${hour}` : '';
  $('chat').replaceChildren(...data.messages.map(m => { const p = document.createElement('p'); p.className = m.who; p.textContent = m.text; return p; }));
}
async function call(action = 'get', extra = {}) {
  const r = await fetch('/api/client', { method: 'POST', body: JSON.stringify({ token, action, ...extra }) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) { $('msg').textContent = d?.error || 'Connessione non riuscita.'; if (!data) $('hello').textContent = 'La tua richiesta'; return false; }
  data = d; draw(); if (action !== 'get') $('msg').textContent = 'Inviato.'; return true;
}
$('book').onclick = () => call('book', { at: `${day} ${hour}` });
$('propose').onclick = () => call('propose', { at: `${$('pday').value} ${$('ptime').value}` });
$('accept').onclick = () => call('accept');
$('cancel').onclick = () => { if ($('cancel').textContent !== 'Sì, annulla') return $('cancel').textContent = 'Sì, annulla'; $('cancel').textContent = 'Annulla appuntamento'; call('cancel'); };
$('send').onclick = async () => { if (await call('message', { text: $('text').value })) $('text').value = ''; };
call();
setInterval(() => !document.hidden && data && call(), 5000);
})();
