import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { verify, type Visibility } from '../core';
import { ledger, policy, publish, receipts, review, save } from '../jira/post';
import { site } from '../jira/site';
import { asuser, context as graph } from '../graph/context';

const resolver = new Resolver();

const visibility = (value: unknown): Visibility => (value === 'internal' ? 'internal' : 'public');

resolver.define('review', async ({ payload, context }) => {
  const key = context.extension.issue.key as string;
  return review(api.asUser(), await site(context.siteUrl), key, String(payload.draft ?? ''), visibility(payload.visibility));
});

resolver.define('publish', async ({ payload, context }) => {
  const key = context.extension.issue.key as string;
  return publish(api.asUser(), api.asUser(), {
    site: await site(context.siteUrl),
    key,
    draft: String(payload.draft ?? ''),
    visibility: visibility(payload.visibility),
    acknowledged: payload.acknowledged === true,
    fingerprint: typeof payload.fingerprint === 'string' ? payload.fingerprint : undefined,
    actor: context.accountId,
    channel: 'panel'
  });
});

resolver.define('receipts', async ({ context }) => {
  const list = await receipts(context.extension.issue.key as string);
  return list.map((receipt) => ({ receipt, valid: verify(receipt) }));
});

resolver.define('graph', async ({ context }) => graph(asuser, context.accountId, context.cloudId, String(context.extension.issue.id)));

async function admin(): Promise<boolean> {
  const response = await api.asUser().requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`, { headers: { Accept: 'application/json' } });
  if (!response.ok) return false;
  return (await response.json()).permissions?.ADMINISTER?.havePermission === true;
}

resolver.define('policy', async () => ({ policy: await policy(), admin: await admin() }));

resolver.define('save', async ({ payload, context }) => {
  if (!(await admin())) return { saved: false, detail: 'Only Jira administrators can change the policy.' };
  return { saved: true, policy: await save(payload.policy, context.accountId) };
});

resolver.define('ledger', async ({ payload }) => {
  if (!(await admin())) return { items: [], denied: true };
  const page = await ledger(typeof payload?.cursor === 'string' ? payload.cursor : undefined);
  return { cursor: page.cursor, items: page.items.map((receipt) => ({ receipt, valid: verify(receipt) })) };
});

export const handler = resolver.getDefinitions();
