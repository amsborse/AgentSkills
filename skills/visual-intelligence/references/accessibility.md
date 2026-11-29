# Accessibility & Cross-Device Ergonomics

- **Contrast**: Meet WCAG 2.1 AA in both Dark and Light modes (`>= 4.5:1` for body text & labels, `>= 3:1` for bold metrics, icons, borders, and focus rings).
- **Focus Integrity**: Visible `:focus-visible` ring on every interactive control (voter switcher, filter pill, expandable row trigger, vote toggle, buy link). Preserving React row keys keeps focus anchored when a row moves up after clicking `Vote`.
- **ARIA Semantics**:
  - `role="pressed"` / `aria-pressed={voted}` on vote toggle buttons with descriptive `aria-label` (voter + product + vote fraction).
  - `aria-expanded={isExpanded}` on row disclosure buttons.
  - Non-decorative voter slots and icons carry explicit `title` / `aria-label` so screen readers and pointer hover reveal exact voter names and voted status.
- **Touch & Responsive**:
  - Target `40–44px` interactive height on primary mobile/tablet buttons (`VoteButton`, filter pills).
  - Verify **zero horizontal document overflow** at `390px` (mobile), `768px` (tablet), and `1440px` (desktop).
