export type Visibility = 'public' | 'internal';

export type Kind = 'customer' | 'atlassian' | 'app' | 'unknown';

export interface Person {
  id: string;
  name: string;
  email?: string;
  kind: Kind;
  active?: boolean;
}

export type Read<T> =
  | { state: 'ok'; value: T; complete: boolean; total?: number }
  | { state: 'denied' | 'error' | 'skipped'; reason: string };

export interface Org {
  id: string;
  name: string;
  members: Read<Person[]>;
}

export interface Facts {
  site: string;
  key: string;
  project: string;
  reporter: Read<Person>;
  participants: Read<Person[]>;
  orgs: Read<Org[]>;
  agents: Read<Person[]>;
  security: Read<string | null>;
  knownorgs: Read<string[]>;
}

export type Source = 'reporter' | 'participant' | 'organisation' | 'agent';

export interface Member extends Person {
  sources: string[];
  domain?: string;
  external: boolean;
}

export interface Segment {
  source: Source;
  label: string;
  ref?: string;
  count: number;
  complete: boolean;
}

export type Confidence = 'resolved' | 'bounded' | 'partial';

export interface Gap {
  code: string;
  detail: string;
  blocking: boolean;
}

export interface Audience {
  visibility: Visibility;
  members: Member[];
  segments: Segment[];
  external: number;
  internal: number;
  domains: string[];
  confidence: Confidence;
  gaps: Gap[];
  caveats: string[];
  fingerprint: string;
}

export type Severity = 'info' | 'warn' | 'block';

export interface Finding {
  code: string;
  severity: Severity;
  message: string;
  evidence: string[];
}

export interface Policy {
  domains: string[];
  limit: number;
  strict: boolean;
  hosts: string[];
  phrases: string[];
  levels: Record<string, Severity | 'off'>;
}

export type Verdict = 'allow' | 'confirm' | 'block';

export interface Decision {
  verdict: Verdict;
  findings: Finding[];
}

export interface Receipt {
  version: 1;
  key: string;
  visibility: Visibility;
  actor: string;
  time: string;
  channel: 'panel' | 'rovo' | 'mcp';
  draft: string;
  audience: string;
  confidence: Confidence;
  external: number;
  internal: number;
  domains: string[];
  gaps: string[];
  verdict: Verdict;
  findings: { code: string; severity: Severity }[];
  acknowledged: boolean;
  comment?: string;
  seal: string;
}
