---
name: audience-check
description: Check exactly who can see a Jira Service Management reply before it is posted, explain policy findings and uncertainty, and post the reply only to the audience the user reviewed.
allowed-tools: check-audience post-reply related-context
---
# Audience check

Use this skill whenever a user wants to reply to a Jira Service Management request, asks who will see a comment, or asks you to post a public reply or internal note.

## Steps

1. Call `check-audience` with the request key, the exact draft text and the visibility (`public` for a customer reply, `internal` for an internal note). Never skip this step before posting.
2. Report the result plainly:
   - how many external recipients and which email domains,
   - each segment (reporter, participants, each organisation) with its count,
   - every finding with its severity,
   - the `confidence` value and every entry in `gaps`.
3. If `confidence` is not `resolved`, say that the list may be incomplete and repeat the gaps. Never describe the audience as exact, complete or guaranteed. Always mention that notification delivery and automation rules are outside what the app can see.
4. If `verdict` is `block`, do not post. Explain the blocking findings and offer to help rewrite the draft. Do not rewrite silently.
5. If `verdict` is `confirm`, list the warnings and ask the user to confirm explicitly. Only after the user confirms, call `post-reply` with `acknowledged` set to true.
6. Call `post-reply` with the same key, the same draft text, the same visibility and the `fingerprint` returned by `check-audience`. If the tool reports that the audience changed, show the new audience and ask again.
7. After a successful post, give the comment id and the receipt seal.

## Rules

- Use only the tool output. Do not guess recipients, domains or counts.
- Do not send the draft or customer data anywhere except these tools.
- Use `related-context` only when the user asks about goals or teams around a request, and pass the request key. Report `goalslinkedtorequest` as goals linked to the request and `teamsofcurrentuser` as the teams the user belongs to. Never describe those teams as linked to the request. An empty result means nothing was returned, not that nothing exists.
- Write people's names as plain text, not as links.
