import { isEmail, mailReady, sendMail } from './mail.js';
const post = (url, token, body) => fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) })
  .then(async r => { if (!r.ok) console.error('Avviso non inviato', r.status, await r.text()); });
const list = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
export async function notify(env, lead) {
  const jobs = [];
  if (!mailReady(env) && env.RESEND_API_KEY && env.NOTIFY_FROM && env.NOTIFY_EMAILS)
    jobs.push(post('https://api.resend.com/emails', env.RESEND_API_KEY, { from: env.NOTIFY_FROM, to: list(env.NOTIFY_EMAILS), subject: lead.type === 'vendo' ? 'Nuova auto in vendita' : 'Nuova richiesta dal sito', text: [lead.name, lead.contact, lead.car, lead.message].filter(Boolean).join('\n') }));
  if (env.WA_TOKEN && env.WA_PHONE_ID) {
    const send = (to, name, values) => post(`https://graph.facebook.com/${env.WA_API_VERSION || 'v25.0'}/${env.WA_PHONE_ID}/messages`, env.WA_TOKEN, { messaging_product: 'whatsapp', to, type: 'template', template: { name, language: { code: 'it' }, components: [{ type: 'body', parameters: values.map(v => ({ type: 'text', text: String(v || '-').replace(/\s+/g, ' ').slice(0, 300) })) }] } });
    const sell = lead.type === 'vendo', staff = sell ? env.WA_TEMPLATE_VENDO : env.WA_TEMPLATE_INFO;
    if (staff) for (const to of list(env.WA_TO)) jobs.push(send(to, staff, [lead.name, lead.contact, sell ? lead.message : lead.car, ...(sell ? [] : [lead.message])]));
    const digits = String(lead.phone || '').replace(/[\s.-]/g, '').replace(/^\+|^00/, '');
    const client = sell ? env.WA_CLIENTE_VENDO : env.WA_CLIENTE_INFO;
    if (lead.waOk && client && /^\d{9,13}$/.test(digits)) jobs.push(send(digits.startsWith('3') && digits.length <= 10 ? '39' + digits : digits, client, [lead.name]));
  }
  if (mailReady(env)) {
    for (const to of list(env.NOTIFY_EMAILS)) jobs.push(sendMail(env, to, lead.type === 'vendo' ? 'Nuova auto in vendita' : 'Nuova richiesta dal sito', [lead.name, lead.contact, lead.car, lead.message].filter(Boolean).join('\n'), { origin: lead.origin, lead, staff: true, kicker: 'AVVISO GESTORI', title: ['NUOVA', 'RICHIESTA.'] }));
    // testo fisso: nessun dato scritto dal visitatore
    if (lead.confirm && isEmail(lead.email)) jobs.push(sendMail(env, lead.email, 'Abbiamo ricevuto la tua richiesta', 'Ciao,\ngrazie per averci scritto. Abbiamo ricevuto la tua richiesta e ti ricontatteremo il prima possibile.\n\nAutoAdrianMotors', { origin: lead.origin, lead: { car: lead.car, type: lead.type, token: lead.token }, title: ['CIAO,', 'RICEVUTA.'], step: 1 }));
  }
  await Promise.allSettled(jobs);
}
