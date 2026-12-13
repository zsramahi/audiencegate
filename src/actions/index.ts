import api, { route } from '@forge/api';
import type { Visibility } from '../core';
import { publish, review, type Review } from '../jira/post';
import { site } from '../jira/site';
import { asuser, context as graph } from '../graph/context';

interface Call {
  issueKey?: string;
  draft?: string;
  visibility?: string;
  acknowledged?: boolean;
  fingerprint?: string;
  context?: { cloudId?: string; jira?: { url?: string; issueKey?: string; issueId?: string | number } };
}

interface Frame {
  principal?: { accountId?: string };
  accountId?: string;
}

const visibility = (value: unknown): Visibility => (String(value).toLowerCase() === 'internal' ? 'internal' : 'public');

function key(call: Call): string {
  const value = String(call.issueKey ?? call.context?.jira?.issueKey ?? '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9]+-\d+$/.test(value)) throw new Error('A valid request key such as SUP-12 is required.');
  return value;
}

function summary(checked: Review) {
  const { audience, decision } = checked;
  return {
    visibility: audience.visibility,
    confidence: audience.confidence,
    externalRecipients: audience.external,
    internalViewers: audience.internal,
    externalDomains: audience.domains,
    segments: audience.segments.map((item) => ({ source: item.source, label: item.label, count: item.count, complete: item.complete })),
    externalPeople: audience.members.filter((member) => member.external).map((member) => ({ name: member.name, domain: member.domain ?? 'hidden', via: member.sources })),
    gaps: audience.gaps.map((gap) => gap.detail),
    caveats: audience.caveats,
    verdict: decision.verdict,
    findings: decision.findings.map((finding) => ({ code: finding.code, severity: finding.severity, message: finding.message, evidence: finding.evidence })),
    fingerprint: audience.fingerprint
  };
}

export async function check(call: Call) {
  try {
    const checked = await review(api.asUser(), await site(call.context?.jira?.url), key(call), String(call.draft ?? ''), visibility(call.visibility));
    return summary(checked);
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

async function send(call: Call, frame: Frame, channel: 'rovo' | 'mcp') {
  try {
    const actor = frame?.principal?.accountId ?? frame?.accountId;
    if (!actor) return { posted: false, reason: 'A signed-in user is required to post a reply.' };
    if (!call.fingerprint) return { posted: false, reason: 'Run the audience check first and pass its fingerprint, so the reply is posted to the audience the user reviewed.' };
    const outcome = await publish(api.asUser(), api.asUser(), {
      site: await site(call.context?.jira?.url),
      key: key(call),
      draft: String(call.draft ?? ''),
      visibility: visibility(call.visibility),
      acknowledged: call.acknowledged === true,
      fingerprint: call.fingerprint,
      actor,
      channel
    });
    if (outcome.posted) {
      return { posted: true, commentId: outcome.receipt.comment, receiptSeal: outcome.receipt.seal, ...summary(outcome.review) };
    }
    return { posted: false, reason: outcome.detail, code: outcome.reason, ...summary(outcome.review) };
  } catch (error) {
    return { posted: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

export const post = (call: Call, frame: Frame) => send(call, frame, 'rovo');

export const tool = (call: Call, frame: Frame) => send(call, frame, 'mcp');

export async function related(call: Call, frame: Frame) {
  const actor = frame?.principal?.accountId ?? frame?.accountId;
  const cloud = call.context?.cloudId;
  if (!actor || !cloud) return { state: 'error', detail: 'Your account or site could not be identified.' };
  let request: string;
  try {
    request = key(call);
  } catch (error) {
    return { state: 'error', detail: error instanceof Error ? error.message : String(error) };
  }
  const found = await api.asUser().requestJira(route`/rest/api/3/issue/${request}?fields=summary`);
  if (!found.ok) return { state: 'error', detail: `Request ${request} could not be read (HTTP ${found.status}).` };
  const issue = String((await found.json()).id);
  const result = await graph(asuser, actor, cloud, issue);
  return {
    state: result.state,
    detail: result.detail,
    request,
    goalslinkedtorequest: result.goals,
    teamsofcurrentuser: result.teams,
    note: 'teamsofcurrentuser lists the teams the person asking belongs to. They are not teams linked to the request. goalslinkedtorequest lists goals linked to the request itself.'
  };
}
