import { domain } from './audience';
import { scan, type Context } from './scan';
import { defaults } from './settings';
import type { Audience, Decision, Finding, Policy, Severity, Verdict } from './types';


const rank: Record<Severity, number> = { info: 0, warn: 1, block: 2 };

function reach(audience: Audience, policy: Policy): Finding[] {
  const findings: Finding[] = [];
  if (audience.visibility === 'internal') {
    const outside = audience.members.filter((member) => member.external);
    if (outside.length) {
      findings.push({ code: 'internalleak', severity: 'block', message: 'External people were resolved into an internal note audience.', evidence: outside.map((member) => member.name) });
    }
    if (audience.confidence === 'partial') {
      findings.push({ code: 'unresolved', severity: 'info', message: 'The internal audience could not be fully listed.', evidence: audience.gaps.filter((gap) => gap.blocking).map((gap) => gap.code) });
    }
    return findings;
  }

  const outside = audience.members.filter((member) => member.external);
  const reporter = outside.find((member) => member.sources.includes('reporter'));
  const expected = new Set([reporter?.domain ?? domain(reporter?.email), ...policy.domains.map((item) => item.toLowerCase())].filter(Boolean));
  const odd = outside.filter((member) => member.domain && !expected.has(member.domain));
  if (odd.length && expected.size) {
    findings.push({
      code: 'unexpecteddomain',
      severity: 'warn',
      message: 'Some recipients belong to a different email domain than the reporter.',
      evidence: [...new Set(odd.map((member) => `${member.name} (${member.domain})`))]
    });
  }

  if (outside.length > policy.limit) {
    findings.push({ code: 'largeaudience', severity: 'warn', message: `The reply reaches ${outside.length} external recipients, above the limit of ${policy.limit}.`, evidence: [String(outside.length)] });
  }

  if (!outside.length && audience.confidence === 'resolved') {
    findings.push({ code: 'noaudience', severity: 'info', message: 'No external recipient was found for this public reply.', evidence: [] });
  }

  if (audience.confidence !== 'resolved') {
    const blocking = audience.gaps.filter((gap) => gap.blocking);
    findings.push({
      code: 'unresolved',
      severity: blocking.length ? (policy.strict ? 'block' : 'warn') : 'info',
      message: blocking.length ? 'The audience could not be fully resolved; some recipients may be missing from the list.' : 'The audience is listed, with known limits on what Atlassian exposes.',
      evidence: audience.gaps.map((gap) => gap.code)
    });
  }

  return findings;
}

export function decide(draft: string, audience: Audience, context: Context, policy: Policy = defaults): Decision {
  const raw = [...reach(audience, policy), ...scan(draft, audience, context, policy)];
  const findings: Finding[] = [];
  for (const finding of raw) {
    const level = policy.levels[finding.code];
    if (level === 'off') continue;
    findings.push(level ? { ...finding, severity: level } : finding);
  }
  findings.sort((a, b) => rank[b.severity] - rank[a.severity] || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  const top = findings.reduce((max, finding) => Math.max(max, rank[finding.severity]), 0);
  const verdict: Verdict = top === 2 ? 'block' : top === 1 ? 'confirm' : 'allow';
  return { verdict, findings };
}
