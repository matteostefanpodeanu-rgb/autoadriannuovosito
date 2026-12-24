import { isAdmin } from '../_shared/auth.js';
import { makeCarCopy } from '../_shared/car-copy.js';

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
    nav_cars: { type: 'string' }, nav_about: { type: 'string' }, nav_contact: { type: 'string' },
    hero_kicker: { type: 'string' }, hero_title: { type: 'string' }, hero_accent: { type: 'string' }, hero_description: { type: 'string' }, hero_card_label: { type: 'string' }, hero_card_title: { type: 'string' }, hero_card_link: { type: 'string' }, hero_caption_left: { type: 'string' }, hero_caption_right: { type: 'string' }, hero_side_note: { type: 'string' },
    inventory_kicker: { type: 'string' }, inventory_title: { type: 'string' }, inventory_accent: { type: 'string' }, inventory_link: { type: 'string' }, manifesto_kicker: { type: 'string' }, manifesto_image_caption: { type: 'string' }, manifesto_link: { type: 'string' },
    about_title: { type: 'string' }, about_accent: { type: 'string' }, about_text: { type: 'string' }, about_point_1: { type: 'string' }, about_point_2: { type: 'string' }, about_point_3: { type: 'string' },
    contact_kicker: { type: 'string' }, contact_title: { type: 'string' }, contact_text: { type: 'string' }, contact_button: { type: 'string' }, footer_text: { type: 'string' }, seo_title: { type: 'string' }, seo_description: { type: 'string' }, og_title: { type: 'string' }, og_description: { type: 'string' }
  },
  required: ['nav_cars','nav_about','nav_contact','hero_kicker','hero_title','hero_accent','hero_description','hero_card_label','hero_card_title','hero_card_link','hero_caption_left','hero_caption_right','hero_side_note','inventory_kicker','inventory_title','inventory_accent','inventory_link','manifesto_kicker','manifesto_image_caption','manifesto_link','about_title','about_accent','about_text','about_point_1','about_point_2','about_point_3','contact_kicker','contact_title','contact_text','contact_button','footer_text','seo_title','seo_description','og_title','og_description']
};
const seoSchema = {
  type: 'object', additionalProperties: false,
  properties: { seo_title: { type: 'string' }, seo_description: { type: 'string' }, og_title: { type: 'string' }, og_description: { type: 'string' }, keywords: { type: 'array', items: { type: 'string' } }, improvements: { type: 'array', items: { type: 'string' } } },
  required: ['seo_title','seo_description','og_title','og_description','keywords','improvements']
};
const visualTextSchema = {
  type:'object', additionalProperties:false, properties:{text:{type:'string'}}, required:['text']
};
const visualStyleSchema = {
  type:'object', additionalProperties:false,
  properties:{
    color:{type:'string'}, background:{type:'string'}, scale:{type:'number'}, opacity:{type:'number'},
    motion:{type:'string',enum:['default','none','fade','rise','cinema']},
    brightness:{type:'number'}, saturation:{type:'number'}, contrast:{type:'number'},
    sceneSeconds:{type:'number'}, cameraZoom:{type:'number'}
  },
  required:['color','background','scale','opacity','motion','brightness','saturation','contrast','sceneSeconds','cameraZoom']
};

export async function onRequestPost({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  if (input?.mode === 'car-copy') {
    const raw = input.car || {};
    const car = Object.fromEntries(['brand','model','fuel','gear','category','work_notes'].map(key => [key, typeof raw[key] === 'string' ? raw[key].trim().slice(0, key === 'work_notes' ? 2000 : 120) : '']));
    for (const key of ['price','year','km']) car[key] = Number(raw[key]);
    if (!car.brand || !car.model || !car.fuel || !Number.isInteger(car.price) || car.price < 0 || !Number.isInteger(car.year) || car.year < 1950 || car.year > 2100 || !Number.isInteger(car.km) || car.km < 0) return json({ error:'Completa marca, modello, anno, alimentazione, prezzo e km.' }, 400);
    return json({ description:await makeCarCopy(env, car) });
  }
  if (!env.AI) return json({ error: 'Workers AI non è collegato al progetto Cloudflare.' }, 503);
  const allowedModes = ['car', 'site', 'seo', 'optimize-car', 'visual-text', 'visual-style'];
  const mode = allowedModes.includes(input.mode) ? input.mode : 'car';
  const text = typeof input.description === 'string' ? input.description.trim().slice(0, 4000) : '';
  if (text.length < 10) return json({ error: 'Aggiungi almeno qualche dettaglio prima di chiedere la bozza AI.' }, 400);
  const responseSchema = mode === 'visual-text' ? visualTextSchema : mode === 'visual-style' ? visualStyleSchema : mode === 'site' ? siteSchema : mode === 'seo' ? seoSchema : schema;
  const systemPrompt = mode === 'visual-text'
    ? 'Sei il copywriter italiano di AutoAdrianMotors, concessionario di auto usate ricontrollate. Riscrivi il singolo testo fornito seguendo la richiesta. Mantieni il significato e la lunghezza adatta a una pagina web. Non inventare dati, garanzie o promesse. Restituisci solo il testo nel campo richiesto.'
    : mode === 'visual-style'
      ? 'Sei il direttore creativo di AutoAdrianMotors. Suggerisci uno stile cinematografico leggibile per il livello indicato, con colori esadecimali e movimento coerente. Usa scale da 0.6 a 2, opacità da 0.1 a 1, luminosità da 0.5 a 1.5, saturazione da 0 a 2, contrasto da 0.6 a 1.6, durata da 4 a 20 secondi e zoom da 1.02 a 1.2. Restituisci tutti i campi richiesti.'
      : mode === 'site'
    ? 'Sei il direttore creativo e copywriter di AutoAdrianMotors, concessionario italiano di auto usate ricontrollate e sistemate. Migliora i contenuti correnti della vetrina in base alla richiesta del gestore. Mantieni i dati attuali che non devono cambiare. Scrivi in italiano, con tono premium ma concreto. Non inventare anni di attività, recensioni, garanzie, prezzi, indirizzi o promesse. Restituisci contenuti brevi e coerenti per tutte le sezioni, con SEO naturale.'
    : mode === 'seo'
      ? 'Sei un consulente SEO locale per AutoAdrianMotors, concessionario di auto usate ricontrollate e sistemate. Genera titolo e descrizioni SEO naturali, concise e utili. Usa i contatti e la località solo se forniti. Non inventare città, recensioni, garanzie o numeri. Elenca parole chiave e suggerimenti come proposte, senza promettere posizionamenti.'
      : mode === 'optimize-car'
        ? 'Sei l’editor degli annunci AutoAdrianMotors. Migliora l’annuncio esistente rispettando i dati forniti e la richiesta. Mantieni i dati tecnici e il prezzo se non viene chiesto esplicitamente di cambiarli. Non inventare dotazioni, interventi, condizioni o specifiche. Se manca un dato numerico usa 0; per alimentazione, cambio o categoria usa Non specificato o Altro.'
        : 'Sei l’assistente redazionale di AutoAdrianMotors, concessionario italiano di auto usate ricontrollate e sistemate. Estrai solo informazioni esplicite nel testo. Non inventare prezzo, anno, chilometri o caratteristiche. Per dati numerici non presenti usa 0, per campi testuali mancanti usa Non specificato o stringa vuota. La descrizione pubblica e le note di verifica/lavori devono restare separate e basarsi solo sul testo fornito.';
  let userContent = text;
  if (mode === 'site' && input.current && typeof input.current === 'object') userContent = `Richiesta: ${text}\n\nContenuti correnti da migliorare e preservare quando non è richiesta una modifica:\n${JSON.stringify(input.current).slice(0, 9000)}`;
  if (mode === 'seo' && input.current && typeof input.current === 'object') userContent = `Richiesta SEO: ${text}\n\nSito e dati aziendali correnti:\n${JSON.stringify(input.current).slice(0, 5000)}`;
  if (mode === 'optimize-car' && input.car && typeof input.car === 'object') userContent = `Richiesta del gestore: ${text}\n\nDati attuali dell’annuncio da rispettare:\n${JSON.stringify(input.car).slice(0, 3000)}`;
  try {
    const result = await env.AI.run(env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      response_format: { type: 'json_schema', json_schema: responseSchema },
      max_tokens: mode === 'site' ? 1800 : mode === 'seo' ? 700 : 800
    });
    if (!result?.response || typeof result.response !== 'object') return json({ error: 'L’assistente non ha restituito una bozza valida. Riprova o compila i campi a mano.' }, 502);
    return json(result.response);
  } catch {
    return json({ error: 'Servizio AI non disponibile in questo momento.' }, 502);
  }
}
