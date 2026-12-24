import { isAdmin } from '../../_shared/auth.js';
import { deleteGitHubMedia } from '../../_shared/github-media.js';
import { ensureCarSchema } from '../../_shared/car-schema.js';
import { makeCarCopy } from '../../_shared/car-copy.js';
import { deleteStoredMedia } from '../media.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const keys = ['brand', 'model', 'price', 'year', 'km', 'fuel', 'gear', 'category', 'description', 'work_notes'];
function parseImages(row) { try { const values = JSON.parse(row?.images_json || '[]'); return Array.isArray(values) ? values : []; } catch { return row?.image ? [row.image] : []; } }
async function removeUnusedMedia(env, candidates, excludeId) {
  if (!candidates.length) return;
  const { results = [] } = await env.DB.prepare('SELECT id, image, images_json FROM cars WHERE id != ?').bind(excludeId || '').all();
  const referenced = new Set(results.flatMap(row => parseImages(row).concat(row.image || '')).filter(Boolean));
  const unused = [...new Set(candidates.filter(url => url && !referenced.has(url)))];
  try { await deleteStoredMedia(env, unused); }
  catch (error) { console.error('Stored media cleanup failed', error); }
  try { await deleteGitHubMedia(env, unused); }
  catch (error) { console.error('Media cleanup failed after database update', error); }
}
function normalize(input) {
  const car = Object.fromEntries(keys.map(key => [key, input?.[key]]));
  for (const key of ['brand', 'model', 'fuel', 'gear', 'category', 'description', 'work_notes']) car[key] = typeof car[key] === 'string' ? car[key].trim() : '';
  car.gear ||= 'Non specificato'; car.category ||= 'Altro';
  car.price = Number(car.price); car.year = Number(car.year); car.km = Number(car.km);
  const requested = Array.isArray(input?.images) ? input.images : [];
  const validPhoto = value => typeof value === 'string' && value.length <= 1500 && (/^https:\/\//i.test(value) || /^\/media\/cars\/[a-f0-9-]+\.(jpg|png|webp|avif)$/i.test(value) || /^\/api\/media\/[a-f0-9-]{36}$/i.test(value));
  car.images = [...new Set(requested.filter(validPhoto))].slice(0, 20);
  if (!car.images.length && typeof input?.image === 'string' && input.image) car.images = [input.image];
  if (car.images.some(value => !validPhoto(value))) return null;
  car.image = car.images[0] || '';
  if (!car.brand || !car.model || !Number.isInteger(car.price) || car.price < 0 || !Number.isInteger(car.year) || car.year < 1950 || car.year > 2100 || !Number.isInteger(car.km) || car.km < 0 || !car.fuel || !car.gear || !car.category || car.description.length > 2000 || car.work_notes.length > 2000) return null;
  return car;
}

export async function onRequestPatch({ request, env, params }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  let input; try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const car = normalize(input);
  if (!car) return json({ error: 'Controlla i dati obbligatori dell’annuncio e le foto.' }, 400);
  await ensureCarSchema(env.DB);
  const previous = await env.DB.prepare('SELECT id, image, images_json FROM cars WHERE id=?').bind(params.id).first();
  if (!previous) return json({ error: 'Annuncio non trovato.' }, 404);
  if (!car.description) car.description = await makeCarCopy(env, car);
  car.status = input.status === 'draft' ? 'draft' : 'published';
  const result = await env.DB.prepare("UPDATE cars SET brand=?, model=?, price=?, year=?, km=?, fuel=?, gear=?, category=?, image=?, images_json=?, description=?, work_notes=?, status=?, tag='RICONTROLLATA AUTOADRIANMOTORS', updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(car.brand, car.model, car.price, car.year, car.km, car.fuel, car.gear, car.category, car.image, JSON.stringify(car.images), car.description, car.work_notes, car.status, params.id).run();
  if (result.meta.changes) await removeUnusedMedia(env, parseImages(previous).concat(previous.image || '').filter(url => !car.images.includes(url)), params.id);
  return result.meta.changes ? json({ ...car, id: params.id, tag: 'RICONTROLLATA AUTOADRIANMOTORS' }) : json({ error: 'Annuncio non trovato.' }, 404);
}

export async function onRequestDelete({ request, env, params }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  await ensureCarSchema(env.DB);
  const previous = await env.DB.prepare('SELECT id, image, images_json FROM cars WHERE id=?').bind(params.id).first();
  if (!previous) return json({ error: 'Annuncio non trovato.' }, 404);
  const result = await env.DB.prepare('DELETE FROM cars WHERE id=?').bind(params.id).run();
  if (result.meta.changes) await removeUnusedMedia(env, parseImages(previous).concat(previous.image || ''), params.id);
  return result.meta.changes ? json({ deleted: true }) : json({ error: 'Annuncio non trovato.' }, 404);
}
