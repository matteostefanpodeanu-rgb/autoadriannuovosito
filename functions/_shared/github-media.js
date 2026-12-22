const apiHeaders = env => ({ Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });
export function githubConfigured(env) { return Boolean(env.GITHUB_TOKEN && env.GITHUB_OWNER && env.GITHUB_REPO); }
export function repoPath(env) { return `https://api.github.com/repos/${encodeURIComponent(env.GITHUB_OWNER)}/${encodeURIComponent(env.GITHUB_REPO)}`; }
async function readResponse(response) { const data = await response.json().catch(() => ({})); return { response, data }; }
export async function mediaRelease(env) {
  const base = repoPath(env), tag = 'autoadrian-media', headers = apiHeaders(env);
  let { response, data } = await readResponse(await fetch(`${base}/releases/tags/${tag}`, { headers }));
  if (response.ok) return data;
  if (response.status !== 404) throw new Error(data.message || 'GitHub non ha restituito la release immagini.');
  const created = await readResponse(await fetch(`${base}/releases`, { method:'POST', headers:{...headers,'Content-Type':'application/json'}, body:JSON.stringify({tag_name:tag,target_commitish:env.GITHUB_BRANCH||'main',name:'AutoAdrian media',body:'Archivio immagini degli annunci AutoAdrian.'}) }));
  if (created.response.ok) return created.data;
  if (created.response.status === 422) {
    const retried = await readResponse(await fetch(`${base}/releases/tags/${tag}`, { headers }));
    if (retried.response.ok) return retried.data;
  }
  throw new Error(created.data.message || 'Impossibile inizializzare la release GitHub per le immagini.');
}
export async function deleteGitHubMedia(env, urls) {
  const targets = new Set(urls.filter(url => typeof url === 'string' && url.includes('/releases/download/autoadrian-media/')));
  if (!targets.size || !githubConfigured(env)) return;
  const release = await mediaRelease(env), base = repoPath(env), headers = apiHeaders(env);
  let page = 1, matches = [];
  while (true) {
    const { response, data } = await readResponse(await fetch(`${base}/releases/${release.id}/assets?per_page=100&page=${page}`, { headers }));
    if (!response.ok) throw new Error(data.message || 'Impossibile leggere le immagini GitHub.');
    matches.push(...data.filter(asset => targets.has(asset.browser_download_url)));
    if (data.length < 100) break;
    page++;
  }
  for (const asset of matches) {
    const { response, data } = await readResponse(await fetch(`${base}/releases/assets/${asset.id}`, { method:'DELETE', headers }));
    if (!response.ok && response.status !== 404) throw new Error(data.message || 'Impossibile eliminare una foto da GitHub.');
  }
<<<<<<< HEAD
}
=======
}
>>>>>>> 4b70bf8cc5d377ecf04e56c0f819e6e5084b03ae
