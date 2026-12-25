import { isAdmin } from '../_shared/auth.js';
const json = (b, s = 200) => Response.json(b, { status: s, headers: { 'Cache-Control': 'no-store' } });
const table = db => db.prepare('CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, type TEXT, name TEXT, contact TEXT, car TEXT, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)').run();
const clean = (v, n) => String(v ?? '').trim().slice(0, n);
export async function lead({ request, env }) {
  await table(env.DB);
  if (request.method === 'POST') {
    const i = await request.json().catch(() => ({}));
    if (i.website) return json({ ok: true });
    const contact = clean(i.contact, 120);
    if (!i.privacy || contact.length < 5) return json({ error: 'Inserisci un recapito e conferma di aver letto l’informativa.' }, 400);
    const { n } = await env.DB.prepare("SELECT COUNT(*) n FROM leads WHERE created_at > datetime('now','-1 minute')").first();
    if (n >= 10) return json({ error: 'Troppe richieste, riprova tra poco.' }, 429);
    await env.DB.prepare("DELETE FROM leads WHERE created_at < datetime('now','-12 months')").run();
    await env.DB.prepare('INSERT INTO leads (id,type,name,contact,car,message) VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(), clean(i.type, 20), clean(i.name, 80), contact, clean(i.car, 120), clean(i.message, 700)).run();
    return json({ ok: true });
  }
  if (!await isAdmin(request, env)) return json({ error: 'Accesso richiesto.' }, 401);
  if (request.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM leads WHERE id = ?').bind(new URL(request.url).searchParams.get('id')).run();
    return json({ ok: true });
  }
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
