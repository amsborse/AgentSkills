# Sculpted Intelligence Architecture & Tokens

## 1. Dual-Theme Palette Tokens

```css
:root {
  color-scheme: light dark;
  --bg: #f5f2eb;          /* Warm Ceramic canvas */
  --sheet: #fffdf8;       /* Crisp paper sheet */
  --well: #efece4;        /* Recessed control/code well */
  --hover: #f6f3ec;       /* Hairline row hover */
  --border: #dcd8cc;      /* Subtle paper hairline */
  --ink: #1e2320;         /* High-contrast charcoal */
  --muted: #5b635b;       /* Secondary slate */
  --accent: #7c4d1e;      /* Warm clay/brass accent */
  --accent-fg: #fffdf8;
  --teal: #2a6f75;
  --sage: #2e6b4f;
  --amber: #9a6318;
  --terra: #9e3d2e;
  --shadow: 0 2px 10px -4px rgba(36, 30, 20, 0.08);
}

[data-theme="dark"] {
  --bg: #0f1216;          /* Midnight Graphite canvas */
  --sheet: #161b22;       /* Solid elevated surface */
  --well: #0d1117;        /* Deep slate well */
  --hover: #1d242e;       /* Hairline hover */
  --border: #2b323d;      /* Graphite hairline */
  --ink: #eceef2;         /* Warm off-white */
  --muted: #9aa4b2;       /* Cool muted slate */
  --accent: #e2a856;      /* Burnished gold accent */
  --accent-fg: #141008;
  --teal: #6bc2c9;
  --sage: #6dc999;
  --amber: #e6b15c;
  --terra: #e58374;
  --shadow: 0 4px 16px -6px rgba(0, 0, 0, 0.52);
}
```

## 2. Three-Layer Progressive Disclosure Skeleton

```
Studio Header (Serif H1 + 1-line ELI5 Pulse + Search + Theme Toggle)
  -> Single-Row Pill Tabs [ Briefing | Domain A | Domain B | Domain C ]
      -> Active Tab Panel ONLY (others display: none / unmounted)
          - Briefing Tab:
              1. 2-sentence ELI5 Bottom-Line Banner (solid sheet + 4px accent border)
              2. 4 Clickable Pulse Tiles (Amber, Sage, Teal, Accent tint)
              3. Asymmetric Grid (minmax(0, 1.55fr) minmax(0, 1fr)):
                   Left Sheet: Priority Hairline Queue (filter chips + 2-line rows)
                   Right Rail: Summary Cards + Key Takeaways + View Links
          - Domain Tabs:
              Focused single-purpose sheets, segmented sub-tabs, and <details> for logs/safe lists
      -> Global Slide-Over Drawer (#drawer-backdrop + #detail-drawer):
          Opens on row/card click; Esc + backdrop click + X button to close.
```

## 3. Drawer Behavior Contract

- Position: `position: fixed; top: 0; right: 0; bottom: 0; width: min(480px, 92vw); z-index: 60;`
- Surface: solid `--sheet` background + `border-left: 1px solid var(--border)` + left shadow (never translucent unbacked overlay).
- Data lookup: maintain a single `DRAWER_ITEMS` dictionary keyed by stable IDs (`data-drawer-id`) so HTML click handlers stay injection-safe and clean.
- State persistence: store Done checkboxes (`localStorage`), active theme (`?theme=light|dark` override + `localStorage`), and custom user notes locally.

## 4. Hard Anti-Patterns (Reject on Sight)

1. Stacking 6+ un-tabbed sections and giant wide comparison tables in one endless vertical wall.
2. Nesting bordered boxes inside bordered boxes when hairline dividers (`border-top: 1px solid var(--border)`) keep rows airy and scannable.
3. Jargon-heavy headings or showing `"$0"` when data is actually unavailable (`null` / `"n/a"` required).
4. Claiming visual completion without inspecting real Light and Dark screenshots.
5. Emitting Unicode em dashes or en dashes anywhere in copy or UI text.
