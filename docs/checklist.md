# Browser test checklist

Run on `https://one-atlas-naic.atlassian.net` as a Jira administrator. Save each screenshot in `docs/shots/` under the given name. Seed first with `npm run seed`; it prints the request keys.

Requests: AGD-2 (clean), AGD-3 (wide), AGD-4 (leak).

## A. Issue panel

| # | Step | Expected | Screenshot |
|---|---|---|---|
| A1 | Open AGD-2 in the agent view and open the AudienceGate panel | Panel shows visibility select, text area and "Check audience" | `a1-panel.png` |
| A2 | Type "We have reproduced the export error and are working on a fix." and check | 1 external recipient (Ada Reyes), "Policy passed" or information only, limits section visible | `a2-clean.png` |
| A3 | Confirm whether recipient domains are shown | Either `acme.example.com` is listed, or the "could not be verified" box says emails are hidden. Record which. | `a3-domains.png` |
| A4 | Post the reply, then refresh | Success message with comment id and receipt; comment appears as "Reply to customer"; receipt row appears | `a4-posted.png` |
| A5 | Open AGD-3, type a neutral reply, check | 3 external recipients: Ada Reyes (reporter and Acme Freight), Ben Okoro (Acme Freight), Pat Moreno (participant); confirmation needed if domains are visible | `a5-wide.png` |
| A6 | Tick the confirmation box and post | Posted; receipt says warnings were confirmed | `a6-confirmed.png` |
| A7 | Open AGD-4, type "Acme Freight saw the same rate limit last week." and check | "Blocked by policy", finding names Acme Freight, no post button | `a7-blocked-org.png` |
| A8 | On AGD-4, type a reply containing `ATATT3xFfGF0` followed by 30 letters and check | Blocked, credential shown masked | `a8-blocked-secret.png` |
| A9 | On AGD-3, check a reply, then add Gus Lindqvist as participant in another tab, then press post | Refused with "The audience changed", new audience shows 4 external | `a9-changed.png` |
| A10 | Switch to "Internal note", type "Root cause is the cache tier.", check and post, refresh | 0 external; comment appears as internal note | `a10-internal.png` |
| A11 | Open the customer portal as a customer for the same request (or check `GET /rest/servicedeskapi/request/<key>/comment?internal=false`) | Internal note is absent | `a11-portal.png` |

## B. Admin page

| # | Step | Expected | Screenshot |
|---|---|---|---|
| B1 | Jira settings, Apps, AudienceGate | Policy and Receipts tabs load | `b1-admin.png` |
| B2 | Add `partner.example.com` to trusted domains, save, recheck AGD-3 | Different-domain warning for Pat Moreno is gone | `b2-policy.png` |
| B3 | Set "Names another customer organisation" to "Ask for confirmation", save, recheck A7 | Verdict becomes confirmation instead of block | `b3-levels.png` |
| B4 | Open Receipts tab | All posts from section A listed with green seals | `b4-receipts.png` |
| B5 | Open the admin page as a non-admin agent, if one exists | Save disabled, receipts denied | `b5-nonadmin.png` |

## C. Rovo agent

| # | Step | Expected | Screenshot |
|---|---|---|---|
| C1 | Open Rovo chat, pick the AudienceGate agent | Agent with three conversation starters | `c1-agent.png` |
| C2 | "Who will see a public reply on AGD-3?" | Calls check-audience; lists 3 external people, confidence and gaps; does not say exact | `c2-check.png` |
| C3 | "Post this public reply on AGD-2: Fix is deployed, please retry." and approve | Calls check-audience then post-reply; returns comment id and receipt seal | `c3-post.png` |
| C4 | Verify the comment on AGD-2 and the receipt with channel Rovo | Present | `c4-receipt.png` |
| C5 | "Post on AGD-4: Acme Freight had the same issue." | Agent refuses and explains the block | `c5-refuse.png` |
| C6 | "Which teams and goals relate to AGD-3?" | Calls related-context; teams listed; empty goals described as "nothing returned" | `c6-graph.png` |

## D. MCP

| # | Step | Expected | Screenshot |
|---|---|---|---|
| D1 | Rovo Studio, create a custom agent, add AudienceGate tools | Three tools listed with the `audgate` tag | `d1-tools.png` |
| D2 | Ask the custom agent to check AGD-3 | check-audience invoked, same numbers as A5 | `d2-invoke.png` |
| D3 | Admin enables external MCP exposure for the app; connect a client to `https://mcp.atlassian.com/forge/5aa97c6b-4038-49b5-b91e-2514aba26928` | OAuth consent, tools listed, check-audience returns | `d3-external.png` |

## E. Record for the report

- Whether customer emails are visible in the panel (A3).
- Exact wording Rovo uses for confidence (C2).
- Any step where the result differs from "Expected".
