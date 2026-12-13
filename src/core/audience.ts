import { digest } from './hash';
import type { Audience, Confidence, Facts, Gap, Member, Person, Segment, Source, Visibility } from './types';

export const caveats = [
  'Email notification delivery depends on notification settings and customer preferences that Atlassian does not expose to apps.',
  'Automation rules, webhooks and other apps can forward comments to recipients outside this list.',
  'Customers can forward notification emails; mailbox-level access is not visible to Jira.',
  'The audience is a snapshot at the time of the check and can change after posting.'
];

export function domain(email?: string): string | undefined {
  const at = email ? email.lastIndexOf('@') : -1;
  return at > 0 ? email!.slice(at + 1).toLowerCase() : undefined;
}

export function resolve(facts: Facts, visibility: Visibility): Audience {
  const map = new Map<string, Member>();
  const segments: Segment[] = [];
  const gaps: Gap[] = [];

  const add = (person: Person, source: string, external: boolean) => {
    const found = map.get(person.id);
    if (found) {
      if (!found.sources.includes(source)) found.sources.push(source);
      if (!found.email && person.email) {
        found.email = person.email;
        found.domain = domain(person.email);
      }
      return;
    }
    map.set(person.id, { ...person, sources: [source], domain: domain(person.email), external });
  };

  const segment = (source: Source, label: string, count: number, complete: boolean, ref?: string) => {
    segments.push({ source, label, count, complete, ref });
  };

  if (facts.agents.state === 'ok') {
    for (const person of facts.agents.value) add(person, 'agent', false);
    segment('agent', 'Agents and collaborators with project access', facts.agents.total ?? facts.agents.value.length, facts.agents.complete);
    if (!facts.agents.complete) {
      gaps.push({ code: 'agentspartial', detail: 'The list of internal users with access to this project is incomplete.', blocking: false });
    }
  } else {
    segment('agent', 'Agents and collaborators with project access', 0, false);
    gaps.push({ code: 'agentsunread', detail: `Internal users with project access could not be read: ${facts.agents.reason}`, blocking: visibility === 'internal' });
  }

  if (facts.security.state === 'ok') {
    if (facts.security.value) {
      gaps.push({ code: 'securitylevel', detail: `Issue security level "${facts.security.value}" restricts who can view this request; level membership is not resolved.`, blocking: false });
    }
  } else {
    gaps.push({ code: 'securityunread', detail: `Issue security level could not be read: ${facts.security.reason}`, blocking: false });
  }

  if (visibility === 'public') {
    if (facts.reporter.state === 'ok') {
      add(facts.reporter.value, 'reporter', true);
      segment('reporter', 'Reporter', 1, true);
    } else {
      segment('reporter', 'Reporter', 0, false);
      gaps.push({ code: 'reporterunread', detail: `The reporter could not be read: ${facts.reporter.reason}`, blocking: true });
    }

    if (facts.participants.state === 'ok') {
      for (const person of facts.participants.value) add(person, 'participant', true);
      segment('participant', 'Request participants', facts.participants.total ?? facts.participants.value.length, facts.participants.complete);
      if (!facts.participants.complete) {
        gaps.push({ code: 'participantspartial', detail: 'Only part of the request participant list was read.', blocking: true });
      }
    } else {
      segment('participant', 'Request participants', 0, false);
      gaps.push({ code: 'participantsunread', detail: `Request participants could not be read: ${facts.participants.reason}`, blocking: true });
    }

    if (facts.orgs.state === 'ok') {
      if (!facts.orgs.complete) {
        gaps.push({ code: 'orgspartial', detail: 'Only part of the organisations shared on this request was read.', blocking: true });
      }
      for (const org of facts.orgs.value) {
        if (org.members.state === 'ok') {
          for (const person of org.members.value) add(person, `organisation:${org.name}`, true);
          segment('organisation', org.name, org.members.total ?? org.members.value.length, org.members.complete, org.id);
          if (!org.members.complete) {
            gaps.push({ code: 'memberspartial', detail: `Only part of the members of organisation "${org.name}" was read.`, blocking: true });
          }
        } else {
          segment('organisation', org.name, 0, false, org.id);
          gaps.push({ code: 'membersunread', detail: `Members of organisation "${org.name}" could not be read: ${org.members.reason}`, blocking: true });
        }
      }
    } else {
      gaps.push({ code: 'orgsunread', detail: `Organisations shared on this request could not be read: ${facts.orgs.reason}`, blocking: true });
    }
  }

  const members = [...map.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const member of members) member.sources.sort();
  const outside = members.filter((member) => member.external);
  const hidden = outside.filter((member) => !member.email);
  if (hidden.length) {
    gaps.push({ code: 'emailhidden', detail: `${hidden.length} external recipient(s) have no visible email address, so their domain cannot be checked.`, blocking: false });
  }
  const inactive = outside.filter((member) => member.active === false);
  if (inactive.length) {
    gaps.push({ code: 'inactive', detail: `${inactive.length} external recipient(s) are deactivated accounts and may not receive the reply.`, blocking: false });
  }

  const confidence: Confidence = gaps.some((gap) => gap.blocking) ? 'partial' : gaps.length ? 'bounded' : 'resolved';
  const domains = [...new Set(outside.map((member) => member.domain).filter((item): item is string => !!item))].sort();
  const fingerprint = digest({
    key: facts.key,
    visibility,
    members: members.map((member) => ({ id: member.id, external: member.external, sources: member.sources })),
    segments,
    gaps: gaps.map((gap) => gap.code).sort()
  });

  return {
    visibility,
    members,
    segments,
    external: outside.length,
    internal: members.length - outside.length,
    domains,
    confidence,
    gaps,
    caveats,
    fingerprint
  };
}
