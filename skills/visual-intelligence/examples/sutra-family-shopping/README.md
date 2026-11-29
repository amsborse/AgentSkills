# Sutra Family Shopping — Reference Implementation

Collaborative family purchase decision interface built with the 12 reusable `visual-intelligence` components.

## Component Contracts

```tsx
<GlassSurface tone="neutral">
  <SemanticMetric
    icon={<ClayIcon name="savings" tone="success" />}
    label="Best Savings"
    value="₹31K"
    subtext="vs. US price"
    pill={{ label: "↘ 17%", tone: "savings" }}
  />
</GlassSurface>

<AnimatedRankingTable
  rows={rankedItems}
  getRowId={(item) => item.id}
  filterKey={`${tab}|${category}|${query}`}
  columns={columns}
  renderRow={(item, ctx) => ...}
  renderExpandedRow={(item) => <ExpandableRow colSpan={8}>...</ExpandableRow>}
/>
```

## Key Architecture Lessons
1. **Separate Pure Metrics from Presentation**: Compute `verifiedSavings`, `regionComparison`, and `rankMovement` in pure helper functions with unit tests before rendering `SavingsIndicator`, `CurrencyComparison`, and `RankMovement`.
2. **Fixed-Slot Voter Identity Matrix**: Render all 6 eligible voter slots (`5 family members + 1 AI advisor`) in fixed horizontal positions so consensus holes pop visually without reading tooltips.
3. **Server-Enforced Voter Integrity**: Bind the active voter in a signed `HttpOnly` cookie and enforce one-vote-per-identity-per-item with atomic per-store queuing and live SSE fan-out.
