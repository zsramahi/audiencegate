# AudienceGate privacy policy

Last updated: 13 December 2026

AudienceGate is a Forge app that runs inside Atlassian's infrastructure on the Jira site where it is installed.

## What the app reads

When a user checks or posts a reply, the app reads from that Jira site: the request's reporter, participants, security level and organisations; the members of those organisations; the users who can browse the request; and, for the Teamwork Graph tool, goals linked to the request and the teams of the user asking. It reads the draft text the user typed in order to check it.

## What the app stores

In Forge storage for that installation:

- The policy set by an administrator, and the account id and time of the last change.
- One receipt per posted reply: request key, public or internal, account id of the sender, time, channel (panel, Rovo or MCP), SHA-256 hash of the reply, audience fingerprint, counts of external and internal viewers, recipient email domains, codes of unreadable parts, codes and severities of findings, comment id and a seal.

The reply text, recipient names and recipient email addresses are not stored.

## What leaves Atlassian

Nothing. The app declares no external network access, sends no data to the developer or to third parties, and does not use a language model of its own. When the Rovo agent or an MCP client calls the app, the results are returned to that caller, which is governed by its own terms.

## Retention and deletion

Stored data is kept until the app is uninstalled, at which point Atlassian removes the installation's Forge storage. The app has no screen for deleting individual receipts.

## Contact

Open an issue in the project repository.
