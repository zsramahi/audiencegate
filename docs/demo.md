# Demo video storyboard

Target 4:40, hard limit 5:00. Final step of the project, after everything else is finished.

## Production spec

- Recorded on macOS with a recorder that zooms on clicks and smooths the cursor. Not a raw screen capture.
- 1920x1080 output, 60 fps capture, Jira in light theme, browser zoom 110 percent, notifications off, bookmarks bar hidden, only the browser page in frame.
- The production install only, so the panel carries no development badge.
- Motion design: animated title and closing cards, lower-third labels naming each scene, callouts that point at the recipient count and the "why they see it" column, a strong emphasis beat on the blocking moment (shot 5) and on the receipt seal (shots 3 and 12), short cross-zoom transitions between requests.
- Voice-over: ElevenLabs, one calm professional voice for the whole film, generated per shot so timing can be adjusted. No local synthetic voice in the final cut.
- Music: quiet instrumental bed under the voice, licensed for public YouTube, lowered further under speech.
- Captions: burned-in or uploaded as a subtitle file, taken from the narration script below.

Before recording: run `npm run seed`, reset the policy to defaults on the admin page, remove Gus Lindqvist from AGD-3 participants.

## Shots

Checklist ids refer to `docs/checklist.md`. A shot is recorded only after that step has passed on the production install.

| # | Time | On screen | Motion | Checklist |
|---|---|---|---|---|
| 1 | 0:00-0:18 | Native Jira comment box on AGD-3 with "Reply to customer" selected, cursor resting near Save | Slow push-in on the Save button, question-mark callout "Who receives this?" | none |
| 2 | 0:18-0:30 | Title card: AudienceGate, "See who will read a support reply before you send it" | Animated shield and wordmark | none |
| 3 | 0:30-1:00 | AGD-2, AudienceGate panel. Type the reply, Check audience: "1 person outside your team will see this reply", Policy passed. Press "Post to 1 external recipient". Banner "Reply posted", receipt row | Zoom on the headline sentence, then on the seal in the receipt row | A1, A2, A4 |
| 4 | 1:00-1:42 | AGD-3. Check audience: "3 people outside your team will see this reply", Confirmation needed. Recipient table with "Why they see it". Tick the review checkbox, button becomes active | Callouts on each row in turn, highlight on `partner.example.com` | A5, A6 |
| 5 | 1:42-2:18 | AGD-4. Type the Acme Freight sentence, check: Blocked by policy, no post button. Replace with a pasted token, check: blocked, token masked | Kinetic emphasis on "Blocked by policy", red frame around the finding, zoom on the masked token | A7, A8 |
| 6 | 2:18-2:44 | AGD-3 reviewed and confirmed. A participant is added to the request. Press Post: "Nothing was posted", audience now 4 | Small inset showing the participant being added, then emphasis on the refusal banner | A9 |
| 7 | 2:44-3:02 | "Show limits of this check" expanded in the panel | Zoom on the limits list | A3 |
| 8 | 3:02-3:18 | AGD-3, switch to Internal note: "Only your team will see this note". Post internal note | Lower third "Internal notes use the same gate" | A10 |
| 9 | 3:18-3:52 | Rovo chat, AudienceGate agent. Ask who would see a reply on AGD-3. Ask it to post on AGD-2: Rovo's confirmation card, Confirm. Ask for the Acme sentence on AGD-4: refused | Zoom on the confirmation card, emphasis on the refusal | C2, C3, C5 |
| 10 | 3:52-4:04 | Rovo: "Which goals and teams relate to AGD-3?" | Lower third "Teamwork Graph" | C6 |
| 11 | 4:04-4:18 | Terminal: an MCP client lists the three AudienceGate tools and a blocked post is refused | Callout on `post-checked-reply` and on `posted: false` | D1 to D4 |
| 12 | 4:18-4:36 | Admin page: Policy tab, then Receipts tab with tiles, rows from Panel, Rovo and MCP, and the JSON export | Emphasis on the seal column and the channel column | B1, B4 |
| 13 | 4:36-4:44 | Closing card: AudienceGate, Codegeist 2026, Apps for Business Teams | Animated wordmark | none |

## Narration script

One block per shot. Read at a calm, even pace. Pronunciations: "AudienceGate" as two words, audience gate. "Rovo" as ROH-voh. "MCP" as three letters. "Globex" as GLOH-bex. An ellipsis marks a short pause; a blank line marks a full breath.

**1.**
This button sends a message to customers. Jira does not tell you which ones.

On a shared request, that can be a whole organisation... and someone from a partner company.

**2.**
AudienceGate shows you the audience first. Then it posts only to the audience you reviewed.

**3.**
Here is a simple request. I write the reply and check the audience.

One person outside the team will see it. The policy passes, so I post.

Every post leaves a sealed receipt.

**4.**
This request is different. It is shared with a customer organisation, and it has a participant from a partner.

Three people will see this reply. For each one, AudienceGate shows why they are included.

One of them uses a different email domain, so I have to confirm before I can post.

**5.**
This request belongs to Globex. My reply mentions a different customer by name.

Blocked. There is no post button at all.

A pasted access token is blocked as well, and it is masked, both here and in the receipt.

**6.**
An audience can change between review and send. While this reply waits, someone adds a participant.

AudienceGate checks again at the moment of posting... and refuses. Nothing was sent.

**7.**
Where Jira exposes only part of the picture, the panel says so. It lists its limits, and it never claims more than it can verify.

**8.**
Internal notes go through the same gate. Only the team will see this one.

**9.**
The same gate is available to Rovo. The agent checks the audience, shows me exactly what it is about to post, and waits for my confirmation.

Ask it to send something the policy blocks, and it refuses.

The decision is made by fixed rules, not by a language model, and no customer data leaves Atlassian.

**10.**
Teamwork Graph adds context: the goals linked to a request, and the teams of the person asking.

**11.**
The same tools are exposed over MCP, so other agents get the same checks... and the same refusals.

**12.**
Administrators set the policy. Every post, from the panel, from Rovo or over MCP, is recorded: who could see it, what was flagged, and who sent it. The reply text itself is never stored.

**13.**
AudienceGate. Know your audience before you press send.

## Rules for the recording

- Do not show a shot whose checklist step failed or behaved differently; cut it or change the narration to match what happened.
- The narration must not say that AudienceGate intercepts the native Jira comment box, or that the audience is exact. Shot 1 shows the native box only to state the problem.
- Shot 11 needs external MCP exposure turned on for the production install. If it is not, the shot is dropped and shot 9 gets the time.
- Shot 8 does not show the customer portal; that view was checked through REST only.
- All names and addresses on screen are seeded demo data.

## Reset between takes

Remove comments added during the take, remove Gus Lindqvist from AGD-3 participants, set the policy back to defaults, then run `npm run seed`. The seeder is safe to run repeatedly.
