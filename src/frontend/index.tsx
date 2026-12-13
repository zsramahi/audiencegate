import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Box, Button, Checkbox, DynamicTable, Heading, Inline, List, ListItem, LoadingButton, Lozenge, SectionMessage, Select, Stack, Text, TextArea, xcss } from '@forge/react';
import { invoke, view } from '@forge/bridge';
import type { Audience, Decision, Receipt, Severity } from '../core/types';

interface Review {
  audience: Audience;
  decision: Decision;
}

interface Outcome {
  posted: boolean;
  detail?: string;
  receipt?: Receipt;
  review: Review;
}

interface Entry {
  receipt: Receipt;
  valid: boolean;
}

const options = [
  { label: 'Public reply to customer', value: 'public' },
  { label: 'Internal note', value: 'internal' }
];

const call = <T,>(name: string, payload?: Record<string, unknown>) => invoke(name, payload) as Promise<T>;

const tone: Record<Severity, 'information' | 'warning' | 'error'> = { info: 'information', warn: 'warning', block: 'error' };
const grade = { resolved: 'success', bounded: 'moved', partial: 'removed' } as const;
const wording = {
  resolved: 'Audience resolved',
  bounded: 'Audience listed with known limits',
  partial: 'Audience incomplete'
};
const verdicts = {
  allow: { look: 'success', text: 'Policy passed' },
  confirm: { look: 'moved', text: 'Confirmation needed' },
  block: { look: 'removed', text: 'Blocked by policy' }
} as const;
const reasons: Record<string, string> = { reporter: 'Reporter', participant: 'Request participant' };

const card = xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius.200', padding: 'space.200' });
const quiet = xcss({ color: 'color.text.subtlest' });

const people = (count: number, noun: string) => (noun === 'person' ? `${count} ${count === 1 ? 'person' : 'people'}` : `${count} ${noun}${count === 1 ? '' : 's'}`);
const reason = (source: string) => (source.startsWith('organisation:') ? `Member of ${source.slice(13)}` : reasons[source] ?? source);

const headline = (audience: Audience) => {
  const floor = audience.confidence === 'partial' ? 'At least ' : '';
  if (audience.visibility === 'internal') return `Only your team will see this note`;
  if (audience.external === 0) return `${floor}no one outside your team will see this reply`;
  return `${floor}${people(audience.external, 'person')} outside your team will see this reply`;
};

const inside = (audience: Audience) => {
  const floor = audience.confidence === 'partial' ? 'at least ' : '';
  return `Inside your team, ${floor}${people(audience.internal, 'agent or collaborator')} with access to this project can see it.`.replace('agent or collaborators', 'agents and collaborators');
};

const App = () => {
  const [draft, setDraft] = useState('');
  const [visibility, setVisibility] = useState(options[0]);
  const [review, setReview] = useState<Review | undefined>();
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState<'check' | 'send' | undefined>();
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; title: string; text: string } | undefined>();
  const [history, setHistory] = useState<Entry[]>([]);
  const [limits, setLimits] = useState(false);
  const [ledger, setLedger] = useState(false);

  const load = () => call<Entry[]>('receipts').then((list) => { setHistory(list); return list; }).catch(() => { setHistory([]); return [] as Entry[]; });
  useEffect(() => {
    load().then((list) => {
      const latest = list[0]?.receipt;
      if (!latest || latest.channel !== 'panel' || Date.now() - Date.parse(latest.time) > 60000) return;
      setNotice({ tone: 'success', title: `${latest.visibility === 'public' ? 'Reply' : 'Internal note'} posted`, text: `Comment ${latest.comment} was posted and receipt ${latest.seal.slice(0, 12)} was saved.` });
      setLedger(true);
    });
  }, []);

  const edit = (value: string) => {
    setDraft(value);
    setReview(undefined);
    setAcknowledged(false);
  };

  const check = async () => {
    setBusy('check');
    setNotice(undefined);
    try {
      setReview(await call<Review>('review', { draft, visibility: visibility.value }));
      setAcknowledged(false);
    } catch (error) {
      setNotice({ tone: 'error', title: 'The audience check failed', text: String(error) });
    }
    setBusy(undefined);
  };

  const send = async () => {
    if (!review) return;
    setBusy('send');
    try {
      const outcome = await call<Outcome>('publish', { draft, visibility: visibility.value, acknowledged, fingerprint: review.audience.fingerprint });
      if (outcome.posted) {
        const kind = outcome.receipt?.visibility === 'public' ? 'Reply' : 'Internal note';
        setNotice({ tone: 'success', title: `${kind} posted`, text: `Comment ${outcome.receipt?.comment} was posted and receipt ${outcome.receipt?.seal.slice(0, 12)} was saved.` });
        setDraft('');
        setReview(undefined);
        setLedger(true);
        load();
        view.refresh().catch(() => undefined);
      } else {
        setNotice({ tone: 'error', title: 'Nothing was posted', text: outcome.detail ?? 'The reply was not posted.' });
        setReview(outcome.review);
        setAcknowledged(false);
      }
    } catch (error) {
      setNotice({ tone: 'error', title: 'Posting failed', text: String(error) });
    }
    setBusy(undefined);
  };

  const audience = review?.audience;
  const decision = review?.decision;
  const outside = audience?.members.filter((member) => member.external) ?? [];
  const home = outside.find((member) => member.sources.includes('reporter'))?.domain;
  const open = audience?.visibility === 'public';

  return (
    <Stack space="space.200">
      <Select options={options} value={visibility} onChange={(value: any) => { setVisibility(value); setReview(undefined); setAcknowledged(false); }} />
      <TextArea value={draft} onChange={(event: any) => edit(event.target.value)} placeholder="Write the reply here, then check who will see it." />
      <Inline space="space.100" alignBlock="center">
        <LoadingButton appearance={review ? 'default' : 'primary'} onClick={check} isLoading={busy === 'check'} isDisabled={busy === 'send' || !draft.trim()}>
          {review ? 'Check again' : 'Check audience'}
        </LoadingButton>
        {!review && <Box xcss={quiet}><Text>Nothing is posted until you confirm.</Text></Box>}
      </Inline>
      {notice && <SectionMessage appearance={notice.tone} title={notice.title}><Text>{notice.text}</Text></SectionMessage>}
      {audience && decision && (
        <Box xcss={card}>
          <Stack space="space.200">
            <Stack space="space.100">
              <Heading as="h3">{headline(audience)}</Heading>
              <Inline space="space.100" alignBlock="center" shouldWrap>
                <Lozenge appearance={verdicts[decision.verdict].look}>{verdicts[decision.verdict].text}</Lozenge>
                <Lozenge appearance={grade[audience.confidence]}>{wording[audience.confidence]}</Lozenge>
              </Inline>
              <Text>{inside(audience)}</Text>
            </Stack>
            {decision.findings.map((finding) => (
              <SectionMessage key={finding.code} appearance={tone[finding.severity]} title={finding.message}>
                {finding.evidence.length > 0 && <Text>{finding.evidence.join(', ')}</Text>}
              </SectionMessage>
            ))}
            {audience.gaps.length > 0 && (
              <SectionMessage appearance="warning" title="What could not be verified">
                <List type="unordered">{audience.gaps.map((gap) => <ListItem key={gap.code}>{gap.detail}</ListItem>)}</List>
              </SectionMessage>
            )}
            {open && outside.length > 0 && (
              <DynamicTable
                head={{ cells: [{ key: 'name', content: 'Recipient' }, { key: 'domain', content: 'Email domain' }, { key: 'via', content: 'Why they see it' }] }}
                rows={outside.map((member) => ({
                  key: member.id,
                  cells: [
                    { key: 'name', content: member.name },
                    { key: 'domain', content: !member.domain ? <Lozenge appearance="moved">Hidden</Lozenge> : home && member.domain !== home ? <Lozenge appearance="moved">{member.domain}</Lozenge> : member.domain },
                    { key: 'via', content: member.sources.map(reason).join(', ') }
                  ]
                }))}
                rowsPerPage={10}
              />
            )}
            {open && audience.segments.some((segment) => !segment.complete) && (
              <SectionMessage appearance="warning" title="Some groups were only partly read">
                <List type="unordered">
                  {audience.segments.filter((segment) => !segment.complete).map((segment, index) => (
                    <ListItem key={index}>{segment.source === 'organisation' ? `Organisation ${segment.label}` : segment.label}: {people(segment.count, 'person')} read so far</ListItem>
                  ))}
                </List>
              </SectionMessage>
            )}
            {decision.verdict === 'confirm' && (
              <Checkbox label="I reviewed the audience and the warnings above" isChecked={acknowledged} onChange={(event: any) => setAcknowledged(event.target.checked)} />
            )}
            {decision.verdict === 'block' ? (
              <Text>Edit the reply to remove the blocked content, then check again.</Text>
            ) : (
              <Inline space="space.100" alignBlock="center">
                <LoadingButton appearance={open ? 'warning' : 'primary'} onClick={send} isLoading={busy === 'send'} isDisabled={busy === 'check' || (decision.verdict === 'confirm' && !acknowledged)}>
                  {open ? `Post to ${people(audience.external, 'external recipient')}` : 'Post internal note'}
                </LoadingButton>
                <Box xcss={quiet}><Text>The audience is checked again at the moment of posting.</Text></Box>
              </Inline>
            )}
            <Stack space="space.050">
              <Inline><Button appearance="subtle" spacing="compact" onClick={() => setLimits(!limits)}>{limits ? 'Hide the limits of this check' : 'Show the limits of this check'}</Button></Inline>
              {limits && <List type="unordered">{audience.caveats.map((caveat, index) => <ListItem key={index}>{caveat}</ListItem>)}</List>}
            </Stack>
          </Stack>
        </Box>
      )}
      {history.length > 0 && (
        <Stack space="space.100">
          <Inline><Button appearance="subtle" spacing="compact" onClick={() => setLedger(!ledger)}>{ledger ? 'Hide receipts' : `Show ${people(history.length, 'receipt')} for this request`}</Button></Inline>
          {ledger && (
            <DynamicTable
              head={{ cells: [{ key: 'time', content: 'Posted' }, { key: 'kind', content: 'Type' }, { key: 'reach', content: 'External' }, { key: 'via', content: 'Channel' }, { key: 'seal', content: 'Seal' }] }}
              rows={history.map(({ receipt, valid }) => ({
                key: receipt.seal,
                cells: [
                  { key: 'time', content: new Date(receipt.time).toLocaleString() },
                  { key: 'kind', content: <Lozenge appearance={receipt.visibility === 'public' ? 'inprogress' : 'default'}>{receipt.visibility === 'public' ? 'Public reply' : 'Internal note'}</Lozenge> },
                  { key: 'reach', content: String(receipt.external) },
                  { key: 'via', content: { panel: 'Panel', rovo: 'Rovo', mcp: 'MCP' }[receipt.channel] },
                  { key: 'seal', content: <Lozenge appearance={valid ? 'success' : 'removed'}>{valid ? receipt.seal.slice(0, 12) : 'Altered'}</Lozenge> }
                ]
              }))}
              rowsPerPage={5}
            />
          )}
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
