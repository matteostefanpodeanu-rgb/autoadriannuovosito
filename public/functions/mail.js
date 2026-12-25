const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const isEmail = v => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v);
export const mailReady = env => Boolean(env.MAIL_URL && env.MAIL_SECRET);
export async function sendMail(env, to, subject, text) {
  const html = `<div style="max-width:560px;margin:auto;font-family:Arial,sans-serif;border:1px solid #ddd;border-radius:12px;overflow:hidden"><div style="background:#0b0b0d;color:#fff;padding:20px 24px;font-size:20px;font-weight:bold;border-bottom:4px solid #e10600">AutoAdrian<span style="color:#e10600">Motors</span></div><div style="padding:24px;font-size:15px;line-height:1.6;color:#222">${esc(text).replace(/\n/g, '<br>')}</div></div>`;
  const r = await fetch(env.MAIL_URL, { method: 'POST', body: JSON.stringify({ secret: env.MAIL_SECRET, to, subject, text, html }), signal: AbortSignal.timeout(10000) });
  const d = await r.json().catch(() => null);
  if (!d?.ok) console.error('Email non inviata', r.status);
  return Boolean(d?.ok);
}
