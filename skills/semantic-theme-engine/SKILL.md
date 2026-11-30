---
name: semantic-theme-engine
description: Semantic web and Chrome extension theme remapping engine that prevents white page flashes, preserves charts/media, supports dynamic SPAs/code editors, and avoids double-filtering with OS display engines.
metadata:
  aliases: "semantic theme engine, chrome semantic dark mode, anti-flash content script"
  keywords: "chrome extension, MV3, semantic remapping, document_start, SVG feColorMatrix, anti-double-filter, ChatGPT, GitHub, Gmail"
  composes: "orange-lens-accessibility"
  risk: "low"
---

# Semantic Theme Engine

Replaces naive global color inversion with semantic role remapping for browsers, WebViews, and local apps.

## Core Mechanics
1. **Zero White Navigation Flash:** Inject a `#000000` preflash stylesheet at `document_start` before `chrome.storage.local` resolves, then swap in the full semantic stylesheet.
2. **Semantic Token Remapping:** Map surfaces (`bg`, `surface`, `surfaceSecondary`), typography (`text`, `textSecondary`), links (`highlight` + underline), outlined buttons, semantic status (`success`, `warning`, `error`), and code editors (Monaco, CodeMirror, Ace).
3. **Media Preservation vs Strict Circadian Filtering:**
   - In Orange Glass Mode, preserve `img`, `video`, `canvas`, and `picture` with `filter: none`.
   - In Strict Circadian Modes (`golden-ember`, `autumn-copper`, `crimson-oled`), apply a warm `<feColorMatrix>` SVG filter to media **only when** `systemColorFilterActive === false` so Chrome and the OS display engine never double-filter.
4. **Dynamic SPA Support:** Run a bounded `MutationObserver` to catch dynamically inserted light-background inline styles without layout thrashing.
5. **Per-Site Exceptions:** Allow instant host-level opt-out stored locally.

See `references/site-adapters.md` for ChatGPT, Gemini, GitHub, Gmail, and localhost CSS variable adapter patterns.
