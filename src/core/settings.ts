import type { Policy, Severity } from './types';

export const defaults: Policy = {
  domains: [],
  limit: 25,
  strict: false,
  hosts: [],
  phrases: ['internal only', 'do not share', 'not for customer'],
  levels: {}
};

export const codes: { code: string; label: string; standard: Severity }[] = [
  { code: 'secret', label: 'Credential in a public reply', standard: 'block' },
  { code: 'foreignorg', label: 'Names another customer organisation', standard: 'block' },
  { code: 'unexpecteddomain', label: 'Recipient from a different email domain', standard: 'warn' },
  { code: 'largeaudience', label: 'More external recipients than the limit', standard: 'warn' },
  { code: 'internallink', label: 'Link to an internal page', standard: 'warn' },
  { code: 'foreignkey', label: 'Work item key from another project', standard: 'warn' },
  { code: 'foreignemail', label: 'Email address of someone outside the audience', standard: 'warn' },
  { code: 'internalphrase', label: 'Wording marked as internal', standard: 'warn' }
];

const levels = ['off', 'info', 'warn', 'block'];

function list(value: unknown, max: number, lower: boolean): string[] {
  const items = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[\n,]/) : [];
  const clean = items.map((item) => String(item).trim().slice(0, 200)).filter(Boolean).map((item) => (lower ? item.toLowerCase() : item));
  return [...new Set(clean)].slice(0, max);
}

export function sanitize(input: unknown): Policy {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const limit = Number(raw.limit);
  const picked: Policy['levels'] = {};
  const wanted = (raw.levels && typeof raw.levels === 'object' ? raw.levels : {}) as Record<string, unknown>;
  for (const { code, standard } of codes) {
    const level = String(wanted[code] ?? '');
    if (levels.includes(level) && level !== standard) picked[code] = level as Severity | 'off';
  }
  return {
    domains: [...new Set(list(raw.domains, 100, true).map((item) => item.replace(/^@/, '')))],
    limit: Number.isFinite(limit) ? Math.min(1000, Math.max(1, Math.round(limit))) : defaults.limit,
    strict: raw.strict === true,
    hosts: list(raw.hosts, 100, true),
    phrases: raw.phrases === undefined ? defaults.phrases : list(raw.phrases, 100, true),
    levels: picked
  };
}
