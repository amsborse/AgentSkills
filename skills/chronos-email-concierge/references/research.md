# GitHub & Web Research Notes (chronos-email-concierge)

Last researched: 2026-12-04

## 1. Human-in-the-Loop (HITL) Email Triage Patterns (GitHub)

- **`iamtokarev/email_assistant`** (LangGraph Email Assistant + Agent Inbox):
  - Splits inbox triage into three explicit outcomes (`ignore`, `notify`, `respond`) plus an interactive Agent Inbox approval gate so humans approve, edit, or reject before calling Gmail send tools.
  - Uses persistent procedural memory updated directly from user edits and feedback.
- **`vivekreddy-25/human-in-the-loop-email-agent`** (LangGraph + RAG):
  - Grounds replies in retrieved prior context and enforces an interrupt checkpoint prior to side-effect tool execution (Gmail send/modify).
- **`pm-claude-skills` (Inbox Triage Live)**:
  - Categorizes messages into action buckets (`reply-now`, `task`, `park`, `archive`) and builds Gmail drafts without auto-sending.
- **`awesome-copilot-studio-agents` (Email Triage Assistant)**:
  - Codifies non-negotiable boundaries: never move, delete, archive, or send without explicit human verification.
- **`EvoAgentX`** (Self-Evolving Agent Framework):
  - Models explicit `HITLInterceptorAgent` and `HITLUserInputCollectorAgent` stages, feeding post-run human corrections back into agent prompts and workflows.

## 2. Granola Transcript Sync & Export Patterns (GitHub & Official Docs)

- **Local Encryption Shift (`granola.db`, `cache-v6.json.enc`):**
  - Older open-source tools read plaintext `cache-v3.json`. Newer Granola desktop versions encrypt local `granola.db`, `cache-v6.json.enc`, and `supabase.json.enc` on disk. Scraping encrypted caches is brittle and discouraged.
- **Official Granola MCP (`https://mcp.granola.ai/mcp`):**
  - Streamable HTTP MCP endpoint with browser OAuth supporting free and paid tiers (free tier exposes personal/public notes from the last 30 days; Business/Enterprise exposes full transcripts and agent briefs).
- **`junxit/granola-exporter` & Official Public API (`public-api.granola.ai`):**
  - Hybrid approach for Business/Enterprise plans (`GRANOLA_API_KEY` Bearer token `grn_...`) or MCP/CSV exports to create incremental local Markdown + JSON backups, synced cleanly to Google Drive via `rclone`.

## 3. Applied Design Takeaways for Chronos

1. Always separate **Draft Location** (`Local Vault` vs `Gmail Draft` vs `Sent`) so the owner knows whether an email left drafts yet.
2. Flag **Stale Drafts** whenever an inbound email timestamp is newer than the staged draft timestamp.
3. Combine **Email + ATS/Sibling Threads + Granola Call Transcripts** per person entity before offering a post-call draft for approval.
4. Keep feedback-driven self-evolution structured (`evolution-log.jsonl` + `learnings.md`) rather than ad-hoc prompt drift.
