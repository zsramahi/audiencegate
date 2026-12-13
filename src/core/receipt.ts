import { digest } from './hash';
import type { Audience, Decision, Receipt } from './types';

export interface Stamp {
  key: string;
  actor: string;
  time: string;
  channel: Receipt['channel'];
  draft: string;
  acknowledged: boolean;
  comment?: string;
}

export function permit(decision: Decision, acknowledged: boolean): boolean {
  return decision.verdict === 'allow' || (decision.verdict === 'confirm' && acknowledged);
}

export function seal(stamp: Stamp, audience: Audience, decision: Decision): Receipt {
  const body = {
    version: 1 as const,
    key: stamp.key,
    visibility: audience.visibility,
    actor: stamp.actor,
    time: stamp.time,
    channel: stamp.channel,
    draft: digest(stamp.draft),
    audience: audience.fingerprint,
    confidence: audience.confidence,
    external: audience.external,
    internal: audience.internal,
    domains: audience.domains,
    gaps: audience.gaps.map((gap) => gap.code).sort(),
    verdict: decision.verdict,
    findings: decision.findings.map((finding) => ({ code: finding.code, severity: finding.severity })),
    acknowledged: stamp.acknowledged,
    comment: stamp.comment
  };
  return { ...body, seal: digest(body) };
}

export function verify(receipt: Receipt): boolean {
  const { seal: mark, ...body } = receipt;
  return digest(body) === mark;
}

export function matches(receipt: Receipt, draft: string, audience: Audience): boolean {
  return receipt.draft === digest(draft) && receipt.audience === audience.fingerprint;
}
