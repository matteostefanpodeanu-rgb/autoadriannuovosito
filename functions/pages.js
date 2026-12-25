const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export async function page(url, env) {
  const o = url.origin;
  if (url.pathname === '/robots.txt') return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /gestione\nSitemap: ${o}/sitemap.xml\n`);
  if (url.pathname === '/sitemap.xml') {
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ['/', '/privacy.html'].map(p => `<url><loc>${o}${esc(p)}</loc></url>`).join('') + '</urlset>', { headers: { 'Content-Type': 'application/xml' } });
  }
  return new Response('Pagina non trovata', { status: 404 });
}
