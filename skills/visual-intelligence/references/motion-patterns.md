# Motion Patterns & FLIP Ranking

## Core Timings
- **Hover & Button Press**: `150–250ms` cubic-bezier (`cubic-bezier(0.22, 1, 0.36, 1)`), subtle `translateY(-1px)` hover / `scale(0.97)` active press.
- **Row Re-Ranking (FLIP)**: `350ms` smooth vertical slide when vote counts change row positions:
  1. **First**: Measure `getBoundingClientRect().top` of each rendered row before re-order.
  2. **Last**: Apply new sorted order and measure updated `top`.
  3. **Invert**: Apply instant `transform: translateY(prevTop - newTop)` with `transition: none`.
  4. **Play**: Force reflow, transition to `translateY(0)` over `350ms`, and apply a brief `900ms` surface glow to rows whose rank shifted.

## Guardrails
- Only run FLIP when `filterKey` (active tab, category, search query) is unchanged so filtering never shoots rows across the screen.
- Preserve DOM keys (`key={getRowId(row)}`) and button focus across re-ranks — never unmount and remount voted rows.
- Zero continuous bouncing/pulsing distractors; respect `@media (prefers-reduced-motion: reduce)` by disabling transforms completely.
