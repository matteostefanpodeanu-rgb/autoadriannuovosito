const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export async function page(url, env) {
  const o = url.origin;
  if (url.pathname === '/robots.txt') return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /gestione\nSitemap: ${o}/sitemap.xml\n`);
  if (url.pathname === '/sitemap.xml') {
    const { results } = await env.DB.prepare("SELECT id FROM cars WHERE status='published'").all();
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ['/', ...results.map(c => '/auto/' + encodeURIComponent(c.id))].map(p => `<url><loc>${o}${esc(p)}</loc></url>`).join('') + '</urlset>', { headers: { 'Content-Type': 'application/xml' } });
  }
  const c = await env.DB.prepare("SELECT * FROM cars WHERE id=? AND status='published'").bind(url.pathname.slice(6)).first();
  if (!c) return new Response('Auto non disponibile', { status: 404 });
  let imgs = []; try { imgs = JSON.parse(c.images_json); } catch {}
  if (!imgs.length && c.image) imgs = [c.image];
  const name = `${c.brand} ${c.model} ${c.year}`;
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Car', name, image: imgs.map(u => new URL(u, o).href), brand: { '@type': 'Brand', name: c.brand }, model: c.model, vehicleModelDate: String(c.year), mileageFromOdometer: { '@type': 'QuantitativeValue', value: c.km, unitCode: 'KMT' }, offers: { '@type': 'Offer', price: c.price, priceCurrency: 'EUR' } }).replace(/</g, '\\u003c');
  return new Response(`<!doctype html><html lang="it"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} usata | AutoAdrianMotors</title><meta name="description" content="${esc(`${name}, ${c.km} km, ${c.fuel}, € ${c.price}. ${c.description}`.slice(0, 155))}"><link rel="canonical" href="${o}${esc(url.pathname)}"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/restyle.css"><script type="application/ld+json">${ld}</script></head><body><main class="legal-page"><p><a href="/#auto">Tutte le auto</a></p><h1>${esc(name)}</h1><p>${esc(c.km)} km, ${esc(c.fuel)}, ${esc(c.gear)}. <b>€ ${Number(c.price).toLocaleString('it-IT')}</b></p>${imgs.map(u => `<img class="car-shot" src="${esc(u)}" alt="${esc(name)}" loading="lazy">`).join('')}<p>${esc(c.description)}</p><p><a href="/#contatti">Chiedi informazioni</a> · <a href="/privacy.html">Privacy e cookie</a></p></main></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; img-src 'self' https:; object-src 'none'; base-uri 'self'" } });
}
