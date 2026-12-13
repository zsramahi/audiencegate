# audiencegate

A Jira app that proves exactly who can see a support reply before it is sent.

Built on Atlassian Forge for Jira Service Management, for Codegeist 2026.

Demo video: https://youtu.be/4cr6EfMaHPM

## What it does

- Lists every person who will see a reply, with the reason each one is included.
- Checks the draft against policy: other customers named, credentials, internal links, foreign email domains, audience size.
- Blocks, asks for confirmation, or passes. The rules are fixed code, not a language model.
- Checks the audience again at the moment of posting and refuses if it changed.
- Posts public replies and true internal notes through the Service Desk API.
- Stores a sealed receipt for every post. The reply text itself is never stored.
- Offers the same gate to Rovo agents and to MCP clients.
- Adds Teamwork Graph context: goals linked to the request and the teams of the person asking.

## What it does not do

- It does not intercept the native Jira comment box. Only replies sent through the AudienceGate panel, the Rovo agent or the MCP tools are checked.
- It does not see notification settings, automation rules, webhooks or other apps. The panel lists these limits next to every result.
- Where Jira hides part of the audience, the result is marked incomplete instead of guessed.

## Install

You need Node 22, an Atlassian site with Jira Service Management, and the Forge CLI.

```
npm install -g @forge/cli
git clone https://github.com/zsramahi/audiencegate
cd audiencegate
npm install
forge login
forge register
forge deploy --non-interactive -e development
forge install --non-interactive -e development --site <site>.atlassian.net --product jira --confirm-scopes
```

`forge register` gives the app a new id under your own account and writes it to `manifest.yml`.

## Demo data

```
export FORGE_EMAIL=<your Atlassian email>
export FORGE_API_TOKEN=<your Atlassian API token>
site=https://<site>.atlassian.net project=<service project key> npm run seed
```

The service project must already exist. The seeder adds three requests to it, with customers, organisations and participants. It can be run repeatedly without creating duplicates.

| Request | Shows |
|---|---|
| Invoice export fails for March | One recipient, policy passes |
| Shipment tracking shows wrong depot | Three recipients, one from a partner domain, confirmation needed |
| API rate limit raised without notice | A reply naming another customer is blocked |

## Try it

1. Open a seeded request and find the AudienceGate panel.
2. Write a reply, choose public reply or internal note, and check the audience.
3. Post. The receipt appears under the panel and in Jira settings, Apps, AudienceGate.
4. In Rovo chat, pick the AudienceGate agent and ask who would see a reply on a request.
5. For MCP clients, an organisation admin enables "Expose tools to MCP-compatible apps" for the app in Atlassian Administration, Connected apps.

## Develop

```
npm test
npm run check
forge lint
```

| Path | Purpose |
|---|---|
| `src/core` | Audience resolution, draft scan, policy and receipts. No Forge imports. |
| `src/jira` | Reads request facts and posts comments. |
| `src/graph` | Teamwork Graph queries. |
| `src/resolvers` | Backend for the panel and the admin page. |
| `src/actions` | Rovo actions, also exposed as MCP tools. |
| `src/frontend` | Issue panel and admin page. |
| `skills` | Rovo skill instructions. |
| `seed` | Demo data seeder. |
| `probe` | REST probe and the evidence it collected. |
| `docs` | Verification results, evidence, submission text, privacy, support and terms drafts. |

## Verification

What was tested on a live site, and what was not, is in [docs/results.md](docs/results.md).

## License

MIT
