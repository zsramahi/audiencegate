import { describe, expect, it } from 'vitest';
import { decide, defaults, resolve } from '../src/core';
import { acme, context, facts, ok, person } from './fixtures';

const codes = (draft: string, change = {}, policy = defaults, visibility: 'public' | 'internal' = 'public') => {
  const decision = decide(draft, resolve(facts(change), visibility), context, policy);
  return { verdict: decision.verdict, codes: decision.findings.map((finding) => finding.code) };
};

describe('decide', () => {
  it('allows a clean reply to a single-domain audience', () => {
    expect(codes('Thanks, the fix ships on Friday.', { participants: ok([]) })).toEqual({ verdict: 'allow', codes: [] });
  });

  it('asks for confirmation when a participant has another domain', () => {
    const result = codes('Thanks, the fix ships on Friday.');
    expect(result.verdict).toBe('confirm');
    expect(result.codes).toEqual(['unexpecteddomain']);
  });

  it('accepts extra domains from policy', () => {
    expect(codes('Hello', {}, { ...defaults, domains: ['partner.example'] }).verdict).toBe('allow');
  });

  it('blocks a reply naming another customer organisation', () => {
    const result = codes('We saw the same outage at Globex Ltd last week.', { participants: ok([]) });
    expect(result.verdict).toBe('block');
    expect(result.codes).toContain('foreignorg');
  });

  it('does not flag the organisation that is on the request', () => {
    expect(codes('Hello Acme Corp team.', { participants: ok([]) }).codes).toEqual([]);
  });

  it('does not match organisation names inside other words', () => {
    const local = { ...context, knownorgs: ['Glob'] };
    const decision = decide('Use a global setting.', resolve(facts({ participants: ok([]) }), 'public'), local, defaults);
    expect(decision.findings).toEqual([]);
  });

  it('blocks credentials and masks them in evidence', () => {
    const decision = decide('Use password=Sup3rSecretValue and key AKIAABCDEFGHIJKLMNOP', resolve(facts({ participants: ok([]) }), 'public'), context, defaults);
    expect(decision.verdict).toBe('block');
    const finding = decision.findings.find((item) => item.code === 'secret')!;
    expect(finding.evidence.join(' ')).not.toContain('Sup3rSecretValue');
    expect(finding.evidence.join(' ')).not.toContain('AKIAABCDEFGHIJKLMNOP');
  });

  it('warns on internal links but accepts portal links', () => {
    expect(codes('See https://northwind.atlassian.net/browse/SUP-7', { participants: ok([]) }).codes).toEqual(['internallink']);
    expect(codes('See https://northwind.atlassian.net/servicedesk/customer/portal/3/SUP-7', { participants: ok([]) }).codes).toEqual([]);
    expect(codes('See https://wiki.corp.example/page', { participants: ok([]) }, { ...defaults, hosts: ['corp.example'] }).codes).toEqual(['internallink']);
  });

  it('warns on work items from other projects and foreign emails', () => {
    expect(codes('Tracked in PLAT-42, same as SUP-7.', { participants: ok([]) }).codes).toEqual(['foreignkey']);
    expect(codes('Ask zed@other.example or ada@acme.example.', { participants: ok([]) }).codes).toEqual(['foreignemail']);
  });

  it('warns on internal phrases', () => {
    expect(codes('INTERNAL ONLY: root cause is the cache.', { participants: ok([]) }).codes).toEqual(['internalphrase']);
  });

  it('warns on unresolved audience and blocks in strict mode', () => {
    const change = { participants: { state: 'denied' as const, reason: '403' } };
    expect(codes('Hello', change).verdict).toBe('confirm');
    expect(codes('Hello', change, { ...defaults, strict: true }).verdict).toBe('block');
  });

  it('keeps bounded audiences informational', () => {
    const result = codes('Hello', { participants: ok([]), security: ok('Legal') });
    expect(result).toEqual({ verdict: 'allow', codes: ['unresolved'] });
  });

  it('warns on large audiences', () => {
    const members = Array.from({ length: 30 }, (_, index) => person(`m${index}`, `Member ${index}`, `m${index}@acme.example`));
    expect(codes('Hello', { participants: ok([]), orgs: ok([{ ...acme, members: ok(members) }]) }).codes).toEqual(['largeaudience']);
  });

  it('does not scan internal notes and allows them', () => {
    expect(codes('internal only password=Sup3rSecretValue Globex Ltd', {}, defaults, 'internal')).toEqual({ verdict: 'allow', codes: [] });
  });

  it('honours severity overrides', () => {
    expect(codes('Tracked in PLAT-42', { participants: ok([]) }, { ...defaults, levels: { foreignkey: 'off' } }).verdict).toBe('allow');
    expect(codes('Tracked in PLAT-42', { participants: ok([]) }, { ...defaults, levels: { foreignkey: 'block' } }).verdict).toBe('block');
  });

  it('is deterministic', () => {
    const run = () => JSON.stringify(decide('Globex Ltd PLAT-1 token=abcdefghijk', resolve(facts(), 'public'), context, defaults));
    expect(run()).toBe(run());
  });
});
