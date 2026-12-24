import { isAdmin } from '../_shared/auth.js';

const json = (body, status = 200) => Response.json(body, { status, headers:{'Cache-Control':'no-store'} });
const maxBytes = 1500000;
const types = new Set(['image/jpeg','image/png','image/webp','image/avif']);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const schemas = new WeakMap();
function ensureMedia(db) {
  if (!schemas.has(db)) schemas.set(db, db.prepare('CREATE TABLE IF NOT EXISTS car_media (id TEXT PRIMARY KEY, mime TEXT NOT NULL, content BLOB NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)').run().catch(error => { schemas.delete(db); throw error; }));
  return schemas.get(db);
}
function matchesType(bytes, type) {
  const starts = values => values.every((value, index) => bytes[index] === value);
  const ascii = (start, end) => String.fromCharCode(...bytes.slice(start,end));
  if (type === 'image/jpeg') return starts([0xff,0xd8,0xff]);
  if (type === 'image/png') return starts([137,80,78,71,13,10,26,10]);
  if (type === 'image/webp') return ascii(0,4) === 'RIFF' && ascii(8,12) === 'WEBP';
  return ascii(4,8) === 'ftyp' && /avif|avis/.test(ascii(8,32));
}
export async function onRequestPost({request, env}) {
  if (!await isAdmin(request, env)) return json({error:'Accesso gestori richiesto.'}, 401);
  if (!env.DB) return json({error:'Database D1 non configurato.'}, 503);
  let form; try { form = await request.formData(); } catch { return json({error:'Caricamento non valido.'}, 400); }
  const file = form.get('file');
  if (!(file instanceof File) || !file.size || !types.has(file.type)) return json({error:'Seleziona una foto JPG, PNG, WebP o AVIF.'}, 400);
  if (file.size > maxBytes) return json({error:'La foto supera 1,5 MB. Riducila e riprova.'}, 413);
  const content = await file.arrayBuffer();
  if (!matchesType(new Uint8Array(content), file.type)) return json({error:'Il contenuto del file non corrisponde a un formato immagine valido.'}, 415);
  await ensureMedia(env.DB);
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO car_media (id,mime,content) VALUES (?,?,?)').bind(id,file.type,content).run();
  return json({url:'/api/media/' + id, name:file.name, size:file.size}, 201);
}
export async function onRequestGet({env, params}) {
  if (!env.DB || !uuid.test(params?.id || '')) return json({error:'Foto non trovata.'}, 404);
  await ensureMedia(env.DB);
  const row = await env.DB.prepare('SELECT mime,content FROM car_media WHERE id=?').bind(params.id).first();
  if (!row || !types.has(row.mime)) return json({error:'Foto non trovata.'}, 404);
  return new Response(new Uint8Array(row.content), {headers:{'Content-Type':row.mime,'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
}
export async function deleteStoredMedia(env, urls) {
  if (!env.DB) return;
  const ids = urls.filter(url => typeof url === 'string' && url.startsWith('/api/media/')).map(url => url.slice(11)).filter(id => uuid.test(id));
  if (!ids.length) return;
  await ensureMedia(env.DB);
  await env.DB.batch([...new Set(ids)].map(id => env.DB.prepare('DELETE FROM car_media WHERE id=?').bind(id)));
}
