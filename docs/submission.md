# Codegeist 2026 submission

**Name:** AudienceGate

**Category:** Apps for Business Teams. Bonus: Best Agents, Best MCP, Best Teamwork Graph integration.

**Video:** https://youtu.be/4cr6EfMaHPM

**Tagline:** See who will read a support reply before you send it.

## Inspiration

In Jira Service Management a reply to a customer can reach the reporter, every request participant and every member of every organisation the request is shared with. The comment box shows none of them. Agents find out who received a message after it has been sent.

## What it does

- Lists the people who can see a reply or an internal note before it is posted, with the reason each person is included.
- Checks the draft for credentials, names of other customer organisations, internal links, other projects' work item keys and internal wording.
- Posts through the Service Desk API only when the audience is the one the agent reviewed. If the audience changed in between, it refuses and shows the new one.
- Stores a sealed receipt for every post: audience fingerprint, counts, findings, who posted and through which channel. The reply text is not stored.
- Gives the same gate to a Rovo agent and to MCP clients: check the audience, post a checked reply, read related context.
- Reads the goals linked to the request and the asking user's teams from Teamwork Graph.

## What it does not claim

- It does not intercept the native Jira comment box. It gates replies posted through AudienceGate.
- It does not claim an exact audience. Every read that fails or is incomplete is shown as a gap, and the result is labelled resolved, known limits or incomplete.
- Notification settings, automation rules, webhooks and other apps are outside what Atlassian exposes to apps, and the panel says so.

## How we built it

Forge, TypeScript, UI Kit. A pure rules core with no Forge imports and no language model decides the audience and the verdict, so the same input always gives the same result. One publish function serves the panel, the Rovo actions and the MCP tools. No customer data leaves Atlassian.

## Verified on a live site

- Service Desk REST: 29 of 29 probe steps, including an internal note that the customer-visible comment list excludes.
- Deployed Forge app: posted a public reply and an internal note with receipts.
- Teamwork Graph: a curated query in user context returned the user's teams and no goals for the demo request, which has none linked.
- Clean install: a fresh environment deployed and installed on the site in one pass with no manual steps.
- Seeder: run three times in a row, site state identical afterwards.
- Runs on Atlassian: the deployed build is reported eligible.
- 46 automated tests on the rules core and the posting gate.
- Issue panel in the browser: clean post with receipt, three-recipient confirmation, blocked foreign organisation, blocked and masked credential, refusal after a participant was added between review and post, internal note absent from the customer-visible comment list.
- Admin page in the browser: a saved trusted domain survived a reload and changed the next verdict; the receipts ledger lists posts from panel, Rovo and MCP.
- Rovo agent: audience check, a public post through Rovo's own confirmation card, refusal of a blocked draft.
- MCP: an external client connected over OAuth, listed three tools and called each; a post was made, and a blocked draft and a wrong fingerprint were refused.

- Production: the app is deployed and installed in the production environment; the panel flows, the admin page with receipt export and the Rovo audience check were repeated there.

Full table with screenshots: `docs/results.md`. Raw MCP responses: `docs/evidence`.

## Not verified

- The admin page as a non-admin user; the restriction is enforced on the server and covered by code review only.
- Internal-note exclusion in the customer portal UI; it was checked through the customer-visible REST list.
- The "incomplete audience" states in the browser; no demo request produces them. They are covered by automated tests.
- MCP tools inside Rovo Studio; the external client route was used instead.
- On the production install, these were not repeated: audience-change refusal, the Rovo post and refusal, the Teamwork Graph question and the external MCP session. They were verified on the development install of the same code.

## Try it

1. `forge deploy -e production` and `forge install` into Jira on a site with Jira Service Management.
2. `site=https://<site>.atlassian.net npm run seed` to create three demo requests.
3. Open a seeded request, open the AudienceGate panel, type a reply and press "Check audience".
4. Jira settings, Apps, AudienceGate for the policy and the receipts.
5. In Rovo chat pick the AudienceGate agent and ask "Who will see a public reply on AGD-3?".
6. For MCP, a site admin turns on "Expose tools to MCP-compatible apps" for AudienceGate under Atlassian Administration, Connected apps, then a client connects to `https://mcp.atlassian.com/forge/<app id>`.

## Scopes and why

| Scope | Used for |
|---|---|
| `read:jira-work` | Reporter, security level and organisations field of the request |
| `read:jira-user` | Internal users who can browse the request |
| `read:servicedesk-request` | Request participants |
| `write:servicedesk-request` | Posting the reply or internal note |
| `manage:servicedesk-customer` | Organisation names and members |
| `storage:app` | Policy and receipts |
| `read:graph:*` (user, team, work item, goal) | Teams and goals linked to the request |

## What's next

Per-project policies, receipt export, and a portal-side view for customers of who is included on their request.
