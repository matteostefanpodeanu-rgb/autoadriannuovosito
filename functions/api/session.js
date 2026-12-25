import { cookieHeader, isAdmin, makeSession, sameSecret, sessionCookieName, sessionTtl } from '../_shared/auth.js';

const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

export async function onRequestGet({ request, env }) {
  return json({ authenticated: await isAdmin(request, env), configured: Boolean(env.ADMIN_PASSWORD && env.ADMIN_SESSION_SECRET) });
}

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) return json({ error: 'Configurazione admin non completata su Cloudflare.' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Richiesta non valida.' }, 400); }
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length > 512 || !(await Promise.all([env.ADMIN_PASSWORD, env.ADMIN_PASSWORD_2, env.ADMIN_PASSWORD_3].filter(Boolean).map(p => sameSecret(password, p)))).some(Boolean)) return json({ error: 'Password non corretta.' }, 401);
  return json({ authenticated: true }, 200, { 'Set-Cookie': cookieHeader(request, await makeSession(env.ADMIN_SESSION_SECRET), sessionTtl) });
}

export async function onRequestDelete({ request }) {
  return json({ authenticated: false }, 200, { 'Set-Cookie': cookieHeader(request, '', 0).replace(`${sessionCookieName}=`, `${sessionCookieName}=`) });
}
