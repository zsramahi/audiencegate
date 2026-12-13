# Browser verification results

Run on 13 December 2026 against `one-atlas-naic.atlassian.net`, development build, signed in as a Jira administrator. Screenshots are in `docs/shots`. Captures that showed the signed-in account's name are withheld from this repository.

| Step | Result | Evidence |
|---|---|---|
| Panel renders on a request | Pass | `a1.png` |
| Clean reply on AGD-2: 1 recipient, domain shown, policy passed | Pass | `a2.png` |
| Post from the panel, receipt shown | Pass, comment 84904 | `a2post.png` |
| Wide audience on AGD-3: 3 recipients with reasons, confirmation needed, post disabled until confirmed | Pass | `a5.png` |
| Other organisation named on AGD-4: blocked | Pass | `a7.png` |
| Pasted token on AGD-4: blocked and masked | Pass | `a8.png` |
| Participant added between review and post: refused, new audience shown, nothing posted | Pass | `a9post.png` |
| Internal note from the panel | Pass, comment 84906 | `a10.png`, `a10post.png` |
| Internal note absent from the customer-visible list | Pass through REST | comment lists |
| Admin page, Policy tab | Pass | `b1.png` |
| Saved policy survives reload and changes the panel verdict | Pass | `b3.png`, `b3check.png` |
| Admin page, Receipts tab | Pass | `b4.png` |
| Rovo agent audience check | Pass | Capture withheld |
| Rovo agent post with Rovo's own confirmation card | Pass, comment 84905 | Capture withheld |
| Rovo agent refuses a blocked reply | Pass | Capture withheld |
| Rovo agent Teamwork Graph question | Pass after a fix | Capture withheld |
| External MCP exposure enabled for the app in Atlassian Administration | Pass | `d1.png` |
| External MCP client connects through OAuth and lists 3 tools | Pass | `evidence/mcp.json` |
| MCP audience check on AGD-3 and AGD-4 | Pass, AGD-4 draft blocked | `evidence/mcp.json` |
| MCP post of an internal note on AGD-3 | Pass, comment 84907, internal through REST | `evidence/mcp.json` |
| MCP post refused for a blocked draft and for a wrong fingerprint | Pass | `evidence/mcp.json` |
| MCP Teamwork Graph tool | Pass | `evidence/mcp.json` |
| MCP post recorded with channel MCP in the receipts ledger | Pass after fix, comment 84910 | `evidence/mcp2.json`, `b4.png` |
| Redesigned panel: clean, confirmation and blocked states | Pass | `n5.png`, `n7.png` |
| Redesigned admin Policy and Receipts tabs | Pass | `b1.png`, `b4.png` |

## Production install

The development install was replaced by the production install on 13 December 2026. These checks were repeated on production.

| Check | Result | Evidence |
|---|---|---|
| Panel renders once, without the development badge | Pass | Capture withheld |
| Clean public reply on AGD-2 with receipt | Pass, comment 84912 | Capture withheld |
| Confirmation state on AGD-3, three recipients | Pass | Capture withheld |
| Foreign organisation block on AGD-4 | Pass | `p7.png` |
| Credential block on AGD-4, token masked | Pass | `p8.png` |
| Internal note on AGD-3 with receipt | Pass, comment 84913 | Capture withheld |
| Admin Receipts tab and JSON export | Pass | `b5.png`, `evidence/ledger.json` |
| Rovo agent audience check on AGD-3 | Pass | Capture withheld |

Not repeated on production: audience-change refusal, the Rovo post and refusal, the Teamwork Graph question and the external MCP session. The code is the same build; external MCP exposure is a per-install setting and has not been turned on for the production install.

The receipts of the development install were deleted by Forge when it was uninstalled. `evidence/receipts.md` holds a transcription of that ledger. The Receipts tab now has a JSON export so this cannot happen silently again.

## Fixed during the run

The Teamwork Graph action looked up goals for the request that was open on screen instead of the one asked about, and the agent described the user's own teams as linked to the request. The action now takes a request key and labels the teams as the user's own.

## External MCP note

The first MCP session posted through the same action as Rovo, so receipts `f9c30b8d99de` and `0041c600ef5f` are labelled Rovo although they came from MCP. The MCP module now exposes its own post tool, `post-checked-reply`, which runs the same checked-post path and records channel MCP.

External exposure is off by default. Until a site admin turns on "Expose tools to MCP-compatible apps" for the app under Connected apps, the OAuth consent screen offers no site to choose (). The client used was `mcp-remote` 0.1.29 against `https://mcp.atlassian.com/forge/<app id>`.

## Not completed

- MCP tools inside Rovo Studio: not attempted.
- Non-admin view of the admin page: needs a second account.
- Customer portal view of the internal note: checked through REST only.
- Changing a check level on the admin page: only the trusted-domains field was exercised.
