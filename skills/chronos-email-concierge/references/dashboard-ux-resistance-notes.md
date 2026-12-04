# Dashboard UX Resistance & Frustration-Free Design Notes

Observed directly during conversational inbox triage (`chronos-email-concierge`). Every item below replaces terminal workflows and prevents user confusion, anxiety, or misreads inside Sutra Email Intelligence.

## 1. Too Much Info at Once -> Progressive Disclosure

- **Resistance:** Showing `What happened`, an intent checklist, 4 intent radio buttons, prepared draft text, feedback box, `Latest Thread Context`, and `Kriya Craft Quality` simultaneously forces a user to scan 7 blocks before answering a 2-sentence email.
- **Dashboard Fix:** Default the workbench to **3 primary elements** (1-line *What happened*, clean *Draft reply*, and *Approve & Send / Save Draft / Edit*). Place checklist tuning, alternate intents, and Kriya observability metrics inside a collapsible `"Tune intent & details"` drawer.

## 2. Internal Warnings Mixed Into the Outbound Email -> Explicit "Private Note for You" Callout

- **Resistance:** Users get confused or annoyed if the UI blurs internal audit flags (stale drafts, call-summary conflicts, prior client interviews, unread sibling ATS links) with what the email recipient will actually read.
- **Dashboard Fix:** Render a distinct top callout banner inside the workbench explicitly badged **`Private heads-up for you (NOT included in email)`**, above the outbound card so internal context stays visibly separate from outbound copy.

## 3. Fear of Accidental Send / Unclear Draft Location -> Unambiguous State & Split Buttons

- **Resistance:** Users hesitate to click buttons if they are unsure whether text sits only in a local vault, in an editable Gmail Draft, or will go out immediately on click.
- **Dashboard Fix:** Show one unmistakable location pill (`Local Draft Only`, `Synced in Gmail Drafts`, or `Sent`) and make primary CTAs explicit (`Save Locally`, `Save to Gmail Draft`, `Approve & Send Now` with preview confirmation when sensitive details or new inbound replies exist).

## 4. Non-Reply Emails Forced Into Reply Forms -> Action-Link / Calendar Cards

- **Resistance:** Scheduling links, ATS questionnaires, and calendar invites currently look like regular threads awaiting prose replies, tempting the user to write unnecessary text or miss the external form.
- **Dashboard Fix:** Detect link-only and RSVP actions and render an **`Action Needed (Open Link / RSVP)`** card with direct calendar-conflict checks (for example flagging overlapping interviews before clicking a scheduling slot) instead of a reply editor.

## 5. Console Setup & Terminal OAuth -> 1-Click Dashboard Connector Pill

- **Resistance:** Requiring CLI commands (`auth`, scheduled task scripts, or manual transcript pasting) breaks non-technical flow.
- **Dashboard Fix:** Surface a top-bar **`Granola: Connected (34 calls · auto 30m)`** / **`1-Click Connect Granola`** pill in the dashboard header that launches official OAuth directly in the browser and exposes a `"Sync Now"` button + Drive backup badge.

## 6. List Scroller Fatigue -> Guided 1-by-1 "Focus Mode"

- **Resistance:** Long inbox tables make prioritizing feel heavy compared to a focused back-and-forth conversation.
- **Dashboard Fix:** Add a **`Focus Mode (1-by-1)`** toggle alongside the workbench queue that walks through urgent stale drafts first, then 1-by-1 approvals, then batches, with instant `Approve & Next`, `Save Draft`, `Edit`, and `Skip`.
