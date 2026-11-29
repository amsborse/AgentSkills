# Semantic Colors & Financial Honesty

Colors carry fixed meaning across every project using `visual-intelligence`:

| Meaning | Dark Token | Light Token (WCAG AA) | Required Pairing |
| --- | --- | --- | --- |
| Savings / Verified Win | `#10B981` | `#047857` | Signed delta (`↘ 17%`, `₹31K`) + check mark |
| Higher Cost / Risk / Drop | `#F87171` | `#B91C1C` | Negative delta (`+12%`, `↓ #1`) |
| Pending / Unverified | `#F59E0B` | `#B45309` | Explicit `"Unverified"` or `"Pending"` label |
| Active / Info / Human Pick | `#60A5FA` | `#1D4ED8` | Role / participant label |
| AI Advisor / Forecast | `#A78BFA` | `#6D28D9` | Sparkle icon `✦` + model/advisor identity |
| Leading `#1` Highlight | `#F5C451` | `#D97706` | Crown badge + subtle border tint |

## Strict Rules
- **Never** paint unverified or estimated savings green. If comparison inputs are missing, show amber `Unverified` or neutral `—`.
- **Never** treat missing prices as `$0` or `₹0`. Render `—` or `Pending quote`.
- **Never** rely on color alone: pair every color badge with an arrow, sign, check/dash, or concise word.
