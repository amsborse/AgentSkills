# Visual Quality Evaluation Checklist

Score each dimension `0–10`. Internal release bar: **>= 85/100** (target **>= 90/100**), with **no single dimension below 7**. Never report as passed without real rendered screenshots.

| # | Dimension | What Good Looks Like | Score / 10 |
| --- | --- | --- | --- |
| 1 | **Scanning** | Primary goal, #1 item, and Vote CTA identifiable in <= 5 seconds | |
| 2 | **Hierarchy** | Clear 3-level type scale; `#1` crown & active row highlighted subtly | |
| 3 | **Alignment** | Table headers & cells align cleanly; numbers right/tabular-aligned | |
| 4 | **Spacing** | Consistent `4/8/12/16/24px` rhythm; breathing room inside glass cards | |
| 5 | **Numeric Accuracy** | 100% real data; no `$0` for missing prices; verified savings only | |
| 6 | **Semantic Clarity** | Green savings, coral risk, amber unverified, violet AI paired with icons | |
| 7 | **Accessibility** | WCAG AA contrast in Dark & Light; keyboard focus preserved on FLIP | |
| 8 | **Interaction** | 180ms feedback, 350ms FLIP rank animation, reduced-motion honored | |
| 9 | **Responsiveness** | Zero document overflow at `390px`, `768px`, and `1440px` | |
| 10 | **Visual Restraint** | No cluttered badges/paragraphs; details hidden cleanly in `ExpandableRow` | |

## Required Verification Evidence
- Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) screenshots in both **Dark** and **Light** themes.
- Keyboard navigation + multi-device real-time state sync verification (when collaborative).
