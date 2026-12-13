import { describe, expect, it } from 'vitest';
import { canonical, decide, defaults, matches, permit, resolve, seal, verify } from '../src/core';
import { context, facts, ok } from './fixtures';

const stamp = { key: 'SUP-7', actor: 'a1', time: '2026-12-13T17:00:00.000Z', channel: 'panel' as const, draft: 'Thanks, fixed.', acknowledged: false };

describe('receipt', () => {
  const audience = resolve(facts({ participants: ok([]) }), 'public');
  const decision = decide(stamp.draft, audience, context, defaults);

  it('seals and verifies', () => {
    const receipt = seal(stamp, audience, decision);
    expect(verify(receipt)).toBe(true);
    expect(verify({ ...receipt, external: 99 })).toBe(false);
  });

  it('stores a hash of the draft, never the text', () => {
    expect(JSON.stringify(seal(stamp, audience, decision))).not.toContain('Thanks, fixed.');
  });

  it('detects a changed draft or audience after the check', () => {
    const receipt = seal(stamp, audience, decision);
    expect(matches(receipt, stamp.draft, audience)).toBe(true);
    expect(matches(receipt, 'Thanks, fixed!', audience)).toBe(false);
    expect(matches(receipt, stamp.draft, resolve(facts(), 'public'))).toBe(false);
  });

  it('permits by verdict and acknowledgement', () => {
    expect(permit({ verdict: 'allow', findings: [] }, false)).toBe(true);
    expect(permit({ verdict: 'confirm', findings: [] }, false)).toBe(false);
    expect(permit({ verdict: 'confirm', findings: [] }, true)).toBe(true);
    expect(permit({ verdict: 'block', findings: [] }, true)).toBe(false);
  });

  it('canonicalises regardless of key order', () => {
    expect(canonical({ b: 1, a: [2, { d: 1, c: undefined }] })).toBe(canonical({ a: [2, { d: 1 }], b: 1 }));
  });
});
