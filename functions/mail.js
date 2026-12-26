const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const isEmail = v => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v);
export const mailReady = env => Boolean(env.MAIL_URL && env.MAIL_SECRET);
const button = (text, href, main) => `<a href="${esc(href)}" style="display:inline-block;padding:14px 22px;margin:0 8px 8px 0;font:bold 14px Arial;color:#ffffff;text-decoration:none;background:${main ? '#e10600' : '#111114'};border:1px solid ${main ? '#e10600' : '#555555'}">${text}</a>`;

async function layout(env, text, view) {
  const { origin = '', lead = {}, kicker = 'LA TUA RICHIESTA', title = ['CIAO,', 'CI SIAMO.'], step, staff } = view;
  let s = {}, car;
  try { s = JSON.parse((await env.DB.prepare("SELECT data FROM site_settings WHERE id='main'").first())?.data || '{}'); } catch {}
  if (lead.car && lead.type !== 'vendo') {
    try { car = (await env.DB.prepare("SELECT * FROM cars WHERE status='published'").all()).results.find(c => lead.car.includes(`${c.brand} ${c.model}`) && lead.car.includes(String(c.year))); } catch {}
  }
  let hero = '', info = '';
  if (car) {
    let image = car.image; try { image = JSON.parse(car.images_json)[0] || image; } catch {}
    if (image && origin) hero = `<img src="${esc(new URL(image, origin).href)}" width="600" alt="${esc(car.brand + ' ' + car.model)}" style="display:block;width:100%;height:auto">`;
    info = `<table width="100%" style="margin-bottom:12px"><tr><td style="font:bold 21px Arial;color:#ffffff">${esc(car.brand)} ${esc(car.model)}<div style="font:13px Arial;color:#999999">${esc([car.year, car.km + ' km', car.fuel, car.gear].join(' · '))}</div></td><td align="right" style="font:italic bold 26px Arial;color:#ffffff;white-space:nowrap">${Number(car.price).toLocaleString('it-IT')} €</td></tr></table>`;
  }
  let body, buttons = '';
  if (staff) {
    body = '<table width="100%" cellspacing="0">' + [['CLIENTE', lead.name], ['TELEFONO', lead.phone], ['EMAIL', lead.email], ['PREFERISCE', { email: 'Email', whatsapp: 'WhatsApp', entrambi: 'Email o WhatsApp' }[lead.pref]], ['AUTO', lead.car], ['MESSAGGIO', lead.message]].filter(r => r[1]).map(([k, v]) => `<tr><td style="padding:12px 0;border-bottom:1px solid #2a2a30;font:12px Arial;color:#888888;width:105px">${k}</td><td style="padding:12px 0;border-bottom:1px solid #2a2a30;font:bold 15px Arial;color:#ffffff">${esc(v)}</td></tr>`).join('') + '</table><br>';
    if (origin) buttons += button('Apri il gestionale', origin + '/gestione.html', true);
    if (lead.phone) buttons += button('Chiama il cliente', 'tel:' + lead.phone.replace(/[^\d+]/g, ''));
  } else {
    body = info + `<div style="font:15px/1.7 Arial;color:#dddddd">${esc(text).replace(/\n/g, '<br>')}</div>`;
    if (step) body += '<table width="100%" cellspacing="6" style="margin:22px 0"><tr>' + ['01 Ricevuta', '02 In carico', '03 Appuntamento'].map((n, i) => `<td width="33%" style="border-top:3px solid ${i < step ? '#e10600' : '#333333'};padding-top:9px;font:bold 12px Arial;color:${i < step ? '#ffffff' : '#666666'}">${n}</td>`).join('') + '</tr></table>';
    else body += '<br>';
    if (origin && lead.token) buttons += button('Rispondi o prendi appuntamento', origin + '/cliente.html#' + lead.token, true);
    if (origin) buttons += button(car ? 'Vedi le auto' : 'Visita il sito', origin + '/#auto', !lead.token);
    if (s.whatsapp) buttons += button('Scrivici su WhatsApp', 'https://wa.me/' + String(s.whatsapp).replace(/\D/g, ''));
    if (s.phone) buttons += button('Chiama', 'tel:' + String(s.phone).replace(/[^\d+]/g, ''));
  }
  const foot = [s.company_name || 'AutoAdrianMotors', s.legal_address, s.phone, s.vat && 'P.IVA ' + s.vat].filter(Boolean).map(esc).join(' · ');
  const band = 'padding:22px 30px;background:#0b0b0d';
  return `<div style="max-width:600px;margin:auto;background:#111114"><div style="${band};font:italic bold 19px Arial;color:#ffffff;border-bottom:1px solid #222222">AUTOADRIAN<span style="color:#e10600">MOTORS</span></div><div style="${band}"><div style="font:bold 11px Arial;letter-spacing:3px;color:#e10600">${esc(kicker)}</div><div style="font:italic bold 38px/1.05 'Arial Narrow',Arial;color:#ffffff;margin-top:12px">${esc(title[0])}<br><span style="color:#e10600">${esc(title[1])}</span></div></div>${hero}<div style="padding:28px 30px;background:#111114">${body}${buttons}</div><div style="padding:20px 30px;background:#060607;font:12px/1.8 Arial;color:#888888">${foot}<br>${staff ? 'Avviso interno riservato ai gestori.' : 'Ricevi questa email perché hai inviato una richiesta dal nostro sito.'}</div></div>`;
}

export async function sendMail(env, to, subject, text, view = {}) {
  const html = await layout(env, text, view);
  const r = await fetch(env.MAIL_URL, { method: 'POST', body: JSON.stringify({ secret: env.MAIL_SECRET, to, subject, text, html }), signal: AbortSignal.timeout(10000) });
  const d = await r.json().catch(() => null);
  if (!d?.ok) console.error('Email non inviata', r.status);
  return Boolean(d?.ok);
}
