---
name: eli5-progressive-dashboard
description: Build clean, calm ELI5 dashboards modeled on Sculpted Intelligence with a 15-second Briefing, single-row workspace tabs, hairline lists, and click-to-drill-down drawers.
metadata:
  aliases: "eli5 dashboard, progressive dashboard, drill-down dashboard, clean briefing dashboard"
  keywords: "eli5, dashboard, briefing, drill-down, drawer, progressive disclosure, sculpted intelligence, light dark"
  risk: "low"
  version: "1.0.0"
---

# ELI5 Progressive Dashboard

Build calm, decision-first dashboards modeled on the Sculpted Intelligence aesthetic (`email-intel`): plain everyday English on the surface, one focused workspace view at a time, and rich details tucked into click-to-drill-down drawers.

## Core Design Principles

1. **Layer 1 - 15-Second Answer (Briefing Top):**
   - **Studio Header:** Editorial serif H1 + 1-line plain-English pulse summary + compact filter input + Light/Dark theme toggle pill.
   - **Bottom-Line Banner:** Max 2 plain sentences answering "Where do I stand right now, and what matters next?"
   - **Executive 4-Tile Pulse Strip:** Max 4 clickable tint-accented tiles (Amber, Sage, Teal, Clay/Accent). Clicking a tile switches directly to the corresponding workspace tab.
2. **Layer 2 - Single-Row Workspace Tabs & Hairline Lists:**
   - Use a single horizontal row of pill tabs (`Briefing`, plus 2 to 4 domain views such as `Compare`, `Prep`, `Money`, `Advisor`). Show ONE focused view at a time instead of stacking 8 to 10 sections down a single scrolling page.
   - Default `Briefing` tab uses an asymmetric 2-column grid (`1.55fr` primary action queue on the left, `1fr` summary rail on the right).
   - Inside sheets, use **hairline rows** (`border-top: 1px solid var(--border)`), zero nested boxes inside cards. Each row displays max 2 crisp lines: urgency dot + plain title + 1-line "why it matters" + right-aligned metric/status pill.
3. **Layer 3 - On-Demand Slide-Over Drill-Down Drawer:**
   - Clicking any action row, comparison item, watchout, or ledger entry opens a solid-surface right-hand slide-over drawer (`max-width: 480px`, closes on `Esc`, backdrop click, or `Close` button).
   - Drawer shows full context: structured key-value metrics, source evidence/citations, concrete next step, optional Done toggle synced to `localStorage`, and copyable scripts/notes.
   - Keep secondary/safe lists (already paid AutoPay accounts, audit logs, raw history) collapsed inside `<details>` disclosures until clicked.
4. **Honesty, Clarity & Accessibility:**
   - Zero-fabrication contract: show `"n/a"` or `"unavailable"` paired with status badges (`measured`, `estimated`, `unavailable`); never fake zeroes or placeholders.
   - Support Warm Ceramic Light and Midnight Graphite Dark tokens seamlessly, use `tabular-nums` for numbers, respect `prefers-reduced-motion`, and never emit Unicode em/en dashes.
   - Verify real Light + Dark desktop screenshots (`1440x900`) before claiming completion.

## Supporting Reference

- `references/architecture-and-tokens.md` - Complete Sculpted Intelligence CSS tokens, responsive layout rules, HTML/JS drawer scaffold, and hard anti-patterns.
