export interface Reply {
  status: number;
  body: any;
}

export interface Client {
  site: string;
  call(method: string, path: string, body?: unknown, headers?: Record<string, string>): Promise<Reply>;
}

export function connect(): Client {
  const site = (process.env.site ?? process.argv.find((item) => item.startsWith('--site='))?.slice(7) ?? '').replace(/\/$/, '');
  const email = process.env.FORGE_EMAIL;
  const token = process.env.FORGE_API_TOKEN;
  if (!site || !email || !token) throw new Error('Set site, FORGE_EMAIL and FORGE_API_TOKEN');
  const auth = `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`;
  return {
    site,
    async call(method, path, body, headers = {}) {
      const response = await fetch(`${site}${path}`, {
        method,
        headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const text = await response.text();
      let parsed: any = text;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {}
      return { status: response.status, body: parsed };
    }
  };
}
