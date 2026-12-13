import api from '@forge/api';

export interface Graph {
  state: 'ok' | 'empty' | 'error';
  detail: string;
  teams: { id: string; name?: string }[];
  goals: { id: string; name?: string }[];
  raw?: unknown;
}

type Runner = (query: string, variables?: Record<string, unknown>) => Promise<any>;

export const asuser: Runner = async (query, variables) => (await api.asUser().requestTeamworkGraph(query, variables)).json();

export async function echo(run: Runner): Promise<any> {
  return run('query audiencegate_echo { echo(myString: "audiencegate") }');
}

const teams = `query audiencegate_teams($userId: ID!) {
  atlassianUserInTeams(userId: $userId, first: 10) {
    edges { node { __typename ... on AtlassianTeam { id displayName } } }
  }
}`;

const goals = `query audiencegate_goals($id: ID!) {
  jiraWorkItemGoals(id: $id, first: 10) {
    edges { node { __typename ... on AtlassianGoal { id name } } }
  }
}`;

export async function context(run: Runner, account: string, cloud: string, issue: string): Promise<Graph> {
  try {
    const [first, second] = await Promise.all([
      run(teams, { userId: `ari:cloud:identity::user/${account}` }),
      run(goals, { id: `ari:cloud:jira:${cloud}:issue/${issue}` })
    ]);
    const errors = [...(first.errors ?? []), ...(second.errors ?? [])];
    const list = (body: any, field: string, name: string) =>
      (body.data?.[field]?.edges ?? []).map((edge: any) => ({ id: edge.node?.id, name: edge.node?.[name] })).filter((item: any) => item.id);
    const found = { teams: list(first, 'atlassianUserInTeams', 'displayName'), goals: list(second, 'jiraWorkItemGoals', 'name') };
    if (errors.length && !found.teams.length && !found.goals.length) {
      return { state: 'error', detail: errors.map((item: any) => item.message).join('; '), teams: [], goals: [], raw: { first, second } };
    }
    const empty = !found.teams.length && !found.goals.length;
    return {
      state: empty ? 'empty' : 'ok',
      detail: empty ? 'Teamwork Graph returned no linked teams or goals. Missing scopes or missing data both produce an empty result.' : 'Linked context from Teamwork Graph.',
      ...found
    };
  } catch (error) {
    return { state: 'error', detail: error instanceof Error ? error.message : String(error), teams: [], goals: [] };
  }
}
