import { describe, expect, it } from 'vitest';
import { resolve } from '../src/core';
import { acme, ada, agent, ben, cyd, facts, ok, person } from './fixtures';

describe('resolve', () => {
  it('lists reporter, participants, organisation members and agents for a public reply', () => {
    const audience = resolve(facts(), 'public');
    expect(audience.members.map((member) => member.id)).toEqual(['a1', 'c1', 'c2', 'c3']);
    expect(audience.external).toBe(3);
    expect(audience.internal).toBe(1);
    expect(audience.domains).toEqual(['acme.example', 'partner.example']);
    expect(audience.confidence).toBe('resolved');
    expect(audience.gaps).toEqual([]);
  });

  it('merges a person reached through several sources', () => {
    const audience = resolve(facts({ participants: ok([ben, cyd]) }), 'public');
    const member = audience.members.find((item) => item.id === 'c2')!;
    expect(member.sources).toEqual(['organisation:Acme Corp', 'participant']);
    expect(audience.external).toBe(3);
  });

  it('keeps an agent internal even when listed as participant', () => {
    const audience = resolve(facts({ participants: ok([agent]) }), 'public');
    expect(audience.members.find((item) => item.id === 'a1')!.external).toBe(false);
    expect(audience.external).toBe(2);
  });

  it('excludes every customer from an internal note', () => {
    const audience = resolve(facts(), 'internal');
    expect(audience.members.map((member) => member.id)).toEqual(['a1']);
    expect(audience.external).toBe(0);
    expect(audience.segments.map((segment) => segment.source)).toEqual(['agent']);
  });

  it('never reports resolved when organisation members are unreadable', () => {
    const audience = resolve(facts({ orgs: ok([{ ...acme, members: { state: 'denied', reason: '403' } }]) }), 'public');
    expect(audience.confidence).toBe('partial');
    expect(audience.gaps.map((gap) => gap.code)).toContain('membersunread');
    expect(audience.segments.find((segment) => segment.source === 'organisation')!.complete).toBe(false);
  });

  it('reports partial when a paged list was truncated', () => {
    const audience = resolve(facts({ participants: { state: 'ok', value: [cyd], complete: false, total: 80 } }), 'public');
    expect(audience.confidence).toBe('partial');
    expect(audience.segments.find((segment) => segment.source === 'participant')!.count).toBe(80);
  });

  it('reports bounded when emails are hidden or a security level applies', () => {
    const hidden = resolve(facts({ participants: ok([person('c9', 'Hidden User')]) }), 'public');
    expect(hidden.confidence).toBe('bounded');
    expect(hidden.gaps.map((gap) => gap.code)).toEqual(['emailhidden']);
    const level = resolve(facts({ security: ok('Legal') }), 'public');
    expect(level.confidence).toBe('bounded');
  });

  it('treats unreadable agents as blocking only for internal notes', () => {
    const agents = { state: 'error' as const, reason: 'timeout' };
    expect(resolve(facts({ agents }), 'public').confidence).toBe('bounded');
    expect(resolve(facts({ agents }), 'internal').confidence).toBe('partial');
  });

  it('produces a stable fingerprint independent of input order', () => {
    const first = resolve(facts({ participants: ok([ben, cyd]) }), 'public');
    const second = resolve(facts({ participants: ok([cyd, ben]), orgs: ok([{ ...acme, members: ok([ben, ada]) }]) }), 'public');
    expect(first.fingerprint).toBe(second.fingerprint);
    expect(first.fingerprint).toMatch(/^[0-9a-f]{64}$/);
  });

  it('changes the fingerprint when the audience changes', () => {
    const first = resolve(facts(), 'public');
    const second = resolve(facts({ participants: ok([]) }), 'public');
    const third = resolve(facts(), 'internal');
    expect(new Set([first.fingerprint, second.fingerprint, third.fingerprint]).size).toBe(3);
  });

  it('always carries the standing caveats', () => {
    expect(resolve(facts(), 'public').caveats.length).toBeGreaterThan(0);
  });
});
