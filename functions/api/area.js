import { isAdmin } from '../_shared/auth.js';
import { isEmail, mailReady, sendMail } from '../mail.js';
import { columns } from './extra.js';
const json = (b, s = 200) => Response.json(b, { status: s, headers: { 'Cache-Control': 'no-store' } });
const rome = (d = new Date()) => d.toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }).slice(0, 16);
const nice = a => `${a.slice(8, 10)}/${a.slice(5, 7)}/${a.slice(0, 4)} alle ${a.slice(11)}`;
const valid = a => /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(a) && a > rome() && a < rome(new Date(Date.now() + 90 * 864e5));
async function prepare(env) {
  await columns(env.DB);
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS lead_msgs (id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id TEXT, who TEXT, text TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)').run();
}
const messages = async (env, id) => (await env.DB.prepare('SELECT who,text,created_at FROM lead_msgs WHERE lead_id=? ORDER BY id').bind(id).all()).results;
const say = (env, id, who, text) => env.DB.prepare('INSERT INTO lead_msgs (lead_id,who,text) VALUES (?,?,?)').bind(id, who, text).run();
const taken = async (env, at, id) => (await env.DB.prepare("SELECT COUNT(*) n FROM leads WHERE appt_at=? AND appt_state='confermato' AND id<>?").bind(at, id).first()).n > 0;
const setAppt = (env, id, at, state) => env.DB.prepare('UPDATE leads SET appt_at=?, appt_state=?, status=? WHERE id=?').bind(at, state, state ? 'appuntamento' : 'contattato', id).run();

async function slots(env, id) {
  let s = {}; try { s = JSON.parse((await env.DB.prepare("SELECT data FROM site_settings WHERE id='main'").first())?.data || '{}'); } catch {}
  const days = (s.appt_days || '1,2,3,4,5,6').split(',').map(Number), hours = (s.appt_hours || '09:00,10:00,11:00,15:00,16:00,17:00,18:00').split(',').map(x => x.trim()).filter(x => /^\d\d:\d\d$/.test(x));
  const busy = new Set((await env.DB.prepare("SELECT appt_at FROM leads WHERE appt_state='confermato' AND id<>?").bind(id).all()).results.map(r => r.appt_at));
  const out = [];
  for (let i = 0; i < 21 && out.length < 12; i++) {
    const day = rome(new Date(Date.now() + i * 864e5)).slice(0, 10);
    if (!days.includes(new Date(day + 'T12:00:00Z').getUTCDay())) continue;
    if (['01-01','01-06','04-25','05-01','06-02','08-15','11-01','12-08','12-25','12-26'].includes(day.slice(5))) continue; // festività nazionali fisse
    const free = hours.filter(h => `${day} ${h}` > rome() && !busy.has(`${day} ${h}`));
    if (free.length) out.push({ day, hours: free });
  }
  return out;
}

export async function area({ request, env, waitUntil }) {
  await prepare(env);
  const i = await request.json().catch(() => ({}));
  const lead = /^[a-f0-9]{32}$/.test(i.token) && await env.DB.prepare("SELECT * FROM leads WHERE token=? AND created_at > datetime('now','-90 days')").bind(i.token).first();
  if (!lead) return json({ error: 'Link non valido o scaduto.' }, 404);
  let note = '';
  if (i.action && i.action !== 'get') {
    const { n } = await env.DB.prepare("SELECT COUNT(*) n FROM lead_msgs WHERE lead_id=? AND who='cliente' AND created_at > datetime('now','-1 minute')").bind(lead.id).first();
    if (n >= 8) return json({ error: 'Troppe azioni, riprova tra un minuto.' }, 429);
    const at = String(i.at || '');
    if (i.action === 'message') note = String(i.text || '').trim().slice(0, 600);
    else if (i.action === 'book') {
      if (!(await slots(env, lead.id)).some(d => d.hours.some(h => `${d.day} ${h}` === at))) return json({ error: 'Orario non più disponibile, scegline un altro.' }, 409);
      await setAppt(env, lead.id, at, 'confermato'); note = 'Appuntamento confermato: ' + nice(at);
    } else if (i.action === 'propose') {
      if (!valid(at)) return json({ error: 'Scegli una data futura.' }, 400);
      await setAppt(env, lead.id, at, 'proposto'); note = 'Propongo: ' + nice(at);
    } else if (i.action === 'accept' && lead.appt_state === 'offerto') {
      if (await taken(env, lead.appt_at, lead.id)) return json({ error: 'Orario non più disponibile.' }, 409);
      await setAppt(env, lead.id, lead.appt_at, 'confermato'); note = 'Confermo: ' + nice(lead.appt_at);
    } else if (i.action === 'cancel' && lead.appt_state) { await setAppt(env, lead.id, '', ''); note = 'Ho annullato l’appuntamento.'; }
    if (!note) return json({ error: 'Niente da inviare.' }, 400);
    await say(env, lead.id, 'cliente', note);
    await env.DB.prepare('UPDATE leads SET unread=1 WHERE id=?').bind(lead.id).run();
    if (mailReady(env)) {
      const origin = new URL(request.url).origin;
      const jobs = Promise.allSettled(String(env.NOTIFY_EMAILS || '').split(',').map(x => x.trim()).filter(Boolean).map(to => sendMail(env, to, 'Il cliente ha risposto', `${lead.name}: ${note}`, { origin, lead: { ...lead, message: note }, staff: true, kicker: 'AREA CLIENTE', title: ['IL CLIENTE', 'HA RISPOSTO.'] })));
      if (waitUntil) waitUntil(jobs); else await jobs;
    }
  }
  const l = await env.DB.prepare('SELECT * FROM leads WHERE id=?').bind(lead.id).first();
  return json({ name: l.name, car: l.car, status: l.status, at: l.appt_at || '', state: l.appt_state || '', messages: await messages(env, l.id), slots: await slots(env, l.id) });
}

export async function agenda({ request, env, waitUntil }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso richiesto.' }, 401);
  await prepare(env);
  const i = await request.json().catch(() => ({}));
  const lead = await env.DB.prepare('SELECT * FROM leads WHERE id=?').bind(String(i.id)).first();
  if (!lead) return json({ error: 'Richiesta non trovata.' }, 404);
  let note = '';
  const at = String(i.at || '');
  if (i.action === 'message') note = String(i.text || '').trim().slice(0, 600);
  else if (i.action === 'offer') {
    if (!valid(at)) return json({ error: 'Scegli una data futura.' }, 400);
    await setAppt(env, lead.id, at, 'offerto'); note = `Ti proponiamo il ${nice(at)}. Confermi?`;
  } else if (i.action === 'confirm' && lead.appt_at) {
    if (await taken(env, lead.appt_at, lead.id)) return json({ error: 'Hai già un appuntamento a quell’ora.' }, 409);
    await setAppt(env, lead.id, lead.appt_at, 'confermato'); note = 'Appuntamento confermato: ' + nice(lead.appt_at);
  }
  if (note) {
    await say(env, lead.id, 'noi', note);
    if (lead.email && lead.pref !== 'whatsapp' && mailReady(env)) {
      const job = sendMail(env, lead.email, 'AutoAdrianMotors: hai un nuovo messaggio', note, { origin: new URL(request.url).origin, lead, title: ['HAI UN', 'MESSAGGIO.'] }).catch(() => false);
      if (waitUntil) waitUntil(job); else await job;
    }
  }
  await env.DB.prepare('UPDATE leads SET unread=0 WHERE id=?').bind(lead.id).run();
  return json({ messages: await messages(env, lead.id) });
}
