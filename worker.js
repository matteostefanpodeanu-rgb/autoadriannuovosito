import * as session from './functions/api/session.js';
import * as cars from './functions/api/cars.js';
import * as carById from './functions/api/cars/[id].js';
import * as assist from './functions/api/assist.js';
import * as media from './functions/api/media.js';
import * as settings from './functions/api/settings.js';

import { lead, seo } from './functions/api/extra.js';
import { costs } from './functions/api/costs.js';
import { reply } from './functions/api/send.js';
import { area, agenda } from './functions/api/area.js';
import { page } from './functions/pages.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/sitemap.xml' || url.pathname === '/robots.txt') return page(url, env);
    if (url.pathname === '/api/lead' || url.pathname === '/api/seo') {
      if (url.pathname === '/api/seo' && request.method !== 'POST') return json({ error: 'Metodo non supportato.' }, 405);
      try { return await (url.pathname === '/api/lead' ? lead : seo)({ request, env, waitUntil: ctx && (p => ctx.waitUntil(p)) }); }
      catch (error) { console.error(error); return json({ error: 'Errore temporaneo del servizio.' }, 500); }
    }
    if (url.pathname === '/api/costs') {
      if (!['GET', 'PUT'].includes(request.method)) return json({ error: 'Metodo non supportato.' }, 405);
      try { return await costs({ request, env }); }
      catch (error) { console.error(error); return json({ error: 'Errore temporaneo del servizio.' }, 500); }
    }
    if (url.pathname === '/api/reply' && request.method === 'POST') {
      try { return await reply({ request, env }); }
      catch (error) { console.error(error); return json({ error: 'Invio non riuscito.' }, 500); }
    }
    if ((url.pathname === '/api/client' || url.pathname === '/api/agenda') && request.method === 'POST') {
      try { return await (url.pathname === '/api/client' ? area : agenda)({ request, env, waitUntil: ctx && (p => ctx.waitUntil(p)) }); }
      catch (error) { console.error(error); return json({ error: 'Errore temporaneo del servizio.' }, 500); }
    }
    let handlers;
    let params = {};

    if (url.pathname === '/api/session') handlers = session;
    else if (url.pathname === '/api/cars') handlers = cars;
    else if (url.pathname === '/api/assist') handlers = assist;
    else if (url.pathname === '/api/media') handlers = media;
    else if (url.pathname === '/api/settings') handlers = settings;
    else {
      const match = url.pathname.match(/^\/api\/cars\/([^/]+)$/);
      const photo = url.pathname.match(/^\/api\/media\/([a-f0-9-]+)$/i);
      if (photo) { handlers = media; params.id = photo[1]; }
      else if (match) {
        try { params.id = decodeURIComponent(match[1]); }
        catch { return json({ error: 'ID annuncio non valido.' }, 400); }
        handlers = carById;
      } else if (url.pathname.startsWith('/api/')) return json({ error: 'Endpoint non trovato.' }, 404);
      else return env.ASSETS.fetch(request);
    }

    const handler = handlers[`onRequest${request.method[0]}${request.method.slice(1).toLowerCase()}`];
    if (!handler) return json({ error: 'Metodo non supportato.' }, 405);
    try { return await handler({ request, env, params }); }
    catch (error) {
      console.error('API request failed', error);
      return json({ error: 'Errore temporaneo del servizio.' }, 500);
    }
  }
};

