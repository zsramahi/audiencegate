import type { Facts, Org, Person, Read } from '../src/core';

export const ok = <T,>(value: T, complete = true): Read<T> => ({ state: 'ok', value, complete });

export const person = (id: string, name: string, email?: string, kind: Person['kind'] = 'customer'): Person => ({ id, name, email, kind, active: true });

export const ada = person('c1', 'Ada Reyes', 'ada@acme.example');
export const ben = person('c2', 'Ben Okoro', 'ben@acme.example');
export const cyd = person('c3', 'Cyd Marsh', 'cyd@partner.example');
export const agent = person('a1', 'Sam Agent', 'sam@northwind.example', 'atlassian');

export const acme: Org = { id: '10', name: 'Acme Corp', members: ok([ada, ben]) };

export function facts(change: Partial<Facts> = {}): Facts {
  return {
    site: 'https://northwind.atlassian.net',
    key: 'SUP-7',
    project: 'SUP',
    reporter: ok(ada),
    participants: ok([cyd]),
    orgs: ok([acme]),
    agents: ok([agent]),
    security: ok(null),
    knownorgs: ok(['Acme Corp', 'Globex Ltd']),
    ...change
  };
}

export const context = { site: 'https://northwind.atlassian.net', project: 'SUP', knownorgs: ['Acme Corp', 'Globex Ltd'] };
