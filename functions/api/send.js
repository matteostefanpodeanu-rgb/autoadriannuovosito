import { isEmail, mailReady, sendMail } from '../mail.js';
import { isAdmin } from '../_shared/auth.js';
const json = (b, s = 200) => Response.json(b, { status: s, headers: { 'Cache-Control': 'no-store' } });
const vars = { presa: 'WA_RISPOSTA_PRESA', appuntamento: 'WA_RISPOSTA_APPUNTAMENTO', foto: 'WA_RISPOSTA_FOTO', disponibile: 'WA_RISPOSTA_DISPONIBILE' };
export async function reply({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso richiesto.' }, 401);
  const i = await request.json().catch(() => ({}));
  const lead = await env.DB.prepare('SELECT * FROM leads WHERE id=?').bind(String(i.id)).first();
  if (!lead) return json({ error: 'Richiesta non trovata.' }, 404);
  const email = lead.email || (isEmail(lead.contact) ? lead.contact : '');
  if (i.channel === 'email') {
    if (!email || lead.pref === 'whatsapp') return json({ error: 'Il cliente non vuole essere contattato per email.' }, 409);
    if (!vars[i.kind]) return json({ error: 'Messaggio sconosciuto.' }, 400);
    if (!mailReady(env)) return json({ error: 'Email automatica non ancora configurata.', setup: true }, 503);
    const body = { presa: 'abbiamo ricevuto la tua richiesta e ce ne stiamo occupando.', appuntamento: `ti proponiamo un appuntamento il ${String(i.day || '').slice(0, 10)} alle ${String(i.time || '').slice(0, 5)}. Rispondi a questa email per confermare.`, foto: 'per valutare la tua auto inviaci foto esterne e interne e i chilometri, rispondendo a questa email.', disponibile: `l’auto ${lead.car || 'che ti interessa'} è disponibile. Rispondi a questa email per venire a vederla.` }[i.kind];
    const ok = await sendMail(env, email, 'AutoAdrianMotors: la tua richiesta', `Ciao ${lead.name || ''},\n${body}\n\nAutoAdrianMotors`, { origin: new URL(request.url).origin, lead, title: [`CIAO ${(lead.name || '').toUpperCase()},`, { presa: 'CI SIAMO.', appuntamento: 'CI VEDIAMO.', foto: 'MANDACI LE FOTO.', disponibile: 'È DISPONIBILE.' }[i.kind]], step: { presa: 2, appuntamento: 3 }[i.kind] });
    return ok ? json({ ok: true }) : json({ error: 'Email non inviata, controlla la configurazione.' }, 502);
  }
  const template = env[vars[i.kind]];
  if (!env.WA_TOKEN || !env.WA_PHONE_ID || !template) return json({ error: 'Invio diretto non ancora configurato.', setup: true }, 503);
  if (!lead.wa_ok) return json({ error: 'Il cliente non ha spuntato il consenso WhatsApp.', setup: true }, 409);
  let to = String(lead.phone || lead.contact).replace(/[\s.-]/g, '').replace(/^\+|^00/, '');
  if (to.startsWith('3') && to.length <= 10) to = '39' + to;
  const values = [lead.name || 'cliente', ...(i.kind === 'appuntamento' ? [i.day, i.time] : i.kind === 'disponibile' ? [lead.car || 'che ti interessa'] : [])];
  const r = await fetch(`https://graph.facebook.com/${env.WA_API_VERSION || 'v25.0'}/${env.WA_PHONE_ID}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${env.WA_TOKEN}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name: template, language: { code: 'it' }, components: [{ type: 'body', parameters: values.map(v => ({ type: 'text', text: String(v || '-').replace(/\s+/g, ' ').slice(0, 100) })) }] } }) });
  if (!r.ok) { console.error('WhatsApp', r.status, await r.text()); return json({ error: `WhatsApp ha rifiutato l’invio (errore ${r.status}).` }, 502); }
  return json({ ok: true });
}
