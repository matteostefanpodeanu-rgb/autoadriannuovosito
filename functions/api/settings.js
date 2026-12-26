import { isAdmin } from '../_shared/auth.js';
import { sanitizeVisualLayout } from '../_shared/visual-layout.js';

const defaults = {
  nav_cars: 'Le auto', nav_about: 'Il nostro metodo', nav_contact: 'Contatti',
  hero_kicker: 'USATO SCELTO · CONTROLLATO · SISTEMATO',
  hero_title: 'Usate bene.', hero_accent: 'Scelte meglio.',
  hero_description: 'Auto usate, ricontrollate e sistemate con cura. Pronte per la tua prossima strada.',
  hero_image: '',
  hero_card_label: 'IN VETRINA', hero_card_title: 'Una nuova idea di movimento.', hero_card_link: 'SCOPRI LA SELEZIONE',
  hero_caption_left: '01 / 03', hero_caption_right: 'OGNI DETTAGLIO CONTA', hero_side_note: 'QUALITÀ CHE SI VEDE. SI SENTE. SI GUIDA.',
  inventory_kicker: 'AUTO USATE AUTOADRIANMOTORS', inventory_title: 'Trova la tua', inventory_accent: 'prossima.', inventory_link: 'TUTTE LE AUTO',
  manifesto_kicker: 'OLTRE IL VOLANTE', manifesto_image_caption: '01 — LA NOSTRA FILOSOFIA', manifesto_link: 'IL METODO AUTOADRIANMOTORS',
  about_title: 'Usate, ricontrollate,',
  about_accent: 'sistemate con cura.',
  about_text: 'Ogni auto viene ricontrollata e, quando serve, sistemata prima di entrare in vetrina. Ti raccontiamo con trasparenza il lavoro fatto, così sai cosa stai scegliendo.',
  about_point_1: 'Ricontrollata prima della vendita', about_point_2: 'Sistemata quando serve', about_point_3: 'Storia e condizioni spiegate',
  contact_kicker: 'PARLIAMONE, SENZA IMPEGNO', contact_title: 'La prossima auto', contact_text: 'Raccontaci cosa stai cercando. Ti aiutiamo a capire se abbiamo l’auto giusta per te.', contact_button: 'Continua su WhatsApp',
  phone: '', email: '', address: '', opening_hours: '', instagram: '', facebook: '', tiktok: '', youtube: '',
  footer_text: 'Auto usate, ricontrollate, pronte a ripartire.',
  seo_title: 'AutoAdrianMotors — Usate, ricontrollate, pronte a ripartire.',
  seo_description: 'Auto usate ricontrollate e sistemate con cura da AutoAdrianMotors.',
  og_title: 'AutoAdrianMotors — Usate, ricontrollate, pronte a ripartire.',
  og_description: 'Auto usate ricontrollate e sistemate con cura da AutoAdrianMotors.',
  og_image: '',
  company_name: '',
  vat: '',
  legal_address: '',
  rea: '',
  pec: '',
  ga_id: '',
  ads_id: '',
  meta_pixel: '',
  appt_days: '', appt_hours: '', font: '', animations: '', section_order: '',
  primary_color: '#c9342e'
};
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const renameBrand = text => typeof text === 'string' ? text.replace(/AutoAdrian(?!Motors)/g, 'AutoAdrianMotors').replace(/AUTOADRIAN(?!MOTORS)/g, 'AUTOADRIANMOTORS') : text;
function updateBrand(data) {
  const result = {...data};
  for (const key of Object.keys(defaults)) {
    if (!['phone','email','address','opening_hours','instagram','facebook','tiktok','youtube','hero_image','og_image','primary_color'].includes(key)) result[key] = renameBrand(result[key]);
  }
  if (result.visual_layout && typeof result.visual_layout === 'object') {
    result.visual_layout = Object.fromEntries(Object.entries(result.visual_layout).map(([key, value]) => [
      key, value && !Array.isArray(value) && typeof value === 'object' && typeof value.text === 'string'
        ? {...value, text:renameBrand(value.text)} : value
    ]));
  }
  return result;
}

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  const row = await env.DB.prepare('SELECT data FROM site_settings WHERE id = ?').bind('main').first();
  try { return json(updateBrand({ ...defaults, ...(row ? JSON.parse(row.data) : {}) })); }
  catch { return json(defaults); }
}

export async function onRequestPut({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!env.DB) return json({ error: 'Database D1 non configurato.' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const data = {};
  const stored = await env.DB.prepare("SELECT data FROM site_settings WHERE id = 'main'").first();
  let previous = {}; try { previous = JSON.parse(stored?.data || '{}'); } catch {}
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = typeof input?.[key] === 'string' ? input[key].trim() : previous[key] ?? fallback;
    if (['hero_image', 'og_image'].includes(key) && value && !/^https:\/\//i.test(value)) return json({ error: 'Le immagini devono usare un URL HTTPS.' }, 400);
    if (['instagram','facebook','tiktok','youtube'].includes(key) && value) {
      try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
      } catch { return json({ error: 'I link social devono essere URL HTTPS validi.' }, 400); }
    }
    if (key === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return json({ error: 'Indirizzo email non valido.' }, 400);
    if (key === 'primary_color' && !/^#[0-9a-f]{6}$/i.test(value)) return json({ error: 'Il colore va indicato nel formato esadecimale #RRGGBB.' }, 400);
    data[key] = value.slice(0, key.includes('description') || key.includes('text') ? 1000 : 300);
  }
  data.visual_layout = sanitizeVisualLayout(input?.visual_layout);
  const updated = updateBrand(data);
  await env.DB.prepare('INSERT INTO site_settings (id, data, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET data=excluded.data, updated_at=CURRENT_TIMESTAMP').bind('main', JSON.stringify(updated)).run();
  return json(updated);
}

