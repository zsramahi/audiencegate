import { kvs, WhereConditions } from '@forge/kvs';
import { route } from '@forge/api';
import { decide, matches, permit, resolve, sanitize, seal, type Audience, type Decision, type Policy, type Receipt, type Visibility } from '../core';
import { collect, type Caller } from './facts';

export interface Review {
  audience: Audience;
  decision: Decision;
}

export interface Order {
  site: string;
  key: string;
  draft: string;
  visibility: Visibility;
  acknowledged: boolean;
  fingerprint?: string;
  actor: string;
  channel: Receipt['channel'];
}

export type Outcome =
  | { posted: true; receipt: Receipt; review: Review }
  | { posted: false; reason: 'blocked' | 'unconfirmed' | 'changed' | 'failed' | 'mismatch'; detail: string; review: Review };

export async function policy(): Promise<Policy> {
  return sanitize(await kvs.get('policy'));
}

export async function review(reader: Caller, site: string, key: string, draft: string, visibility: Visibility): Promise<Review> {
  const facts = await collect(reader, site, key);
  const audience = resolve(facts, visibility);
  const context = { site, project: facts.project, knownorgs: facts.knownorgs.state === 'ok' ? facts.knownorgs.value : [] };
  if (facts.knownorgs.state !== 'ok' && visibility === 'public') {
    audience.gaps.push({ code: 'knownorgsunread', detail: `The organisation directory could not be read, so cross-customer name checks were skipped: ${facts.knownorgs.reason}`, blocking: false });
    if (audience.confidence === 'resolved') audience.confidence = 'bounded';
  }
  return { audience, decision: decide(draft, audience, context, await policy()) };
}

export async function publish(reader: Caller, writer: Caller, order: Order): Promise<Outcome> {
  const checked = await review(reader, order.site, order.key, order.draft, order.visibility);
  if (order.fingerprint && order.fingerprint !== checked.audience.fingerprint) {
    return { posted: false, reason: 'changed', detail: 'The audience changed since it was reviewed. Review the new audience before posting.', review: checked };
  }
  if (checked.decision.verdict === 'block') {
    return { posted: false, reason: 'blocked', detail: 'Policy blocks this reply.', review: checked };
  }
  if (!permit(checked.decision, order.acknowledged)) {
    return { posted: false, reason: 'unconfirmed', detail: 'This reply needs explicit confirmation of the listed warnings.', review: checked };
  }

  const response = await writer.requestJira(route`/rest/servicedeskapi/request/${order.key}/comment`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: order.draft, public: order.visibility === 'public' })
  });
  if (!response.ok) {
    return { posted: false, reason: 'failed', detail: `Jira rejected the comment with HTTP ${response.status}.`, review: checked };
  }
  const comment = await response.json();
  const wanted = order.visibility === 'public';
  if (comment.public !== wanted) {
    return { posted: false, reason: 'mismatch', detail: `Jira stored comment ${comment.id} with public=${comment.public}, expected ${wanted}. Check the comment immediately.`, review: checked };
  }

  const receipt = seal(
    { key: order.key, actor: order.actor, time: new Date().toISOString(), channel: order.channel, draft: order.draft, acknowledged: order.acknowledged, comment: String(comment.id) },
    checked.audience,
    checked.decision
  );
  await kvs.set(`receipt:${order.key}:${receipt.time}:${comment.id}`, receipt);
  return { posted: true, receipt, review: checked };
}

export async function receipts(key: string): Promise<Receipt[]> {
  const found = await kvs.query().where('key', WhereConditions.beginsWith(`receipt:${key}:`)).limit(50).getMany();
  return found.results.map((item) => item.value as Receipt).sort((a, b) => (a.time < b.time ? 1 : -1));
}

export async function save(input: unknown, actor: string): Promise<Policy> {
  const next = sanitize(input);
  await kvs.set('policy', next);
  await kvs.set('policymeta', { actor, time: new Date().toISOString() });
  return next;
}

export async function ledger(cursor?: string): Promise<{ items: Receipt[]; cursor?: string }> {
  let query = kvs.query().where('key', WhereConditions.beginsWith('receipt:')).limit(100);
  if (cursor) query = query.cursor(cursor);
  const found = await query.getMany();
  const items = found.results.map((item) => item.value as Receipt).sort((a, b) => (a.time < b.time ? 1 : -1));
  return { items, cursor: found.nextCursor };
}

export { matches };
