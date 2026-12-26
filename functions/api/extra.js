import { notify } from '../notify.js';
import { isEmail, mailReady, sendMail } from '../mail.js';
import { isAdmin } from '../_shared/auth.js';
const json = (b, s = 200) => Response.json(b, { status: s, headers: { 'Cache-Control': 'no-store' } });
const table = db => db.prepare('CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, type TEXT, name TEXT, contact TEXT, car TEXT, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)').run();
let ready = false;
export async function columns(db) {
  if (ready) return;
  for (const c of ["status TEXT DEFAULT 'nuova'", "note TEXT DEFAULT ''", "owner TEXT DEFAULT ''", "wa_ok INTEGER DEFAULT 0", "email TEXT DEFAULT ''", "phone TEXT DEFAULT ''", "pref TEXT DEFAULT 'entrambi'", "token TEXT", "appt_at TEXT DEFAULT ''", "appt_state TEXT DEFAULT ''", "unread INTEGER DEFAULT 0"]) await db.prepare('ALTER TABLE leads ADD COLUMN ' + c).run().catch(() => {});
  ready = true;
}
const clean = (v, n) => String(v ?? '').trim().slice(0, n);
export async function lead({ request, env, waitUntil }) {
  await table(env.DB);
  await columns(env.DB);
  if (request.method === 'POST') {
    const i = await request.json().catch(() => ({}));
    if (i.website) return json({ ok: true });
    const phone = clean(i.phone, 30), email = clean(i.email, 120), asked = ['email', 'whatsapp', 'entrambi'].includes(i.pref) ? i.pref : 'entrambi';
    // con “Entrambi” basta un recapito: la preferenza segue quello inserito
    const pref = asked !== 'entrambi' ? asked : !phone && email ? 'email' : !email && phone ? 'whatsapp' : 'entrambi';
    const token = crypto.randomUUID().replaceAll('-', '');
    const contact = [phone, email].filter(Boolean).join(' / ');
    if (pref !== 'whatsapp' && !isEmail(email)) return json({ error: 'Inserisci un’email valida.' }, 400);
    if (pref !== 'email' && phone.replace(/\D/g, '').length < 6) return json({ error: 'Inserisci il numero di telefono.' }, 400);
    if (!i.privacy) return json({ error: 'Conferma di aver letto l’informativa privacy.' }, 400);
    const { n } = await env.DB.prepare("SELECT COUNT(*) n FROM leads WHERE created_at > datetime('now','-1 minute')").first();
    if (n >= 10) return json({ error: 'Troppe richieste, riprova tra poco.' }, 429);
    await env.DB.prepare("DELETE FROM leads WHERE created_at < datetime('now','-12 months')").run();
    await env.DB.prepare('INSERT INTO leads (id,type,name,contact,car,message,wa_ok,email,phone,pref,token) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), clean(i.type, 20), clean(i.name, 80), contact, clean(i.car, 120), clean(i.message, 700), pref === 'email' ? 0 : 1, email, phone, pref, token).run();
    const again = await env.DB.prepare("SELECT COUNT(*) n FROM leads WHERE contact=? AND created_at > datetime('now','-1 hour')").bind(contact).first();
    const job = notify(env, { token, origin: new URL(request.url).origin, pref, confirm: again.n <= 1 && pref !== 'whatsapp', email, phone, waOk: pref !== 'email', type: i.type, name: clean(i.name, 80), contact, car: clean(i.car, 120), message: clean(i.message, 700) });
    if (waitUntil) waitUntil(job); else await job;
    return json({ ok: true });
  }
  if (!await isAdmin(request, env)) return json({ error: 'Accesso richiesto.' }, 401);
  if (request.method === 'PATCH') {
    const i = await request.json().catch(() => ({}));
    if (!['nuova', 'contattato', 'appuntamento', 'chiusa', 'persa'].includes(i.status)) return json({ error: 'Stato non valido.' }, 400);
    await columns(env.DB);
    const old = await env.DB.prepare('SELECT * FROM leads WHERE id=?').bind(clean(i.id, 60)).first();
    const news = { contattato: 'abbiamo preso in carico la tua richiesta.', appuntamento: 'la tua richiesta è passata alla fase di appuntamento. Ti confermiamo giorno e ora direttamente.', chiusa: 'la tua richiesta è stata conclusa. Grazie per averci scelto.' }[i.status];
    const to = old?.email || (isEmail(old?.contact || '') ? old.contact : '');
    await env.DB.prepare('UPDATE leads SET status=?, note=?, owner=? WHERE id=?').bind(i.status, clean(i.note, 700), clean(i.owner, 40), clean(i.id, 60)).run();
    let mailed = false;
    if (news && to && old.status !== i.status && old.pref !== 'whatsapp' && mailReady(env))
      mailed = await sendMail(env, to, 'AutoAdrianMotors: aggiornamento sulla tua richiesta', `Ciao ${old.name || ''},\n${news}\n\nAutoAdrianMotors`, { origin: new URL(request.url).origin, lead: old, title: [`CIAO ${(old.name || '').toUpperCase()},`, { contattato: 'CI SIAMO.', appuntamento: 'CI VEDIAMO.', chiusa: 'GRAZIE.' }[i.status]], step: { contattato: 2, appuntamento: 3 }[i.status] }).catch(() => false);
    return json({ ok: true, mailed });
  }
  if (request.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM leads WHERE id = ?').bind(new URL(request.url).searchParams.get('id')).run();
    return json({ ok: true });
  }
  await columns(env.DB);
  await env.DB.prepare("UPDATE leads SET token=lower(hex(randomblob(16))) WHERE token IS NULL").run();
  return json((await env.DB.prepare('SELECT * FROM leads ORDER BY created_at DESC LIMIT 500').all()).results);
}
export async function seo({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso richiesto.' }, 401);
  const i = await request.json().catch(() => ({}));
  const r = await env.AI.run(env.AI_MODEL, { max_tokens: 600, messages: [
    { role: 'system', content: 'Sei un esperto SEO italiano per una compravendita di auto usate. Rispondi solo con JSON con le chiavi seo_title (max 60 caratteri), seo_description (max 155), og_title, og_description. Non inventare dati.' },
    { role: 'user', content: 'Città e indicazioni: ' + clean(i.notes, 500) }] });
  const m = typeof r.response === 'object' ? r.response : (() => { try { return JSON.parse(String(r.response).match(/\{[\s\S]*\}/)[0]); } catch { return null; } })();
  return m ? json(m) : json({ error: 'Risposta AI non leggibile, riprova.' }, 502);
}
