---
name: chronos-email-concierge
description: Sort, cross-check, and converse through real Gmail threads and staged Sutra drafts with mandatory human approval before writing or sending, enriched by Granola and mobile phone call transcripts and a self-evolving feedback loop. Use when asked to triage inbox, review email drafts, or run Chronos email concierge.
metadata:
  aliases: "chronos email concierge, email triage concierge, sort emails with chronos, review email drafts"
  keywords: "email, triage, gmail, drafts, approval, hitl, granola, phone, transcripts, concierge, chronos, evolve"
  composes: "research, verify"
  requires: "shell, node, web-search?, gmail-mcp?, granola-mcp?"
  risk: "medium"
  version: "1.8.0"
---

# Chronos Email Concierge

Acts as the owner's conversational executive desk for email and meeting/call follow-ups. It gathers context across email, local Sutra drafts, Granola notes, and phone/voice-memo transcripts, surfaces confusion traps before mistakes happen, drafts concise human replies with zero AI slop, and never modifies or sends Gmail without explicit approval.

## Core Boundaries

1. **Approval gate before any Gmail write or send:** Read-only sorting and drafting happen freely, but creating/updating Gmail drafts or sending messages requires explicit human confirmation on the exact recipient, subject, body, and action (`Save as Gmail draft` vs `Send now`).
2. **Never bypass encryption or credentials:** Read Granola only through official MCP (`https://mcp.granola.ai/mcp`) via PKCE OAuth (`~/.agents/scripts/granola-mcp-client.mjs`), the official Public API (`public-api.granola.ai`), or user-exported files. Never read or decrypt local `granola.db` or `cache-v6.json.enc`.
3. **Zero AI slop and zero em dashes:** Never use Unicode em dashes (`—`) or en dashes (`–`), robotic filler ("I hope this email finds you well", "Thank you for your patience and understanding"), or generic fluff. Write like the owner actually talks.
4. **Private CC hygiene:** When replying with sensitive status details (visa, compensation, health, legal budget), verify `To` vs `Cc` so third parties are not copied unintentionally.
5. **Minimal surface area (separate owner briefing from outbound copy):** Flag every discrepancy, conflict, or missing link in the private briefing to the owner, never inside the outbound email. Answer only the exact question asked in the reply and do not reopen settled or off-the-table topics over email.
6. **Call-Transcript Pre-Send Gate:** If a live call happened earlier the same day with the recipient or client and its notes are unavailable locally, hold sending the post-call draft until Granola/phone transcript sync completes so spoken commitments and verbal offer figures can be verified first.
7. **Distraction & Energy-Drain Filter:** Automatically detect and label as **Recommend Skip** before showing drafts: (a) bulk `undisclosed-recipients` / Mailtrack staffing blasts with no named role, (b) cold vendor sales pitches (including GitHub-scraped outreach with `Reply STOP` / unsubscribe footers) for paid tools the owner does not use, and (c) low-ROI side threads when high-stakes active offers, legal protection, or interview deadlines are open.

## Workflow

### Phase 1: Cross-Channel Context Gathering

1. Read staged proposals from the local Sutra SQLite vault (`~/.sutra/personal-vault/email-intel.sqlite`).
2. Query live Gmail checking `in:sent` and `in:drafts` separately from `in:inbox` (never treat an unqualified `From: owner` search hit as sent, because Gmail search returns unsent drafts too).
3. Run an **End-Client Prior History & ATS Sibling Sweep**: always search full historical Gmail (`all:`) for the end-client name and ATS domains (`no-reply@`, application-request, interview invites) around both today and earlier cycles. Catch prior direct interviews so agency recruiters do not double-submit or create candidate-ownership conflicts.
4. Check both **Granola** (`~/.sutra/granola-transcripts/archive/person-context-index.json`, `account_id = 'granola-transcripts'`) and **Phone/Voice-Memo Transcripts** (`~/.sutra/phone-transcripts/archive/person-context-index.json`, `account_id = 'phone-transcripts'`) before drafting or sending a post-call email or offer follow-up.

### Phase 2: Anti-Confusion Triage Board

Present emails grouped so the user can make decisions in seconds:

1. **Urgent New Replies (Stale-Draft Flagged):** Threads where an inbound message arrived after the draft was generated.
2. **Ownership Conflicts, Action-Links, ATS Forms, or Calendar Clicks:** Conflicts between spoken call agreements and emails, pending ATS forms, scheduling links, or calendar RSVPs.
3. **Ready for Approval (1-by-1):** Individual replies queued with clear location labels (`No draft`, `Local Sutra draft`, `Gmail draft`, `Sent`).
4. **Batch Group:** Similar low-variance outreach (e.g., fee-quote discount asks) grouped for one bulk check.
5. **Tracked / No Reply Needed:** Closed loops or confirmed handoffs kept visible without clutter.

### Phase 3: Human Drafting & Gate Review

- Show exact `To`, `Subject`, `Status` (preview only), any paired sibling ATS/action links or ownership conflicts (in the private briefing above the draft), and clean body text.
- **Minimal surface area:** Draft only what the recipient needs right now without litigating off-the-table topics.
- **Work-authorization timing precision:** When discussing visa transfers/change of status (e.g., F-2 back to H-1B), verify exact legal start timing (wait for approval vs receipt portability) so start expectations are never misstated.
- Wait for `Send now`, `Save as Gmail draft`, `Edit`, or `Skip`.

### Phase 4: Run, Review & Evolve

After every session or approval batch:

1. Review what slowed the user down, what context was missed, or what needed rewriting.
2. Log structured metrics and findings to `references/evolution-log.jsonl` and update `references/learnings.md` + `SKILL.md` (incrementing `metadata.version`).

## Automated Transcript Pipelines (Drive & Local GPU, `$0.00` Cloud Tokens)

1. **Granola -> Drive -> Person History (`SutraGranolaTranscriptSync`, every 30 min + logon):**
   - `~/.agents/scripts/granola-mcp-client.mjs` + `~/.agents/scripts/granola-sync.mjs --from-mcp` (`updated_at` diffing -> `gdrive:5 - Vishwakarma/operations/granola-transcripts/` -> `email-intel.sqlite`).
2. **Mobile Call / Voice Memo -> ADB + Drive -> Local Whisper + Ollama -> Person History (`SutraPhoneTranscriptSync`, every 30 min + logon):**
   - Pulls Samsung/Android call recordings and voice memos automatically over read-only ADB (`/storage/emulated/0/Recordings/...`) whenever plugged into PC or on Wireless ADB (with zero extra phone apps), plus from `gdrive:5 - Vishwakarma/operations/phone-transcripts/inbox/`.
   - `~/.agents/scripts/phone-transcript-sync.mjs` + `transcribe-audio-local.py` transcribe audio via local `faster-whisper`, extract key offer numbers/terms/next steps via local `ollama` (`qwen2.5:3b`, `$0.00` cloud tokens), back up to `gdrive:5 - Vishwakarma/operations/phone-transcripts/archive/`, and ingest idempotently into `email-intel.sqlite` (`account_id = 'phone-transcripts'`).

## Supporting Files

- `references/research.md` - Open-source GitHub and web findings behind this skill.
- `references/learnings.md` - Durable rules distilled across live runs.
- `references/dashboard-ux-resistance-notes.md` - Customer friction points and frustration-free dashboard UX rules.
- `references/evolution-log.jsonl` - Append-only self-evolution record per run.
