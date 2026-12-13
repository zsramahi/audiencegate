import { describe, expect, it } from 'vitest';
import { defaults, sanitize } from '../src/core';

describe('sanitize', () => {
  it('returns defaults for missing or malformed input', () => {
    expect(sanitize(undefined)).toEqual(defaults);
    expect(sanitize('nonsense')).toEqual(defaults);
  });

  it('normalises lists and clamps the limit', () => {
    const policy = sanitize({ domains: ['@Acme.Example', 'acme.example', ' '], limit: 99999, hosts: 'Wiki.Internal\nwiki.internal', phrases: [] });
    expect(policy.domains).toEqual(['acme.example']);
    expect(policy.limit).toBe(1000);
    expect(policy.hosts).toEqual(['wiki.internal']);
    expect(policy.phrases).toEqual([]);
    expect(sanitize({ limit: -4 }).limit).toBe(1);
    expect(sanitize({ limit: 'many' }).limit).toBe(defaults.limit);
  });

  it('keeps only known checks and valid levels', () => {
    const policy = sanitize({ levels: { secret: 'warn', foreignorg: 'block', internallink: 'loud', invented: 'off' }, strict: 'yes' });
    expect(policy.levels).toEqual({ secret: 'warn' });
    expect(policy.strict).toBe(false);
  });
});
