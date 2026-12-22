import { isAdmin } from '../_shared/auth.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const schema = {
  type: 'object', additionalProperties: false,
  properties: {
    brand: { type: 'string' }, model: { type: 'string' }, price: { type: 'integer' }, year: { type: 'integer' }, km: { type: 'integer' },
    fuel: { type: 'string', enum: ['Diesel', 'Benzina', 'Ibrida', 'Elettrica', 'GPL', 'Non specificato'] },
    gear: { type: 'string', enum: ['Automatico', 'Manuale', 'Non specificato'] },
    category: { type: 'string', enum: ['SUV', 'Berlina', 'Sportiva', 'Altro'] },
    description: { type: 'string' }
  },
  required: ['brand', 'model', 'price', 'year', 'km', 'fuel', 'gear', 'category', 'description']
};

export async function onRequestPost({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!env.AI) return json({ error: 'Workers AI non è collegato al progetto Cloudflare.' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const text = typeof input.description === 'string' ? input.description.trim().slice(0, 4000) : '';
  if (text.length < 10) return json({ error: 'Descrivi l’auto con qualche dettaglio in più.' }, 400);
  try {
    const result = await env.AI.run(env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: 'Sei l’assistente redazionale di AutoAdrian, concessionario italiano di auto usate ricontrollate e sistemate. Estrai solo informazioni esplicite nel testo. Non inventare prezzo, anno, chilometri o caratteristiche. Per dati numerici non presenti usa 0, per campi testuali mancanti usa Non specificato o stringa vuota. La descrizione deve essere italiana, breve, concreta e basata solo sul testo.' },
        { role: 'user', content: text }
      ],
      response_format: { type: 'json_schema', json_schema: schema },
      max_tokens: 500
    });
    if (!result?.response || typeof result.response !== 'object') return json({ error: 'L’assistente non ha restituito una bozza valida. Riprova o compila i campi a mano.' }, 502);
    return json(result.response);
  } catch {
    return json({ error: 'Servizio AI non disponibile in questo momento.' }, 502);
  }
}
