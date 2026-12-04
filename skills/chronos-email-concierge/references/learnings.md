# Durable Learnings Log

## v1.0.0 (2026-12-04)

- **Stale-draft detection comes first:** If an inbound reply arrived after the staged local draft (`updated_at`), mark the item urgent and re-draft against the latest inbound question before showing it for approval.
- **Separate links/invites from text replies:** Scheduling links and calendar invites need a clickable link card rather than a generic email reply template.
- **Group uniform low-variance asks:** Cluster similar outreach (such as multiple legal fee-quote discount asks) into a single batch group so approval stays fast.
- **Always state draft location:** Tell the user clearly whether text currently lives only in the local Sutra vault, inside Gmail Drafts, or is unsaved preview text.

## v1.1.0 (2026-12-04)

- **Client / ATS Sibling Email Sweep:** Searching only the recruiter's email address misses automated ATS action-required emails sent from the end client during or right after the call. Always sweep by end-client organization name and common ATS senders before finalizing follow-up replies.
- **Call-Transcript Pre-Send Gate:** Because Granola v6 encrypts local caches on disk and official Granola MCP requires browser OAuth sign-in, hold sending any post-call reply if that day's call transcript is missing from the Granola archive/MCP until the owner either authorizes MCP or drops the exported transcript so discrepancies can be checked first.

## v1.2.0 (2026-12-04)

- **Granola has no separate web notes portal:** Both `notes.granola.ai` and `app.granola.ai` redirect to the marketing site (`www.granola.ai`). Never waste turns hunting a Granola web dashboard; authenticate official MCP (`https://mcp.granola.ai/mcp`) via one-time browser OAuth or pull from the Granola Desktop export into `~/.sutra/granola-transcripts/inbox/`.

## v1.3.0 (2026-12-04)

- **End-Client Prior Contact & Ownership Conflict Check:** Always search full historical email (`all:`) for the end client in addition to reading the call summary. If the owner previously interviewed directly with the client, an external agency recruiter cannot claim ownership; flag conflicting agency submission emails before confirming or filling ATS links.
- **Incremental `updated_at` Granola MCP Sync:** Granola MCP rate-limits rapid `get_meetings` calls across batches. Always skip unchanged meetings via `manifest.knownMeetings[id] === updated_at` so 30-minute background polling makes zero redundant `get_meetings` calls.
- **Granola Free Plan Reality:** Official MCP returns full structured AI meeting summaries from the last 30 days (`get_meetings`), while raw verbatim transcripts (`get_meeting_transcript`) require a paid plan. Backing up every 30 minutes to Drive preserves notes permanently beyond the 30-day rolling window.
- **Work-Authorization Timing Precision:** When explaining a change of status (e.g. non-H-1B -> H-1B), verify whether work requires petition approval rather than receipt portability before committing to start dates.

## v1.4.0 (2026-12-04)

- **Separate Owner Briefing from Outbound Email:** Never dump internal audit findings or settled call disagreements into the external reply. Tell the owner privately about any conflict or anomaly, then draft a minimal outbound reply answering only the recipient's direct question so relationships stay warm for future opportunities.

## v1.5.0 (2026-12-04)

- **Zero-Cloud-Token Phone Audio Ingestion:** Verbal phone offers and recruiter calls stay outside Gmail/Granola unless captured on mobile. Pulling phone recordings and post-call voice memos via Drive and running local `faster-whisper` + local `ollama` links verbal numbers directly into `email-intel.sqlite` Person History at `$0.00` cloud token cost.

## v1.6.0 (2026-12-04)

- **One UI Real Storage Paths & Zero-App Read-Only ADB Sync:** On Samsung Galaxy One UI, bare `/sdcard` is a symlink (`find /sdcard` misses subfolders unless `/storage/emulated/0/Recordings/Call` and `/storage/emulated/0/Recordings/Voice Recorder` are queried directly). Native `call_recording_support=1` may also default off (`record_calls_automatically_on_off=0`) until the owner taps Record or enables it. Wiring strictly read-only `adb pull` (size-deduped, zero phone writes) directly into `phone-transcript-sync.mjs` pulls new phone calls and voice memos automatically whenever connected, with zero third-party phone sync apps needed.

## v1.7.0 (2026-12-04)

- **Distraction & Energy-Drain Filter:** Mass C2C staffing blasts (`undisclosed-recipients` + tracker pixels) and cold GitHub-scraped vendor pitches (`Reply STOP` footers for paid APIs the owner does not use) eat attention without advancing active full-time offers or legal protections. Flagging them automatically as **Recommend Skip** preserves owner energy for high-leverage offer negotiation and immigration counsel.

## v1.8.0 (2026-12-04)

- **Separate `in:sent` from `in:drafts` in Gmail Checks:** Unqualified Gmail searches by sender or recipient return Gmail Drafts alongside real Sent mail. Always verify dispatch state explicitly against `in:sent` vs `in:drafts` so unsent drafts are never misread as already delivered.





