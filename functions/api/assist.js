import { isAdmin } from '../_shared/auth.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const schema = {
  type: 'object', additionalProperties: false,
  properties: {
    brand: { type: 'string' }, model: { type: 'string' }, price: { type: 'integer' }, year: { type: 'integer' }, km: { type: 'integer' },
    fuel: { type: 'string', enum: ['Diesel', 'Benzina', 'Ibrida', 'Elettrica', 'GPL', 'Non specificato'] },
    gear: { type: 'string', enum: ['Automatico', 'Manuale', 'Non specificato'] },
    category: { type: 'string', enum: ['SUV', 'Berlina', 'Sportiva', 'Altro'] },
    description: { type: 'string' }, work_notes: { type: 'string' }
  },
  required: ['brand', 'model', 'price', 'year', 'km', 'fuel', 'gear', 'category', 'description', 'work_notes']
};
const siteSchema = {
  type: 'object', additionalProperties: false,
  properties: {
    hero_kicker: { type: 'string' }, hero_title: { type: 'string' }, hero_accent: { type: 'string' }, hero_description: { type: 'string' },
    about_title: { type: 'string' }, about_accent: { type: 'string' }, about_text: { type: 'string' }, about_point_1: { type: 'string' }, about_point_2: { type: 'string' }, about_point_3: { type: 'string' },
    contact_title: { type: 'string' }, contact_text: { type: 'string' }, seo_title: { type: 'string' }, seo_description: { type: 'string' }
  },
  required: ['hero_kicker','hero_title','hero_accent','hero_description','about_title','about_accent','about_text','about_point_1','about_point_2','about_point_3','contact_title','contact_text','seo_title','seo_description']
};

export async function onRequestPost({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!env.AI) return json({ error: 'Workers AI non è collegato al progetto Cloudflare.' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const mode = input.mode === 'site' ? 'site' : 'car';
  const text = typeof input.description === 'string' ? input.description.trim().slice(0, 4000) : '';
  if (text.length < 10) return json({ error: 'Aggiungi almeno qualche dettaglio prima di chiedere la bozza AI.' }, 400);
  const responseSchema = mode === 'site' ? siteSchema : schema;
  const systemPrompt = mode === 'site'
    ? 'Sei il direttore creativo e copywriter di AutoAdrian, concessionario italiano di auto usate ricontrollate e sistemate. Scrivi in italiano, con tono premium ma concreto. Usa solo affermazioni supportate dalle informazioni fornite. Non inventare anni di attività, recensioni, garanzie, prezzi, indirizzi o promesse. Restituisci testi brevi, chiari e adatti alla homepage, con SEO naturale.'
    : 'Sei l’assistente redazionale di AutoAdrian, concessionario italiano di auto usate ricontrollate e sistemate. Estrai solo informazioni esplicite nel testo. Non inventare prezzo, anno, chilometri o caratteristiche. Per dati numerici non presenti usa 0, per campi testuali mancanti usa Non specificato o stringa vuota. La descrizione pubblica e le note di verifica/lavori devono restare separate e basarsi solo sul testo fornito.';
  try {
    const result = await env.AI.run(env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text }
      ],
      response_format: { type: 'json_schema', json_schema: responseSchema },
      max_tokens: mode === 'site' ? 1000 : 500
    });
    if (!result?.response || typeof result.response !== 'object') return json({ error: 'L’assistente non ha restituito una bozza valida. Riprova o compila i campi a mano.' }, 502);
    return json(result.response);
  } catch {
    return json({ error: 'Servizio AI non disponibile in questo momento.' }, 502);
  }
}
