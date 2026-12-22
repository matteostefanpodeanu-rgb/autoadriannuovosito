import { isAdmin } from '../../_shared/auth.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const keys = ['brand', 'model', 'price', 'year', 'km', 'fuel', 'gear', 'category', 'image', 'description', 'work_notes'];

function normalize(input) {
  const car = Object.fromEntries(keys.map(key => [key, input?.[key]]));
  for (const key of ['brand', 'model', 'fuel', 'gear', 'category', 'image', 'description', 'work_notes']) car[key] = typeof car[key] === 'string' ? car[key].trim() : '';
  car.price = Number(car.price); car.year = Number(car.year); car.km = Number(car.km);
  if (!car.brand || !car.model || !Number.isInteger(car.price) || car.price < 0 || !Number.isInteger(car.year) || car.year < 1950 || car.year > 2100 || !Number.isInteger(car.km) || car.km < 0 || !car.fuel || !car.gear || !car.category || car.image.length > 1500 || (car.image && !/^https:\/\//i.test(car.image)) || car.description.length > 2000 || car.work_notes.length > 2000) return null;
  return car;
}

export async function onRequestPatch({ request, env, params }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const car = normalize(input);
  if (!car) return json({ error: 'Controlla i campi obbligatori e l’URL della foto (deve iniziare con https://).' }, 400);
  car.status = input.status === 'draft' ? 'draft' : 'published';
  const result = await env.DB.prepare("UPDATE cars SET brand=?, model=?, price=?, year=?, km=?, fuel=?, gear=?, category=?, image=?, description=?, work_notes=?, status=?, tag='RICONTROLLATA AUTOADRIAN', updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(car.brand, car.model, car.price, car.year, car.km, car.fuel, car.gear, car.category, car.image, car.description, car.work_notes, car.status, params.id).run();
  return result.meta.changes ? json({ ...car, id: params.id, tag: 'RICONTROLLATA AUTOADRIAN' }) : json({ error: 'Annuncio non trovato.' }, 404);
}

export async function onRequestDelete({ request, env, params }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  const result = await env.DB.prepare('DELETE FROM cars WHERE id=?').bind(params.id).run();
  return result.meta.changes ? json({ deleted: true }) : json({ error: 'Annuncio non trovato.' }, 404);
}
