---
name: visual-intelligence
description: Audit and improve any interface for visual perception, numeric clarity, semantic color, accessible data visualization, responsive alignment and meaningful motion. Use when designing, reviewing or refining any page, table, dashboard or application.
---
# Visual Intelligence

## Workflow
1. Inspect existing implementation, screenshots, data and primary user task. Preserve existing functionality and data.
2. Identify the three most important facts/actions. Remove redundant visible content; move secondary details into disclosure.
3. Research relevant official design references (NN/g, Atlassian, IBM Carbon, Apple, Linear, Stripe). Record sources and distinguish observed patterns from recommendations.
4. Create an annotated visual reference and component inventory before major implementation changes. Reuse existing components and tokens.
5. Implement, capture desktop/mobile screenshots, test and iterate. Report actual measurements and unresolved defects.

## Visual grammar
Use aligned grids, optical balance, consistent row heights, 4/8/12/16/24/32/48px spacing, and three primary typography levels. Start with 14–16px body text, 20–24px headings and 28–36px key metrics. Use tabular numerals and right-align comparable values. Prefer neutral surfaces and thin dividers. Symmetry should support the task, not force equal-width columns.

## Semantic tokens
Suggested accents (adapt for contrast in each theme): success/savings/profit #10B981; negative/loss/risk #F87171; pending/caution #F59E0B; informational/active #60A5FA; AI/forecast #A78BFA; neutral/unknown #94A3B8. Encode meaning with signs, symbols or labels as well as color. Never use positive colors to imply an unverified benefit. Separate actuals and predictions. Use icons and emojis as recognizable semantic anchors, not decoration; provide accessible labels.

## Visual components
Use signed numeric deltas and sparklines for trends, aligned bars for comparisons, segmented bars for bounded progress, avatars for voting, and nodes/edges for real dependencies. Use dashed lines and ranges for forecasts. Display units, dates, denominators and basis of comparison. Never invent data or charts. Show missing values explicitly. Avoid charts when a number is clearer. Do not turn every page into a dashboard.

## Interaction
Use progressive disclosure, meaningful hover/focus states, stable identities, 150–250ms micro-interactions, and 300–450ms rank movement where useful. Respect reduced motion. Preserve keyboard focus and scroll position. Test loading, empty, error, offline and dense states. Provide keyboard and touch access; target 44px touch controls where practical. Meet WCAG AA contrast (4.5:1 normal text, 3:1 large text and relevant nontext controls).

## Quality gates
Score each dimension 0–10: scanning, hierarchy, alignment, spacing, numeric accuracy, semantic clarity, accessibility, interaction, responsiveness, visual restraint. Target >=85/100 with no dimension below 7; this is an internal rubric, not validated user research. Test whether users can locate the key fact and action in five seconds; do not claim measured success without testing. Capture before/after at 390, 768 and 1440px in both themes where supported. Check keyboard navigation and contrast. Never remove required data to meet a word-count target.

## Deliverables
Provide reference image or wireframe, reusable semantic tokens, component contracts, implementation changes, screenshot evidence, tests and remaining issues. Save improvements to the shared skills repository following existing conventions; do not overwrite unrelated skills.

## References
- https://www.nngroup.com/articles/good-visual-design/
- https://www.nngroup.com/articles/eyetracking-tasks-efficient-scanning/
- https://atlassian.design/foundations/spacing/
- https://atlassian.design/foundations/tokens/design-tokens/
- https://carbondesignsystem.com/
- https://developer.apple.com/design/
