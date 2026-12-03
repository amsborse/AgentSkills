---
name: manthan-editorial-design
description: Design system and architectural guide for Manthan — The Living Newspaper, uniting Chromatic Parchment palettes, clay diorama illustration framing, editorial typography, Living Magic motion, and email rendering across Arsenal and Vishwakarma.
---

# Manthan — The Living Newspaper Design System

**Brand Hierarchy**
- Primary brand: **Manthan** (मंथन)
- Product identity: **The Living Newspaper**
- Tagline: *Discover more. Understand deeper.*
- Publications: **Manthan Daily**, **Manthan Weekly**, **Manthan Special Editions**

**Palette & Chromatic Parchment (Variation B Default)**
- 8 editorial families map cleanly across all 32 intelligence topics in both Daylight rag-paper tints (`#DCEAF5`, `#F6E5BD`, `#E9DDF2`, `#E0EBD2`, `#D8EBE8`, `#F5DFCC`, `#EEDCE4`, `#F5EDDC`) and calibrated Moonlit Night shades (`#C3D5E8` through `#DFE3DF`), maintaining WCAG AA contrast (`>= 4.5:1` for body text, `>= 5.4:1` audited).
- Permanent semantic separation: financial lean badges (`Buy` / `Watch` / `Hold`), freshness pills, fact/inference/question tags, and system alerts use dedicated semantic tokens and NEVER collide with editorial section fills.
- Article Reader long-form prose stays on calm neutral parchment (`#F7F0E2` Day / `#D2DAE4` Moonlit), `55–75ch` (`max-width: 68ch`), `line-height: 1.68`.

**Clay Artwork & Living Magic**
- Place handcrafted clay props and multi-layer diorama scenes (`wizard-robot-desk-v1`, `world-*`, `prop-*`) directly onto parchment using warm contact drop shadows (`filter: drop-shadow(...)`), avoiding rigid SaaS rectangular card boxes.
- Support Living Magic (tilt parallax, corner peel, circular View-Transition theme reveal) and Calm Paper (`[data-living-mode="calm"]` + `prefers-reduced-motion: reduce`) globally.

**Shared Arsenal Primitives**
- `ManthanShell`: Sticky translucent parchment topbar, mobile navigation drawer, Search/Daylight-Moonlit/Magic-Calm toggles, skip-to-content, and colophon footer.
- `ChromaticPaper`, `EditorialButton`, `EditorialInput`, `EditorialTabs`, `EditorialBadge`, `EditorialDialog`, `EditorialEmptyState`, `EditorialSkeleton`, `EditorialTable`, `ClayDioramaFigure` exported from Arsenal `dist/chronicle-lib`.

**Email Parity**
- Email newsletters (`src/email/chronicle-email.ts`) mirror Variation B Chromatic Parchment section tints with inline CSS tables, masthead branding, direct `https://manthan.sutra.run` links, and clean plain-text parity.
