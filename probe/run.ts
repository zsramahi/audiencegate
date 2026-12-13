import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, type Reply } from '../seed/client';

const client = connect();
const project = process.env.project ?? 'AGD';
const steps: { name: string; request: string; status: number; pass: boolean; note: string; sample?: unknown }[] = [];
const experimental = { 'X-ExperimentalApi': 'opt-in' };

async function step(name: string, method: string, path: string, body: unknown, judge: (reply: Reply) => { pass: boolean; note: string; sample?: unknown }, headers?: Record<string, string>) {
  const reply = await client.call(method, path, body, headers);
  const result = judge(reply);
  steps.push({ name, request: `${method} ${path}`, status: reply.status, ...result });
  console.log(`${result.pass ? 'PASS' : 'FAIL'} ${name} [${reply.status}] ${result.note}`);
  return reply;
}

const good = (reply: Reply) => reply.status >= 200 && reply.status < 300;
const brief = (value: unknown) => (typeof value === 'string' ? value.slice(0, 300) : JSON.stringify(value).slice(0, 300));

async function customer(name: string, email: string): Promise<string | undefined> {
  const created = await step(`create customer ${email}`, 'POST', '/rest/servicedeskapi/customer', { displayName: name, email }, (reply) => ({
    pass: good(reply) || reply.status === 400,
    note: good(reply) ? `accountId ${reply.body.accountId} accountType ${reply.body.accountType}` : brief(reply.body)
  }));
  if (good(created)) return created.body.accountId;
  const found = await client.call('GET', `/rest/api/3/user/search?query=${encodeURIComponent(email)}`);
  return found.body?.[0]?.accountId;
}

async function org(name: string): Promise<string | undefined> {
  const listed = await client.call('GET', '/rest/servicedeskapi/organization?limit=100');
  const found = listed.body?.values?.find((item: any) => item.name === name);
  if (found) return found.id;
  const created = await step(`create organisation ${name}`, 'POST', '/rest/servicedeskapi/organization', { name }, (reply) => ({ pass: good(reply), note: good(reply) ? `id ${reply.body.id}` : brief(reply.body) }));
  return created.body?.id;
}

async function main() {
  await step('authenticate', 'GET', '/rest/api/3/myself', undefined, (reply) => ({ pass: good(reply), note: `accountType ${reply.body?.accountType}` }));

  const desks = await client.call('GET', '/rest/servicedeskapi/servicedesk?limit=100');
  const desk = desks.body.values.find((item: any) => item.projectKey === project);
  if (!desk) throw new Error(`No service desk for project ${project}`);
  const types = await step('list request types', 'GET', `/rest/servicedeskapi/servicedesk/${desk.id}/requesttype`, undefined, (reply) => ({
    pass: good(reply) && reply.body.values.length > 0,
    note: `${reply.body?.values?.length} types`,
    sample: reply.body?.values?.map((item: any) => ({ id: item.id, name: item.name }))
  }));
  const kind = types.body.values[0];

  const ada = await customer('Ada Reyes', 'ada.reyes@acme.example.com');
  const ben = await customer('Ben Okoro', 'ben.okoro@acme.example.com');
  const gus = await customer('Gus Lindqvist', 'gus.lindqvist@globex.example.com');
  const pat = await customer('Pat Moreno', 'pat.moreno@partner.example.com');

  const acme = await org('Acme Freight');
  const globex = await org('Globex Logistics');
  await step('add members to Acme Freight', 'POST', `/rest/servicedeskapi/organization/${acme}/user`, { accountIds: [ada, ben] }, (reply) => ({ pass: good(reply), note: brief(reply.body ?? 'no content') }));
  await step('add members to Globex Logistics', 'POST', `/rest/servicedeskapi/organization/${globex}/user`, { accountIds: [gus] }, (reply) => ({ pass: good(reply), note: brief(reply.body ?? 'no content') }));
  for (const id of [acme, globex]) {
    await step(`link organisation ${id} to desk`, 'POST', `/rest/servicedeskapi/servicedesk/${desk.id}/organization`, { organizationId: Number(id) }, (reply) => ({ pass: good(reply), note: brief(reply.body ?? 'no content') }));
  }

  const fields = await client.call('GET', `/rest/servicedeskapi/servicedesk/${desk.id}/requesttype/${kind.id}/field`);
  const values: Record<string, unknown> = { summary: 'Shipment tracking API returns 500 for our account' };
  if (fields.body?.requestTypeFields?.some((item: any) => item.fieldId === 'description')) values.description = 'Since this morning every call to the tracking API fails for our tenant.';
  const request = await step('create request on behalf of customer', 'POST', '/rest/servicedeskapi/request', { serviceDeskId: desk.id, requestTypeId: kind.id, raiseOnBehalfOf: ada, requestFieldValues: values }, (reply) => ({
    pass: good(reply),
    note: good(reply) ? `${reply.body.issueKey} reporter ${reply.body.reporter?.displayName}` : brief(reply.body)
  }));
  const key = request.body.issueKey;
  if (!key) throw new Error('Request creation failed');

  await step('add request participant', 'POST', `/rest/servicedeskapi/request/${key}/participant`, { accountIds: [pat] }, (reply) => ({ pass: good(reply), note: `${reply.body?.values?.length ?? 0} participants after add` }));
  await step('read request participants', 'GET', `/rest/servicedeskapi/request/${key}/participant`, undefined, (reply) => ({
    pass: good(reply) && reply.body.values.some((item: any) => item.accountId === pat),
    note: `isLastPage ${reply.body?.isLastPage}`,
    sample: reply.body?.values?.map((item: any) => ({ accountId: item.accountId, displayName: item.displayName, emailAddress: item.emailAddress ?? null, active: item.active }))
  }));

  const catalog = await client.call('GET', '/rest/api/3/field');
  const orgfield = catalog.body.find((item: any) => item.schema?.custom === 'com.atlassian.servicedesk:sd-customer-organizations');
  const partfield = catalog.body.find((item: any) => item.schema?.custom === 'com.atlassian.servicedesk:sd-request-participants');
  await step('share request with organisation', 'PUT', `/rest/api/3/issue/${key}`, { fields: { [orgfield.id]: [Number(acme)] } }, (reply) => ({ pass: good(reply), note: `field ${orgfield.id}` }));
  const issue = await step('read organisations, reporter and security from issue', 'GET', `/rest/api/3/issue/${key}?fields=reporter,security,${orgfield.id},${partfield.id}`, undefined, (reply) => ({
    pass: good(reply) && reply.body.fields[orgfield.id]?.some((item: any) => String(item.id) === String(acme)),
    note: `organisations ${JSON.stringify(reply.body?.fields?.[orgfield.id]?.map((item: any) => item.name))}`,
    sample: {
      reporter: { accountId: reply.body?.fields?.reporter?.accountId, accountType: reply.body?.fields?.reporter?.accountType, emailAddress: reply.body?.fields?.reporter?.emailAddress ?? null },
      security: reply.body?.fields?.security ?? null,
      organisations: reply.body?.fields?.[orgfield.id]
    }
  }));
  void issue;

  await step('read organisation members', 'GET', `/rest/servicedeskapi/organization/${acme}/user`, undefined, (reply) => ({
    pass: good(reply) && reply.body.values.length === 2,
    note: `${reply.body?.values?.length} members isLastPage ${reply.body?.isLastPage}`,
    sample: reply.body?.values?.map((item: any) => ({ accountId: item.accountId, displayName: item.displayName, emailAddress: item.emailAddress ?? null }))
  }));
  await step('list all organisations', 'GET', '/rest/servicedeskapi/organization?limit=100', undefined, (reply) => ({ pass: good(reply), note: `${reply.body?.values?.length} organisations`, sample: reply.body?.values?.map((item: any) => item.name) }));

  const open = await step('post public reply', 'POST', `/rest/servicedeskapi/request/${key}/comment`, { body: 'Probe public reply: we are investigating.', public: true }, (reply) => ({ pass: good(reply) && reply.body.public === true, note: `comment ${reply.body?.id} public ${reply.body?.public}` }));
  const closed = await step('post internal note', 'POST', `/rest/servicedeskapi/request/${key}/comment`, { body: 'Probe internal note: root cause is the cache tier.', public: false }, (reply) => ({ pass: good(reply) && reply.body.public === false, note: `comment ${reply.body?.id} public ${reply.body?.public}` }));

  await step('customer-visible comment list excludes internal note', 'GET', `/rest/servicedeskapi/request/${key}/comment?public=true&internal=false`, undefined, (reply) => ({
    pass: good(reply) && reply.body.values.some((item: any) => item.id === open.body.id) && !reply.body.values.some((item: any) => item.id === closed.body.id),
    note: `ids ${JSON.stringify(reply.body?.values?.map((item: any) => item.id))}`
  }));
  await step('internal comment list contains internal note', 'GET', `/rest/servicedeskapi/request/${key}/comment?public=false&internal=true`, undefined, (reply) => ({
    pass: good(reply) && reply.body.values.some((item: any) => item.id === closed.body.id && item.public === false),
    note: `ids ${JSON.stringify(reply.body?.values?.map((item: any) => item.id))}`
  }));
  for (const [label, id, expected] of [['public reply', open.body.id, false], ['internal note', closed.body.id, true]] as const) {
    await step(`platform flag sd.public.comment on ${label}`, 'GET', `/rest/api/3/comment/${id}/properties/sd.public.comment`, undefined, (reply) => ({
      pass: expected ? reply.body?.value?.internal === true : reply.status === 404 || reply.body?.value?.internal === false,
      note: brief(reply.body?.value ?? reply.body)
    }));
    await step(`jsdPublic flag on ${label}`, 'GET', `/rest/api/3/issue/${key}/comment/${id}`, undefined, (reply) => ({ pass: good(reply) && reply.body.jsdPublic === !expected, note: `jsdPublic ${reply.body?.jsdPublic}` }));
  }

  await step('read internal users with project access', 'GET', `/rest/api/3/user/assignable/search?project=${project}&maxResults=100`, undefined, (reply) => ({
    pass: good(reply) && reply.body.length > 0,
    note: `${reply.body?.length} assignable users`,
    sample: reply.body?.slice(0, 5).map((item: any) => ({ accountId: item.accountId, accountType: item.accountType }))
  }));
  await step('read desk customers (experimental)', 'GET', `/rest/servicedeskapi/servicedesk/${desk.id}/customer?limit=50`, undefined, (reply) => ({ pass: good(reply), note: good(reply) ? `${reply.body.values.length} customers` : brief(reply.body) }), experimental);

  const folder = join(dirname(fileURLToPath(import.meta.url)), 'evidence');
  mkdirSync(folder, { recursive: true });
  const failed = steps.filter((item) => !item.pass);
  writeFileSync(join(folder, 'rest.json'), JSON.stringify({ site: client.site, project, request: key, time: new Date().toISOString(), passed: steps.length - failed.length, failed: failed.length, steps }, null, 2));
  console.log(`\n${steps.length - failed.length}/${steps.length} passed, request ${key}`);
  if (failed.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
