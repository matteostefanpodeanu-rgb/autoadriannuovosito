import { isAdmin } from '../_shared/auth.js';
import { ensureCarSchema } from '../_shared/car-schema.js';
import { makeCarCopy } from '../_shared/car-copy.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fields = ['brand', 'model', 'price', 'year', 'km', 'fuel', 'gear', 'category', 'image', 'description', 'work_notes'];
const validPhoto = value => typeof value === 'string' && value.length <= 1500 && (/^https:\/\//i.test(value) || /^\/media\/cars\/[a-f0-9-]+\.(jpg|png|webp|avif)$/i.test(value) || /^\/api\/media\/[a-f0-9-]{36}$/i.test(value));
const imagesOf = row => { try { const images = JSON.parse(row.images_json || '[]'); return Array.isArray(images) ? images.filter(value => typeof value === 'string') : []; } catch { return []; } };
function present(row) { const { images_json, ...car } = row; const images = imagesOf(row); return { ...car, images: images.length ? images : (car.image ? [car.image] : []) }; }
function normalize(input) {
  const car = {};
  for (const key of fields) car[key] = typeof input?.[key] === 'string' ? input[key].trim() : input?.[key];
  car.brand = String(car.brand || '').slice(0, 80); car.model = String(car.model || '').slice(0, 120);
  car.fuel = String(car.fuel || '').slice(0, 40); car.gear = String(car.gear || 'Non specificato').slice(0, 40); car.category = String(car.category || 'Altro').slice(0, 40);
  car.description = String(car.description || '').slice(0, 2000); car.work_notes = String(car.work_notes || '').slice(0, 2000);
  car.price = Number(car.price); car.year = Number(car.year); car.km = Number(car.km);
  const requested = Array.isArray(input?.images) ? input.images : [];
  car.images = [...new Set(requested.filter(validPhoto))].slice(0, 20);
  if (!car.images.length && validPhoto(car.image)) car.images = [car.image];
  car.image = car.images[0] || '';
  if (!car.brand || !car.model || !Number.isInteger(car.price) || car.price < 0 || !Number.isInteger(car.year) || car.year < 1950 || car.year > 2100 || !Number.isInteger(car.km) || car.km < 0 || !car.fuel || !car.gear || !car.category || car.description.length > 2000 || car.work_notes.length > 2000) return null;
  return car;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  await ensureCarSchema(env.DB);
  const admin = await isAdmin(request, env);
  const { results } = await env.DB.prepare('SELECT id, brand, model, price, year, km, fuel, gear, category, image, images_json, description, work_notes, tag, status FROM cars WHERE status = ? OR ? = 1 ORDER BY created_at DESC').bind('published', admin ? 1 : 0).all();
  const cars = results.map(present);
  return json(admin ? cars : cars.map(({ work_notes, ...car }) => car));
}

export async function onRequestPost({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  let input; try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const car = normalize(input);
  if (!car) return json({ error: 'Controlla i dati obbligatori dell’annuncio.' }, 400);
  await ensureCarSchema(env.DB);
  if (!car.description) car.description = await makeCarCopy(env, car);
  car.id = crypto.randomUUID(); car.tag = 'RICONTROLLATA AUTOADRIANMOTORS'; car.status = input.status === 'draft' ? 'draft' : 'published';
  await env.DB.prepare('INSERT INTO cars (id, brand, model, price, year, km, fuel, gear, category, image, images_json, description, work_notes, tag, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(car.id, car.brand, car.model, car.price, car.year, car.km, car.fuel, car.gear, car.category, car.image, JSON.stringify(car.images), car.description, car.work_notes, car.tag, car.status).run();
  return json(car, 201);
}
