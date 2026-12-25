import { isAdmin } from '../_shared/auth.js';
const json = (b, s = 200) => Response.json(b, { status: s, headers: { 'Cache-Control': 'no-store' } });
export async function costs({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso richiesto.' }, 401);
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS car_costs (car_id TEXT PRIMARY KEY, data TEXT)').run();
  if (request.method === 'PUT') {
    const i = await request.json().catch(() => ({}));
    if (!i.car_id) return json({ error: 'Auto mancante.' }, 400);
    await env.DB.prepare('INSERT INTO car_costs (car_id,data) VALUES (?,?) ON CONFLICT(car_id) DO UPDATE SET data=excluded.data').bind(String(i.car_id).slice(0, 80), JSON.stringify(i.data || {}).slice(0, 3000)).run();
    return json({ ok: true });
  }
  return json((await env.DB.prepare('SELECT * FROM car_costs').all()).results);
}

export { costs as onRequestGet, costs as onRequestPut };
