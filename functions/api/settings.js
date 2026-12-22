import { isAdmin } from '../_shared/auth.js';

const defaults = {
  nav_cars: 'Le auto', nav_about: 'Il nostro metodo', nav_contact: 'Contatti',
  hero_kicker: 'USATO SCELTO · CONTROLLATO · SISTEMATO',
  hero_title: 'Usate bene.', hero_accent: 'Scelte meglio.',
  hero_description: 'Auto usate, ricontrollate e sistemate con cura. Pronte per la tua prossima strada.',
  hero_image: '',
  hero_card_label: 'IN VETRINA', hero_card_title: 'Una nuova idea di movimento.', hero_card_link: 'SCOPRI LA SELEZIONE',
  hero_caption_left: '01 / 03', hero_caption_right: 'OGNI DETTAGLIO CONTA', hero_side_note: 'QUALITÀ CHE SI VEDE. SI SENTE. SI GUIDA.',
  inventory_kicker: 'AUTO USATE AUTOADRIAN', inventory_title: 'Trova la tua', inventory_accent: 'prossima.', inventory_link: 'TUTTE LE AUTO',
  manifesto_kicker: 'OLTRE IL VOLANTE', manifesto_image_caption: '01 — LA NOSTRA FILOSOFIA', manifesto_link: 'IL METODO AUTOADRIAN',
  about_title: 'Usate, ricontrollate,',
  about_accent: 'sistemate con cura.',
  about_text: 'Ogni auto viene ricontrollata e, quando serve, sistemata prima di entrare in vetrina. Ti raccontiamo con trasparenza il lavoro fatto, così sai cosa stai scegliendo.',
  about_point_1: 'Ricontrollata prima della vendita', about_point_2: 'Sistemata quando serve', about_point_3: 'Storia e condizioni spiegate',
<<<<<<< HEAD
  contact_kicker: 'PARLIAMONE, SENZA IMPEGNO', contact_title: 'La prossima auto', contact_text: 'Raccontaci cosa stai cercando. Ti aiutiamo a capire se abbiamo l’auto giusta per te.', contact_button: 'Continua su WhatsApp',
=======
  contact_kicker: 'IL PROSSIMO CAPITOLO INIZIA QUI', contact_title: 'Pronto a trovare la tua strada?', contact_text: 'Scrivici o vieni a trovarci.', contact_button: 'Esplora le auto',
>>>>>>> 4b70bf8cc5d377ecf04e56c0f819e6e5084b03ae
  phone: '', email: '', address: '', opening_hours: '', instagram: '',
  footer_text: 'Auto usate, ricontrollate, pronte a ripartire.',
  seo_title: 'AutoAdrian — Usate, ricontrollate, pronte a ripartire.',
  seo_description: 'Auto usate ricontrollate e sistemate con cura da AutoAdrian.',
  og_title: 'AutoAdrian — Usate, ricontrollate, pronte a ripartire.',
  og_description: 'Auto usate ricontrollate e sistemate con cura da AutoAdrian.',
  og_image: '',
  primary_color: '#c9342e'
};
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  const row = await env.DB.prepare('SELECT data FROM site_settings WHERE id = ?').bind('main').first();
  try { return json({ ...defaults, ...(row ? JSON.parse(row.data) : {}) }); }
  catch { return json(defaults); }
}

export async function onRequestPut({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const data = {};
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = typeof input?.[key] === 'string' ? input[key].trim() : fallback;
    if (['hero_image', 'og_image'].includes(key) && value && !/^https:\/\//i.test(value)) return json({ error: 'Le immagini devono usare un URL HTTPS.' }, 400);
    if (key === 'instagram' && value && !/^https:\/\//i.test(value)) return json({ error: 'Il link social deve usare HTTPS.' }, 400);
    if (key === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return json({ error: 'Indirizzo email non valido.' }, 400);
    if (key === 'primary_color' && !/^#[0-9a-f]{6}$/i.test(value)) return json({ error: 'Il colore va indicato nel formato esadecimale #RRGGBB.' }, 400);
    data[key] = value.slice(0, key.includes('description') || key.includes('text') ? 1000 : 300);
  }
  await env.DB.prepare('INSERT INTO site_settings (id, data, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET data=excluded.data, updated_at=CURRENT_TIMESTAMP').bind('main', JSON.stringify(data)).run();
  return json(data);
}

