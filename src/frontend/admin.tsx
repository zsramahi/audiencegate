import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Box, CodeBlock, Button, Checkbox, HelperMessage, Link, LoadingButton, xcss, DynamicTable, Heading, Inline, Label, Lozenge, SectionMessage, Select, Stack, Tab, TabList, TabPanel, Tabs, Text, TextArea, Textfield } from '@forge/react';
import { invoke } from '@forge/bridge';
import { codes } from '../core/settings';
import type { Policy, Receipt, Severity } from '../core/types';

type Level = Severity | 'off';
interface Entry {
  receipt: Receipt;
  valid: boolean;
}

const call = <T,>(name: string, payload?: Record<string, unknown>) => invoke(name, payload) as Promise<T>;

const choices: { label: string; value: Level }[] = [
  { label: 'Block', value: 'block' },
  { label: 'Ask for confirmation', value: 'warn' },
  { label: 'Show as information', value: 'info' },
  { label: 'Off', value: 'off' }
];

const grade = { resolved: 'Resolved', bounded: 'Known limits', partial: 'Incomplete' };
const channel = { panel: 'Panel', rovo: 'Rovo', mcp: 'MCP' };
const column = xcss({ maxWidth: '720px', paddingBlockStart: 'space.200' });
const wide = xcss({ paddingBlockStart: 'space.200' });
const tile = xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius.200', padding: 'space.150', minWidth: '140px' });
const lines = (value: string) => value.split('\n').map((item) => item.trim()).filter(Boolean);

const Rules = () => {
  const [policy, setPolicy] = useState<Policy | undefined>();
  const [allowed, setAllowed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | undefined>();

  useEffect(() => {
    call<{ policy: Policy; admin: boolean }>('policy')
      .then((result) => {
        setPolicy(result.policy);
        setAllowed(result.admin);
      })
      .catch((error) => setNotice({ tone: 'error', text: `The policy could not be loaded: ${String(error)}` }));
  }, []);

  if (!policy) return notice ? <SectionMessage appearance="error"><Text>{notice.text}</Text></SectionMessage> : <Text>Loading policy…</Text>;

  const change = (patch: Partial<Policy>) => {
    setPolicy({ ...policy, ...patch });
    setNotice(undefined);
  };

  const store = async () => {
    setBusy(true);
    try {
      const result = await call<{ saved: boolean; policy?: Policy; detail?: string }>('save', { policy });
      if (result.saved && result.policy) {
        setPolicy(result.policy);
        setNotice({ tone: 'success', text: 'Policy saved. It applies to the next audience check.' });
      } else {
        setNotice({ tone: 'error', text: result.detail ?? 'The policy was not saved.' });
      }
    } catch (error) {
      setNotice({ tone: 'error', text: `Saving failed: ${String(error)}` });
    }
    setBusy(false);
  };

  return (
    <Box xcss={column}>
    <Stack space="space.200">
      <Text>These rules run on every audience check, in the panel, through Rovo and through MCP. They are evaluated by fixed code, not by a language model.</Text>
      {!allowed && <SectionMessage appearance="warning"><Text>Only Jira administrators can change the policy.</Text></SectionMessage>}
      <Heading as="h3">Recipients</Heading>
      <Stack space="space.050">
        <Label labelFor="domains">Trusted recipient domains, one per line</Label>
        <TextArea id="domains" value={policy.domains.join('\n')} onChange={(event: any) => change({ domains: lines(event.target.value) })} />
        <HelperMessage>The reporter's own domain is always trusted. Recipients from other domains trigger the domain check below.</HelperMessage>
      </Stack>
      <Stack space="space.050">
        <Label labelFor="limit">External recipient limit</Label>
        <Textfield id="limit" type="number" value={String(policy.limit)} onChange={(event: any) => change({ limit: Number(event.target.value) })} />
        <HelperMessage>A public reply that reaches more people than this triggers the recipient limit check.</HelperMessage>
      </Stack>
      <Checkbox
        label="Block public replies when part of the audience could not be read"
        isChecked={policy.strict}
        onChange={(event: any) => change({ strict: event.target.checked })}
      />
      <Heading as="h3">Reply content</Heading>
      <Stack space="space.050">
        <Label labelFor="hosts">Internal hosts, one per line</Label>
        <TextArea id="hosts" value={policy.hosts.join('\n')} onChange={(event: any) => change({ hosts: lines(event.target.value) })} />
        <HelperMessage>Links to these hosts in a public reply are reported as internal links.</HelperMessage>
      </Stack>
      <Stack space="space.050">
        <Label labelFor="phrases">Internal phrases, one per line</Label>
        <TextArea id="phrases" value={policy.phrases.join('\n')} onChange={(event: any) => change({ phrases: lines(event.target.value) })} />
        <HelperMessage>A public reply containing one of these phrases is reported as wording marked internal.</HelperMessage>
      </Stack>
      <Heading as="h3">What each check does</Heading>
      <DynamicTable
        head={{ cells: [{ key: 'check', content: 'Check' }, { key: 'level', content: 'Action' }] }}
        rows={codes.map((item) => {
          const level = policy.levels[item.code] ?? item.standard;
          return {
            key: item.code,
            cells: [
              { key: 'check', content: item.label },
              {
                key: 'level',
                content: (
                  <Select
                    options={choices}
                    value={choices.find((choice) => choice.value === level)}
                    onChange={(value: any) => change({ levels: { ...policy.levels, [item.code]: value.value } })}
                  />
                )
              }
            ]
          };
        })}
      />
      {notice && <SectionMessage appearance={notice.tone}><Text>{notice.text}</Text></SectionMessage>}
      <Inline>
        <LoadingButton appearance="primary" onClick={store} isLoading={busy} isDisabled={!allowed}>Save policy</LoadingButton>
      </Inline>
    </Stack>
    </Box>
  );
};

const Ledger = () => {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();
  const [state, setState] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading');
  const [exported, setExported] = useState(false);

  const load = async (from?: string) => {
    try {
      const page = await call<{ items: Entry[]; cursor?: string; denied?: boolean }>('ledger', { cursor: from });
      if (page.denied) return setState('denied');
      setEntries((current) => (from ? [...current, ...page.items] : page.items));
      setCursor(page.cursor);
      setState('ready');
    } catch {
      setState('error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (state === 'loading') return <Text>Loading receipts…</Text>;
  if (state === 'denied') return <SectionMessage appearance="warning"><Text>Only Jira administrators can view all receipts.</Text></SectionMessage>;
  if (state === 'error') return <SectionMessage appearance="error"><Text>Receipts could not be loaded.</Text></SectionMessage>;
  if (!entries.length) return <Text>No replies have been posted through AudienceGate yet.</Text>;

  const count = (test: (entry: Entry) => boolean) => entries.filter(test).length;
  const totals = [
    { label: cursor ? 'Receipts loaded' : 'Receipts', value: entries.length },
    { label: 'Public replies', value: count((entry) => entry.receipt.visibility === 'public') },
    { label: 'Internal notes', value: count((entry) => entry.receipt.visibility === 'internal') },
    { label: 'Posted after a warning', value: count((entry) => entry.receipt.verdict === 'confirm') },
    { label: 'Altered seals', value: count((entry) => !entry.valid) }
  ];

  return (
    <Box xcss={wide}>
    <Stack space="space.200">
      <Inline space="space.150" shouldWrap>
        {totals.map((total) => (
          <Box key={total.label} xcss={tile}>
            <Stack space="space.050">
              <Heading as="h2">{String(total.value)}</Heading>
              <Text>{total.label}</Text>
            </Stack>
          </Box>
        ))}
      </Inline>
      <Text>Each receipt records who could see a reply at the moment it was posted. The reply text is not stored, only its hash.</Text>
      <DynamicTable
        head={{
          cells: [
            { key: 'time', content: 'Posted' },
            { key: 'key', content: 'Request' },
            { key: 'kind', content: 'Type' },
            { key: 'via', content: 'Channel' },
            { key: 'reach', content: 'External' },
            { key: 'grade', content: 'Audience' },
            { key: 'verdict', content: 'Policy' },
            { key: 'seal', content: 'Seal' }
          ]
        }}
        rows={entries.map(({ receipt, valid }) => ({
          key: receipt.seal,
          cells: [
            { key: 'time', content: new Date(receipt.time).toLocaleString() },
            { key: 'key', content: <Link href={`/browse/${receipt.key}`}>{receipt.key}</Link> },
            { key: 'kind', content: <Lozenge appearance={receipt.visibility === 'public' ? 'inprogress' : 'default'}>{receipt.visibility === 'public' ? 'Public reply' : 'Internal note'}</Lozenge> },
            { key: 'via', content: channel[receipt.channel] },
            { key: 'reach', content: String(receipt.external) },
            { key: 'grade', content: grade[receipt.confidence] },
            { key: 'verdict', content: receipt.verdict === 'allow' ? 'Passed' : receipt.acknowledged ? 'Confirmed warnings' : 'Warnings' },
            { key: 'seal', content: <Lozenge appearance={valid ? 'success' : 'removed'}>{valid ? receipt.seal.slice(0, 12) : 'Altered'}</Lozenge> }
          ]
        }))}
        rowsPerPage={20}
      />
      <Inline space="space.100">
        {cursor && <Button onClick={() => load(cursor)}>Load older receipts</Button>}
        {entries.length > 0 && <Button onClick={() => setExported(!exported)}>{exported ? 'Hide export' : cursor ? 'Export loaded receipts as JSON' : 'Export receipts as JSON'}</Button>}
      </Inline>
      {exported && (
        <Stack space="space.100">
          <Text>Copy this to keep a record outside Jira. Receipts are deleted when the app is uninstalled.</Text>
          <CodeBlock language="json" text={JSON.stringify(entries.map((entry) => entry.receipt), null, 2)} />
        </Stack>
      )}
    </Stack>
    </Box>
  );
};

const App = () => (
  <Tabs id="audiencegate">
    <TabList>
      <Tab>Policy</Tab>
      <Tab>Receipts</Tab>
    </TabList>
    <TabPanel><Rules /></TabPanel>
    <TabPanel><Ledger /></TabPanel>
  </Tabs>
);

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
