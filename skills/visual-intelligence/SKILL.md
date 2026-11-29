---
name: visual-intelligence
description: UI perception, numeric clarity & motion.
metadata:
  aliases: "visual intelligence, visual perception, numeric clarity, semantic colors, ranking table, voting table, financial clarity, data hierarchy"
  keywords: "visual-intelligence, perception, tabular-nums, glass-surface, semantic-tokens, flip-animation, ranking-table, accessibility, wcag-aa, responsive"
  risk: "low"
---

# Visual Intelligence

Reusable cross-project design & implementation skill for transforming cluttered pages into calm, high-clarity decision interfaces. Combines frosted glass surfaces, restrained atmosphere, minimal clay icons, financial-dashboard numerical alignment, Linear-style table discipline, and meaningful motion across **web, desktop, and mobile**.

## Workflow
1. **Inspect before editing**: Review existing implementation, real application data, user screenshots, and primary decision task. Preserve all existing data and functionality.
2. **Identify the top 3 facts & primary action**: Strip repetitive copy, redundant summary banners, and competing view switchers. Move secondary specs, warranty fine print, and long rationale into progressive disclosure (`ExpandableRow` or drawer/modal).
3. **Ground in official design standards**: Consult Nielsen Norman Group (scanning & hierarchy), Atlassian Design (spacing & tokens), IBM Carbon (dense data tables), Apple HIG (clarity & touch targets), Linear (table rhythm), and Stripe (numerical alignment). Read files in `references/` before major UI changes.
4. **Apply tokens & reusable primitives**: Reuse `design-tokens.json` (both dark `#0B1120/#151E2E` and daylight light themes) and the 12 component contracts documented in `examples/sutra-family-shopping/README.md`. Never hardcode decorative numbers or fake data.
5. **Verify across viewports, themes & motion**: Capture screenshots at **390px** (mobile), **768px** (tablet), and **1440px** (desktop) in both Dark and Light themes. Score against `evaluation/visual-quality-checklist.md` (target >= 85/100; goal 90/100; no dimension below 7). Iterate until real rendered output passes.

## Visual grammar & spacing
- **8px spacing system** with `4px` micro increments (`4 / 8 / 12 / 16 / 24 / 32 / 48px`).
- **3 typography levels**:
  - Key KPI metric: `28–36px`, `font-weight: 800`, `tabular-nums`
  - Page / card title: `18–24px`, `font-weight: 700`
  - Table / body text: `14–15px` (secondary metadata `12px`)
- **Tabular numerals**: Apply `font-variant-numeric: tabular-nums` to all prices, percentages, counts, ranks, and savings. Align comparable currency figures cleanly so eyes scan vertically without zigzagging.
- **Row discipline**: Desktop ranking/comparison rows target ~`64–76px` height with clear 1px hairlines, optical balance across columns, and a restrained crown/highlight for `#1`.

## Semantic color system (`design-tokens.json`)
Adapt contrast carefully for both Dark and Light themes (`>= 4.5:1` text, `>= 3:1` non-text UI):
- **Canvas / Surface / Border (Dark)**: `#0B1120` / `#151E2E` / `#2B3548`; Primary `#F1F5F9`, Secondary `#94A3B8`
- **Savings / Positive**: `#10B981` (signed green amount + `%`)
- **Higher Cost / Risk**: `#F87171` (signed coral delta)
- **Pending / Unverified**: `#F59E0B` (amber — never show missing prices as `$0` or unverified savings as green!)
- **Information / Active**: `#60A5FA`
- **AI Advisor / Forecast**: `#A78BFA` (violet sparkle, distinct from human consensus)
- **First Place**: `#F5C451` (subtle crown on `#1`)

Always pair color with a symbol, sign, or label (check vs dash, up vs down arrow, explicit `Unverified`) so meaning never relies on color alone.

## Reusable 12-component toolkit
Separate pure visual components from business logic:
- `AnimatedRankingTable` — `350ms` FLIP layout transitions, keyboard/scroll preservation, reduced motion support
- `SemanticMetric` — KPI summary card with clay icon slot, large tabular value, semantic pill
- `CurrencyComparison` — Local vs international price rows with inline SVG flags & conversion context
- `SavingsIndicator` — Verified green savings, coral higher cost, or amber unverified badge
- `ConsensusMeter` — Circular progress ring and segmented voter bar (`X / N`)
- `VoterAvatar` — Fixed-slot circular avatar + vote status dot (check / dash / AI sparkle) + name reveal
- `VoteButton` — Accessible toggle button (`aria-pressed`, `>= 40-44px` hit target)
- `RankMovement` — Signed `↑ #N`, `↓ #N`, or neutral `—` movement indicator
- `ExpandableRow` — Inline disclosure row for specs, warranty, links, and AI advisor notes
- `ClayIcon` — Soft clay-lit inline vector icon badges
- `GlassSurface` — Frosted glass panel with tonal rim highlights
- `CategoryFilter` — Pill filter bar with icons and counts

## Supporting files & references
- [design-tokens.json](design-tokens.json) — Machine-readable Dark & Light semantic tokens, spacing, type & motion curves
- [references/visual-perception.md](references/visual-perception.md) — Scanning patterns, figure-ground separation & progressive disclosure
- [references/semantic-colors.md](references/semantic-colors.md) — WCAG AA contrast pairs & non-deceptive financial encoding
- [references/data-visualization.md](references/data-visualization.md) — Tabular alignment, consensus meters & honest comparisons
- [references/motion-patterns.md](references/motion-patterns.md) — 350ms FLIP ranking animation, micro-interactions & reduced motion
- [references/accessibility.md](references/accessibility.md) — Keyboard focus, ARIA semantics, screen reader labels & touch targets
- [evaluation/visual-quality-checklist.md](evaluation/visual-quality-checklist.md) — 10-dimension scoring rubric (85+ gate, 90 target)
- [examples/sutra-family-shopping/README.md](examples/sutra-family-shopping/README.md) — Reference architecture & component contracts

## External standards
- https://www.nngroup.com/articles/good-visual-design/
- https://www.nngroup.com/articles/eyetracking-tasks-efficient-scanning/
- https://atlassian.design/foundations/spacing/
- https://atlassian.design/foundations/tokens/design-tokens/
- https://carbondesignsystem.com/
- https://developer.apple.com/design/
