import type { Audience, Finding, Policy } from './types';

export interface Context {
  site: string;
  project: string;
  knownorgs: string[];
}

const secrets: [string, RegExp][] = [
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/g],
  ['Atlassian API token', /\bATATT[A-Za-z0-9_\-=]{20,}\b/g],
  ['Private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g],
  ['Bearer token', /\bBearer\s+[A-Za-z0-9._\-]{20,}/g],
  ['Credential assignment', /\b(?:api[_-]?key|token|secret|passwd|password)\s*[:=]\s*["']?[^\s"']{8,}/gi]
];

function mask(value: string): string {
  return value.length <= 8 ? '*'.repeat(value.length) : `${value.slice(0, 4)}…${value.slice(-2)}`;
}

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function host(url: string): string | undefined {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return undefined;
  }
}

export function scan(draft: string, audience: Audience, context: Context, policy: Policy): Finding[] {
  const findings: Finding[] = [];
  if (audience.visibility !== 'public') return findings;

  const leaked: string[] = [];
  for (const [label, pattern] of secrets) {
    for (const match of draft.matchAll(pattern)) leaked.push(`${label}: ${mask(match[0])}`);
  }
  if (leaked.length) {
    findings.push({ code: 'secret', severity: 'block', message: 'The reply contains what looks like a credential.', evidence: unique(leaked) });
  }

  const sitehost = host(context.site);
  const inside = new Set([...policy.hosts.map((item) => item.toLowerCase())]);
  const links: string[] = [];
  for (const match of draft.matchAll(/https?:\/\/[^\s<>()"']+/g)) {
    const name = host(match[0]);
    if (!name) continue;
    const portal = name === sitehost && /\/servicedesk\/customer\//.test(match[0]);
    const listed = [...inside].some((item) => name === item || name.endsWith(`.${item}`));
    if ((name === sitehost && !portal) || listed) links.push(match[0]);
  }
  if (links.length) {
    findings.push({ code: 'internallink', severity: 'warn', message: 'The reply links to internal pages customers cannot open.', evidence: unique(links) });
  }

  const keys = unique([...draft.matchAll(/\b([A-Z][A-Z0-9]{1,9})-\d+\b/g)].filter((match) => match[1] !== context.project).map((match) => match[0]));
  if (keys.length) {
    findings.push({ code: 'foreignkey', severity: 'warn', message: 'The reply references work items from other projects.', evidence: keys });
  }

  const present = new Set(audience.segments.filter((item) => item.source === 'organisation').map((item) => item.label.toLowerCase()));
  const strangers = unique(
    context.knownorgs.filter((name) => name.trim().length > 2 && !present.has(name.toLowerCase()) && new RegExp(`(^|[^\\p{L}\\p{N}])${escape(name)}($|[^\\p{L}\\p{N}])`, 'iu').test(draft))
  );
  if (strangers.length) {
    findings.push({ code: 'foreignorg', severity: 'block', message: 'The reply names a customer organisation that is not part of this request.', evidence: strangers });
  }

  const known = new Set(audience.members.map((member) => member.email?.toLowerCase()).filter(Boolean));
  const mails = unique([...draft.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)].map((match) => match[0].toLowerCase()).filter((mail) => !known.has(mail)));
  if (mails.length) {
    findings.push({ code: 'foreignemail', severity: 'warn', message: 'The reply contains email addresses of people outside the audience.', evidence: mails });
  }

  const lower = draft.toLowerCase();
  const phrases = unique(policy.phrases.filter((phrase) => phrase && lower.includes(phrase.toLowerCase())));
  if (phrases.length) {
    findings.push({ code: 'internalphrase', severity: 'warn', message: 'The reply contains wording marked as internal.', evidence: phrases });
  }

  return findings;
}
