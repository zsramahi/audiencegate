import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, unknown>();

vi.mock('@forge/kvs', () => ({
  kvs: {
    get: async (key: string) => store.get(key),
    set: async (key: string, value: unknown) => void store.set(key, value)
  },
  WhereConditions: { beginsWith: (value: string) => value }
}));

vi.mock('@forge/api', () => ({
  route: (parts: TemplateStringsArray, ...values: unknown[]) => ({ value: parts.reduce((text, part, index) => text + part + (index < values.length ? String(values[index]) : ''), '') })
}));

import { publish, review } from '../src/jira/post';
import { verify } from '../src/core';

interface World {
  participants: any[];
  members: any[];
  emails: boolean;
  stored?: boolean;
  status?: number;
  posts: any[];
}

const customer = (id: string, name: string, email: string) => ({ accountId: `qm:${id}`, displayName: name, emailAddress: email, active: true });

function world(change: Partial<World> = {}): World {
  return {
    participants: [customer('pat', 'Pat Moreno', 'pat@partner.example.com')],
    members: [customer('ada', 'Ada Reyes', 'ada@acme.example.com'), customer('ben', 'Ben Okoro', 'ben@acme.example.com')],
    emails: true,
    posts: [],
    ...change
  };
}

function caller(state: World) {
  const strip = (item: any) => (state.emails ? item : { ...item, emailAddress: '' });
  const reply = (status: number, body: unknown) => ({ status, ok: status >= 200 && status < 300, json: async () => body, text: async () => JSON.stringify(body) });
  const page = (values: unknown[]) => reply(200, { values, isLastPage: true });
  return {
    async requestJira(path: any, options?: any) {
      const url: string = path.value;
      if (options?.method === 'POST') {
        const body = JSON.parse(options.body);
        state.posts.push(body);
        return reply(state.status ?? 201, { id: '500', public: state.stored ?? body.public });
      }
      if (url.startsWith('/rest/api/3/field')) return reply(200, [{ id: 'customfield_10002', schema: { custom: 'com.atlassian.servicedesk:sd-customer-organizations' } }]);
      if (url.startsWith('/rest/api/3/issue/')) {
        return reply(200, { fields: { project: { key: 'SUP' }, reporter: strip(customer('ada', 'Ada Reyes', 'ada@acme.example.com')), security: null, customfield_10002: [{ id: 3, name: 'Acme Freight' }] } });
      }
      if (url.includes('/participant')) return page(state.participants.map(strip));
      if (url.includes('/organization/3/user')) return page(state.members.map(strip));
      if (url.startsWith('/rest/servicedeskapi/organization')) return page([{ id: '3', name: 'Acme Freight' }, { id: '4', name: 'Globex Logistics' }]);
      if (url.startsWith('/rest/api/3/user/permission/search')) return reply(200, [{ accountId: 'a1', displayName: 'Sam Agent', accountType: 'atlassian', active: true }, { accountId: 'b1', displayName: 'Bot', accountType: 'app', active: true }]);
      return reply(404, {});
    }
  };
}

const site = 'https://northwind.atlassian.net';
const order = (change: Record<string, unknown> = {}) => ({ site, key: 'SUP-7', draft: 'We are looking into it.', visibility: 'public' as const, acknowledged: true, actor: 'a1', channel: 'panel' as const, ...change });

beforeEach(() => store.clear());

describe('review', () => {
  it('resolves reporter, participants, organisation members and internal viewers', async () => {
    const { audience } = await review(caller(world()), site, 'SUP-7', 'Hello', 'public');
    expect(audience.external).toBe(3);
    expect(audience.internal).toBe(1);
    expect(audience.domains).toEqual(['acme.example.com', 'partner.example.com']);
  });

  it('reports hidden emails as a gap and never as a resolved audience', async () => {
    const { audience, decision } = await review(caller(world({ emails: false })), site, 'SUP-7', 'Hello', 'public');
    expect(audience.domains).toEqual([]);
    expect(audience.gaps.map((gap) => gap.code)).toContain('emailhidden');
    expect(audience.confidence).not.toBe('resolved');
    expect(decision.findings.map((finding) => finding.code)).toContain('unresolved');
    expect(decision.findings.map((finding) => finding.code)).not.toContain('unexpecteddomain');
  });
});

describe('publish', () => {
  it('posts, checks the stored visibility and saves a valid receipt without the draft text', async () => {
    const state = world();
    const client = caller(state);
    const checked = await review(client, site, 'SUP-7', 'We are looking into it.', 'public');
    const outcome = await publish(client, client, order({ fingerprint: checked.audience.fingerprint }));
    expect(outcome.posted).toBe(true);
    expect(state.posts).toEqual([{ body: 'We are looking into it.', public: true }]);
    const saved = [...store.values()][0] as any;
    expect(verify(saved)).toBe(true);
    expect(JSON.stringify(saved)).not.toContain('looking into it');
  });

  it('refuses when a participant was added after the review', async () => {
    const state = world();
    const client = caller(state);
    const checked = await review(client, site, 'SUP-7', 'We are looking into it.', 'public');
    state.participants.push(customer('gus', 'Gus Lindqvist', 'gus@globex.example.com'));
    const outcome = await publish(client, client, order({ fingerprint: checked.audience.fingerprint }));
    expect(outcome).toMatchObject({ posted: false, reason: 'changed' });
    expect(outcome.review.audience.external).toBe(4);
    expect(state.posts).toEqual([]);
    expect(store.size).toBe(0);
  });

  it('refuses when an organisation member was removed after the review', async () => {
    const state = world();
    const client = caller(state);
    const checked = await review(client, site, 'SUP-7', 'We are looking into it.', 'public');
    state.members.pop();
    const outcome = await publish(client, client, order({ fingerprint: checked.audience.fingerprint }));
    expect(outcome).toMatchObject({ posted: false, reason: 'changed' });
    expect(state.posts).toEqual([]);
  });

  it('refuses a fingerprint taken for the other visibility', async () => {
    const state = world();
    const client = caller(state);
    const checked = await review(client, site, 'SUP-7', 'Note', 'internal');
    const outcome = await publish(client, client, order({ draft: 'Note', fingerprint: checked.audience.fingerprint }));
    expect(outcome).toMatchObject({ posted: false, reason: 'changed' });
    expect(state.posts).toEqual([]);
  });

  it('never posts a blocked draft, even when acknowledged', async () => {
    const state = world();
    const client = caller(state);
    const outcome = await publish(client, client, order({ draft: 'Globex Logistics had the same fault.' }));
    expect(outcome).toMatchObject({ posted: false, reason: 'blocked' });
    expect(state.posts).toEqual([]);
  });

  it('requires acknowledgement for warnings', async () => {
    const state = world();
    const client = caller(state);
    const outcome = await publish(client, client, order({ acknowledged: false }));
    expect(outcome).toMatchObject({ posted: false, reason: 'unconfirmed' });
    expect(state.posts).toEqual([]);
  });

  it('applies the saved policy', async () => {
    store.set('policy', { levels: { unexpecteddomain: 'block' } });
    const state = world();
    const client = caller(state);
    const outcome = await publish(client, client, order());
    expect(outcome).toMatchObject({ posted: false, reason: 'blocked' });
  });

  it('writes no receipt when Jira rejects the comment or stores another visibility', async () => {
    const rejected = world({ status: 403 });
    expect(await publish(caller(rejected), caller(rejected), order())).toMatchObject({ posted: false, reason: 'failed' });
    const flipped = world({ stored: false });
    expect(await publish(caller(flipped), caller(flipped), order())).toMatchObject({ posted: false, reason: 'mismatch' });
    expect(store.size).toBe(0);
  });

  it('posts internal notes with public false and no external audience', async () => {
    const state = world();
    const client = caller(state);
    const outcome = await publish(client, client, order({ visibility: 'internal', draft: 'Root cause is the cache tier.', acknowledged: false }));
    expect(outcome.posted).toBe(true);
    expect(state.posts[0].public).toBe(false);
    expect(outcome.review.audience.external).toBe(0);
  });
});
