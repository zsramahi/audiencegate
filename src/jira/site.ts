import api, { route } from '@forge/api';

let cached: string | undefined;

export async function site(hint?: string): Promise<string> {
  if (hint) {
    try {
      return new URL(hint).origin;
    } catch {}
  }
  if (cached) return cached;
  const response = await api.asApp().requestJira(route`/rest/api/3/serverInfo`, { headers: { Accept: 'application/json' } });
  cached = response.ok ? String((await response.json()).baseUrl).replace(/\/$/, '') : '';
  return cached;
}
