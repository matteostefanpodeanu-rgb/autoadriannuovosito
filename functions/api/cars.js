import { isAdmin } from '../_shared/auth.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fields = ['brand', 'model', 'price', 'year', 'km', 'fuel', 'gear', 'category', 'image', 'description'];

function normalize(input) {
  const car = {};
  for (const key of fields) car[key] = typeof input?.[key] === 'string' ? input[key].trim() : input?.[key];
  car.brand = String(car.brand || '').slice(0, 80);
  car.model = String(car.model || '').slice(0, 120);
  car.fuel = String(car.fuel || '').slice(0, 40);
  car.gear = String(car.gear || '').slice(0, 40);
  car.category = String(car.category || '').slice(0, 40);
  car.image = String(car.image || '').slice(0, 1500);
  car.description = String(car.description || '').slice(0, 2000);
  car.price = Number(car.price); car.year = Number(car.year); car.km = Number(car.km);
  if (!car.brand || !car.model || !Number.isInteger(car.price) || car.price < 0 || !Number.isInteger(car.year) || car.year < 1950 || car.year > 2100 || !Number.isInteger(car.km) || car.km < 0 || !car.fuel || !car.gear || !car.category) return null;
  if (car.image && !/^https:\/\//i.test(car.image)) return null;
  return car;
}

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  const { results } = await env.DB.prepare('SELECT id, brand, model, price, year, km, fuel, gear, category, image, description, tag FROM cars WHERE status = ? ORDER BY created_at DESC').bind('published').all();
  return json(results);
}

export async function onRequestPost({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const car = normalize(input);
  if (!car) return json({ error: 'Controlla i campi obbligatori e l’URL della foto (deve iniziare con https://).' }, 400);
  car.id = crypto.randomUUID();
  car.tag = 'RICONTROLLATA AUTOADRIAN';
  await env.DB.prepare('INSERT INTO cars (id, brand, model, price, year, km, fuel, gear, category, image, description, tag, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(car.id, car.brand, car.model, car.price, car.year, car.km, car.fuel, car.gear, car.category, car.image, car.description, car.tag, 'published').run();
  return json(car, 201);
}
