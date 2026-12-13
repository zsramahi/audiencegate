import { connect } from './client';
import { story } from './story';

const client = connect();
const project = process.env.project ?? 'AGD';
const good = (status: number) => status >= 200 && status < 300;

async function must(method: string, path: string, body?: unknown) {
  const reply = await client.call(method, path, body);
  if (!good(reply.status)) throw new Error(`${method} ${path} returned ${reply.status}: ${JSON.stringify(reply.body).slice(0, 300)}`);
  return reply.body;
}

async function all(path: string): Promise<any[]> {
  const values: any[] = [];
  for (let start = 0; ; start += 50) {
    const body = await must('GET', `${path}${path.includes('?') ? '&' : '?'}start=${start}&limit=50`);
    values.push(...(body.values ?? []));
    if (body.isLastPage !== false) return values;
  }
}

async function customer(name: string, email: string): Promise<string> {
  const created = await client.call('POST', '/rest/servicedeskapi/customer', { displayName: name, email });
  if (good(created.status)) return created.body.accountId;
  const found = await must('GET', `/rest/api/3/user/search?query=${encodeURIComponent(email)}`);
  if (!found[0]?.accountId) throw new Error(`Customer ${email} could not be created or found`);
  return found[0].accountId;
}

async function main() {
  const desks = await all('/rest/servicedeskapi/servicedesk');
  const desk = desks.find((item) => item.projectKey === project);
  if (!desk) throw new Error(`No service desk for project ${project}`);
  const types = await all(`/rest/servicedeskapi/servicedesk/${desk.id}/requesttype`);
  const fields = await must('GET', '/rest/api/3/field');
  const orgfield = fields.find((item: any) => item.schema?.custom === 'com.atlassian.servicedesk:sd-customer-organizations')?.id;
  if (!orgfield) throw new Error('Organisations field not found');

  const accounts = new Map<string, string>();
  for (const item of story.customers) accounts.set(item.email, await customer(item.name, item.email));

  const existing = await all('/rest/servicedeskapi/organization');
  const orgs = new Map<string, string>();
  for (const item of story.orgs) {
    const id = existing.find((org) => org.name === item.name)?.id ?? (await must('POST', '/rest/servicedeskapi/organization', { name: item.name })).id;
    orgs.set(item.name, String(id));
    await must('POST', `/rest/servicedeskapi/organization/${id}/user`, { accountIds: item.members.map((email) => accounts.get(email)) });
    await must('POST', `/rest/servicedeskapi/servicedesk/${desk.id}/organization`, { organizationId: Number(id) });
  }

  const found = await must('POST', '/rest/api/3/search/jql', { jql: `project = ${project} AND labels = audiencegate-demo`, fields: ['summary'], maxResults: 100 });
  const present = new Map<string, string>((found.issues ?? []).map((issue: any) => [issue.fields.summary, issue.key]));

  for (const item of story.requests) {
    let key = present.get(item.summary);
    if (!key) {
      const created = await must('POST', '/rest/servicedeskapi/request', {
        serviceDeskId: desk.id,
        requestTypeId: types[0].id,
        requestFieldValues: { summary: item.summary, description: item.description },
        raiseOnBehalfOf: accounts.get(item.reporter)
      });
      key = created.issueKey as string;
      await must('PUT', `/rest/api/3/issue/${key}`, { update: { labels: [{ add: 'audiencegate-demo' }] } });
    }
    if (item.participants.length) await must('POST', `/rest/servicedeskapi/request/${key}/participant`, { accountIds: item.participants.map((email) => accounts.get(email)) });
    await must('PUT', `/rest/api/3/issue/${key}`, { fields: { [orgfield]: item.orgs.map((name) => Number(orgs.get(name))) } });
    console.log(`${key}  ${item.summary}  ${item.note ?? ''}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
