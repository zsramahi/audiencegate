# Marketplace listing pack

Copy and assets for the Atlassian Marketplace listing. Every claim below maps to a row in `docs/results.md`. Image sizes follow Atlassian's listing guidance as last read (logo 144x144, banner 1120x548, highlights 1840x900); confirm them in the partner portal before upload.

## Basics

| Field | Value |
|---|---|
| App name | AudienceGate for Jira Service Management |
| Tagline | See who will read a support reply before you send it |
| Hosting | Cloud, Forge |
| Product | Jira Service Management |
| Categories | IT & helpdesk, Security & compliance |
| Keywords | customer support, data leak prevention, audit, Rovo, service desk |
| Runs on Atlassian | Eligible, as reported by `forge deploy` for the current build |
| Payment model | Free |

## Summary

AudienceGate lists everyone who can see a reply on a service request before it is posted, checks the draft for leaks, posts only to the audience you reviewed and keeps a sealed receipt.

## Highlights

| # | Title | Text | Image |
|---|---|---|---|
| 1 | Know the audience before you send | Reporter, participants and organisation members are listed with the reason each one is included. A recipient from another email domain needs explicit confirmation. | `assets/listing/highlight1.png` |
| 2 | Stop leaks, not replies | Fixed rules block credentials and the names of other customers, and flag internal links and wording. No language model reads the draft and no customer data leaves Atlassian. | `assets/listing/highlight2.png` |
| 3 | A receipt for every post | Each reply posted from the panel, the Rovo agent or an MCP client stores who could see it, what was flagged and who sent it. The reply text is never stored. | `assets/listing/highlight3.png` |

## More details

In Jira Service Management a public reply can reach the reporter, every request participant and every member of every organisation the request is shared with. The comment box shows none of them.

AudienceGate adds a panel to the request where an agent writes the reply and presses "Check audience". The panel then shows:

- how many people outside the team will see the reply, and who they are
- why each person is included: reporter, participant, or member of a named organisation
- each recipient's email domain, with domains that differ from the reporter's highlighted
- policy findings on the draft: credentials, names of other customer organisations, internal links, work item keys from other projects, email addresses of people outside the audience, wording marked internal
- anything that could not be read, listed as a gap, and a label saying whether the audience is resolved, has known limits or is incomplete

Posting happens through the Service Desk API. The audience is resolved again at the moment of posting; if it differs from the one that was reviewed, nothing is posted and the new audience is shown.

Internal notes go through the same panel and are posted as internal comments.

Administrators set trusted domains, a recipient limit, internal hosts and phrases, and whether each check blocks, asks for confirmation or is off. They also get a ledger of receipts with a seal check that detects altered entries.

The same check and post are available to a Rovo agent and, when a site admin enables it, to MCP clients. A third tool reads goals linked to the request and the asking user's teams from Teamwork Graph.

### What the app does not do

- It does not intercept the native Jira comment box. It covers replies posted through AudienceGate.
- It does not claim an exact audience. Notification settings, automation rules, webhooks and other apps are outside what Atlassian exposes to apps, and the panel says so.

## Privacy and security tab

| Question | Answer |
|---|---|
| Does the app store data outside Atlassian? | No. Policy and receipts are in Forge storage. |
| Does the app send data to third parties? | No. The manifest declares no external egress. |
| Does the app use AI or a language model on customer data? | No. Audience and policy decisions are fixed code. The Rovo agent is Atlassian's and calls the same code. |
| What is stored? | The policy, and one receipt per post: request key, visibility, account id of the sender, time, channel, hash of the reply, audience fingerprint, recipient counts, recipient email domains, gap codes, finding codes and severities, comment id, seal. |
| Is the reply text stored? | No, only a SHA-256 hash. |
| Does the app log customer data? | No. The app code writes no logs. |
| Data retention | Receipts are kept until the app is uninstalled. There is no export or deletion screen yet. |
| Data residency | Follows Forge hosted storage for the site. Not separately tested. |

## Scopes

See the table in `docs/submission.md`. The "used for" column is a reading of Atlassian's documentation; which single scope gates each call was not tested.

## Links needed before publishing

| Field | Source |
|---|---|
| Privacy policy URL | `docs/privacy.md`, once the repository is public |
| Support URL | `docs/support.md`, once the repository is public |
| End user terms | `docs/terms.md`, once the repository is public |
| Documentation URL | `README.md` |
| Demo video URL | Public YouTube link, pending |

## Still required from the owner

- A vendor (partner) profile on Marketplace, which needs a legal name, address and contact email.
- A support contact that the owner is willing to publish.
- A production deployment and a distribution link. Only development and staging have been deployed so far.
