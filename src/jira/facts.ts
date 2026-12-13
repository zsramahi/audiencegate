import { route, type Route } from '@forge/api';
import type { Facts, Org, Person, Read } from '../core';

export interface Caller {
  requestJira(path: Route, options?: any): Promise<{ status: number; ok: boolean; json(): Promise<any>; text(): Promise<string> }>;
}

const size = 50;
const pages = 10;
const headers = { Accept: 'application/json' };

function fail(status: number): { state: 'denied' | 'error'; reason: string } {
  return { state: status === 401 || status === 403 ? 'denied' : 'error', reason: `HTTP ${status}` };
}

function person(raw: any): Person {
  const id = String(raw.accountId ?? '');
  const type = raw.accountType as string | undefined;
  const kind = type === 'atlassian' ? 'atlassian' : type === 'app' ? 'app' : type === 'customer' || id.startsWith('qm:') ? 'customer' : 'unknown';
  return { id, name: raw.displayName ?? id, email: raw.emailAddress || undefined, kind, active: raw.active };
}

async function paged(caller: Caller, build: (start: number) => Route): Promise<Read<any[]>> {
  const values: any[] = [];
  for (let page = 0; page < pages; page++) {
    const response = await caller.requestJira(build(page * size), { headers });
    if (!response.ok) return fail(response.status);
    const body = await response.json();
    values.push(...(body.values ?? []));
    if (body.isLastPage !== false) return { state: 'ok', value: values, complete: true };
  }
  return { state: 'ok', value: values, complete: false };
}

async function people(caller: Caller, build: (start: number) => Route): Promise<Read<Person[]>> {
  const read = await paged(caller, build);
  return read.state === 'ok' ? { ...read, value: read.value.map(person) } : read;
}

async function viewers(caller: Caller, key: string): Promise<Read<Person[]>> {
  const values: Person[] = [];
  for (let page = 0; page < pages; page++) {
    const response = await caller.requestJira(route`/rest/api/3/user/permission/search?permissions=BROWSE_PROJECTS&issueKey=${key}&startAt=${page * size}&maxResults=${size}`, { headers });
    if (!response.ok) return fail(response.status);
    const body = await response.json();
    values.push(...body.map(person).filter((item: Person) => item.kind === 'atlassian' && item.active !== false));
    if (body.length < size) return { state: 'ok', value: values, complete: true };
  }
  return { state: 'ok', value: values, complete: false };
}

let fields: { orgs?: string } | undefined;

async function orgfield(caller: Caller): Promise<string | undefined> {
  if (fields) return fields.orgs;
  const response = await caller.requestJira(route`/rest/api/3/field`, { headers });
  if (!response.ok) return undefined;
  const list = await response.json();
  fields = { orgs: list.find((item: any) => item.schema?.custom === 'com.atlassian.servicedesk:sd-customer-organizations')?.id };
  return fields.orgs;
}

export async function collect(caller: Caller, site: string, key: string): Promise<Facts> {
  const field = await orgfield(caller);
  const wanted = ['reporter', 'security', 'project', field].filter(Boolean).join(',');
  const response = await caller.requestJira(route`/rest/api/3/issue/${key}?fields=${wanted}`, { headers });
  let reporter: Facts['reporter'];
  let security: Facts['security'];
  let linked: Read<{ id: string; name: string }[]>;
  let project = key.split('-')[0];

  if (response.ok) {
    const issue = await response.json();
    project = issue.fields.project?.key ?? project;
    reporter = issue.fields.reporter ? { state: 'ok', value: person(issue.fields.reporter), complete: true } : { state: 'error', reason: 'The request has no reporter' };
    security = { state: 'ok', value: issue.fields.security?.name ?? null, complete: true };
    linked = field
      ? { state: 'ok', value: (issue.fields[field] ?? []).map((item: any) => ({ id: String(item.id), name: item.name })), complete: true }
      : { state: 'error', reason: 'Organisations field not found' };
  } else {
    const reason = fail(response.status);
    reporter = reason;
    security = reason;
    linked = reason;
  }

  const [participants, agents, known, members] = await Promise.all([
    people(caller, (start) => route`/rest/servicedeskapi/request/${key}/participant?start=${start}&limit=${size}`),
    viewers(caller, key),
    paged(caller, (start) => route`/rest/servicedeskapi/organization?start=${start}&limit=${size}`),
    linked.state === 'ok'
      ? Promise.all(linked.value.map((item) => people(caller, (start) => route`/rest/servicedeskapi/organization/${item.id}/user?start=${start}&limit=${size}`)))
      : Promise.resolve([] as Read<Person[]>[])
  ]);

  const orgs: Read<Org[]> =
    linked.state === 'ok' ? { state: 'ok', complete: true, value: linked.value.map((item, index) => ({ id: item.id, name: item.name, members: members[index] })) } : linked;
  const knownorgs: Read<string[]> = known.state === 'ok' ? { ...known, value: known.value.map((item) => item.name) } : known;

  return { site, key, project, reporter, participants, orgs, agents, security, knownorgs };
}
