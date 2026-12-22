import { isAdmin } from '../_shared/auth.js';
import { githubConfigured, mediaRelease } from '../_shared/github-media.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export async function onRequestPost({ request, env }) {
  if (!await isAdmin(request, env)) return json({ error: 'Accesso gestori richiesto.' }, 401);
  if (!githubConfigured(env)) return json({ error: 'Configura GITHUB_OWNER, GITHUB_REPO e il secret GITHUB_TOKEN sul Worker.' }, 503);
  let form; try { form = await request.formData(); } catch { return json({ error: 'Caricamento non valido.' }, 400); }
  const file = form.get('file');
  if (!(file instanceof File) || !file.size) return json({ error: 'Seleziona un file immagine.' }, 400);
  const allowed = new Map([['image/jpeg','jpg'],['image/png','png'],['image/webp','webp'],['image/avif','avif']]);
  const ext = allowed.get(file.type);
  if (!ext) return json({ error: 'Formato non supportato. Usa JPG, PNG, WebP o AVIF.' }, 415);
  if (file.size > 12 * 1024 * 1024) return json({ error: 'Ogni immagine deve essere inferiore a 12 MB.' }, 413);
  try {
    const release = await mediaRelease(env);
    const safeName = `${crypto.randomUUID()}.${ext}`;
    const uploadURL = release.upload_url.replace(/\{.*$/, '') + `?name=${encodeURIComponent(safeName)}`;
    const uploaded = await fetch(uploadURL, { method:'POST', headers:{...{Authorization:`Bearer ${env.GITHUB_TOKEN}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':file.type}}, body:await file.arrayBuffer() });
    const asset = await uploaded.json().catch(() => ({}));
    if (!uploaded.ok) return json({ error: asset.message || `GitHub non ha accettato la foto (${uploaded.status}).` }, 502);
    return json({ url:asset.browser_download_url, name:file.name, size:file.size }, 201);
  } catch (error) { return json({ error:error.message || 'Archivio GitHub non disponibile.' }, 502); }
<<<<<<< HEAD
}

=======
}

>>>>>>> 4b70bf8cc5d377ecf04e56c0f819e6e5084b03ae
