# AudienceGate demo video: report

File: `audiencegate-demo.mp4`, H.264 High, 1920x1080, 60 fps, AAC 48 kHz, 3:55 (235.0 s), 141 MB. Subtitles: `audiencegate-demo.srt` (50 cues, timed from the narration alignment data).

## Shots

| # | Time | What it shows |
|---|------|---------------|
| 1 | 0:00 | Jira's own "Reply to customer" box on AGD-3, a reply typed, "Who receives this?" callout on Save. Nothing is saved. |
| 2 | 0:15 | Animated title card. |
| 3 | 0:22 | AGD-2 panel: reply, Check audience, 1 external recipient, Policy passed, post, sealed receipt highlighted. |
| 4 | 0:42 | AGD-3 panel: 3 external recipients, the reason for each, partner domain warning, confirmation tick box. |
| 5 | 1:08 | AGD-4 panel: reply naming Acme Freight is blocked (stamp), then a pasted token is blocked and shown masked. |
| 6 | 1:34 | AGD-3: Gus Lindqvist added after review; posting is refused, "Nothing was posted", 4 recipients. |
| 7 | 1:50 | "Show the limits of this check" expanded. |
| 8 | 2:02 | AGD-3 internal note through the same panel: team-only audience, posted, receipt. |
| 9 | 2:17 | Rovo: switch to the AudienceGate agent, audience answer, review card before posting on AGD-2, posted result, refusal for AGD-4. |
| 10 | 2:55 | Rovo: Teamwork Graph answer (no linked goals, teams of the person asking). |
| 11 | 3:06 | MCP: motion-graphic terminal with the three tools and the blocked post result. |
| 12 | 3:19 | Admin: Policy tab and check actions, Receipts tab (Panel, Rovo and MCP channels, seals), JSON export. |
| 13 | 3:47 | Animated closing card with Codegeist 2026 and Apps for Business Teams, music credit. |

## Changed or cut from demo.md

- Running time is 3:55 instead of the 4:40 target; waits and typing are sped up, nothing in the storyboard was dropped.
- Shot 10 narration changed to "whether any goals are linked to a request, and the teams of the person asking", because the live answer was "no goals linked" plus the asker's teams.
- Shot 11 is a rebuilt terminal graphic, not a screen recording. The text in it (tool names, `posted: false`, "Policy blocks this reply.", verdict `block`, finding `foreignorg`, evidence "Acme Freight") is copied from real calls made against the production MCP endpoint in this session; the tool descriptions on the right are paraphrased and the draft text is truncated.
- Shot 1 starts with the reply box already open and zoomed, so an earlier comment carrying the account name stays out of frame.
- Shot 6 states on screen that the participant was added through the Jira REST API.
- Shot 8 stays in the agent view only (no customer portal).
- Narration text is otherwise demo.md's; "AudienceGate" and "MCP" were spelled out for pronunciation and restored in the subtitles.

## Tools

- Capture: Chrome on macOS driven over CDP with Playwright; page-only screencast at 3200x1800 with cursor and click positions logged.
- Motion design: Remotion (React) composition: camera zooms, smoothed cursor and click ripples, lower thirds, callout rings, stamps, title and closing cards, cross transitions; FFmpeg for encoding and loudness normalisation.
- Voice: ElevenLabs, voice "Matilda" (`XrExE9yKIg1WjnnlVkGX`), model `eleven_multilingual_v2`, free tier. Free-tier audio may not carry a commercial licence.
- Music: "Deliberate Thought" by Kevin MacLeod (incompetech.com), Creative Commons Attribution 4.0. Attribution is on the closing card; it should also go in the YouTube description.

## State left on the site

- MCP exposure ("Expose tools to MCP-compatible apps") is still enabled for AudienceGate. The MCP client's stored token was deleted and was never written to the project.
- AGD-2 has three public comments and AGD-3 one internal note from the takes; seven receipts exist (one MCP, one Rovo, five Panel). They were not cleaned up after recording.
- Gus Lindqvist is removed from AGD-3 again (checked through REST; only Pat Moreno remains).
- The policy was not changed; the admin capture shows the default values.

## Not verified

- The final file was reviewed as frames sampled every 4 seconds plus full-resolution spot checks, and narration start times were compared with silence detection (within about 0.1 s). It was not watched in real time with sound.
- Not every frame was checked for the account identity. The sampled frames show only the orange "Z" avatar initial; no name or email address was seen.
- The app's developer/vendor field was not changed (Administration shows "Vendor: Not available"; setting it needs a Marketplace vendor profile, which was out of scope).
- Subtitles were generated from the script and alignment data and were not proofread against the audio by ear.

## Checks added by the parent session

- Speech recognition (faster-whisper small.en) of the final audio track gives 371 words against 370 in the subtitles, in the same order with matching timings; the only differences are spelling ("organization") and one misheard "Atlassian".
- One frame per second (235 frames) was run through OCR and searched for the account name, email address and Git username; none were found. OCR can miss small text, so this is not a guarantee.
- Loudness measures -15.9 LUFS integrated, -1.5 dBTP true peak.
- Still not done: a human watch-through with sound.
