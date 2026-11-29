---
name: purchase-intelligence
description: India price timing, obsolescence & TCO.
metadata:
  aliases: "purchase intelligence, purchase timing, price history, deal heatmap, buy or wait, discount windows, obsolescence check, india laptop sales"
  keywords: "purchase-intelligence, india-pricing, heatmap, flipkart, amazon-in, croma, reliance-digital, tco, obsolescence, sparkline, timing-signal"
  risk: "low"
---

# Purchase Intelligence

Systematic research methodology for deciding **when** to buy electronics and laptops in India (vs US alternatives) using observed prices, seasonal retail mechanics, bank/student stacking, and hardware lifecycle analysis.

## Non-Negotiable Honesty Rules
- **Never fabricate historical prices**: If an exact INR/USD price observation for a past date was not directly observed and cited, mark historical coverage as category-level seasonal cadence (`basis: "category-history"`), never as a forged product price series.
- **Separate facts from forecasts**: Observed dated prices (`verified: true`) stay distinct from seasonal predictions (`low | medium | high` confidence).
- **Never present predictions as guarantees**: Upcoming sales, cashback windows, and next-gen drops are probabilistic expectations, never guaranteed future pricing.

## 5-Step Workflow
1. **Multi-Channel Indian Price Check**: Record current pricing & SKU availability across **Amazon India**, **Flipkart**, **Croma**, **Reliance Digital**, and **manufacturer stores** (Lenovo.in CTO, ASUS E-shop, Apple India, HP Online), noting whether enterprise/CTO SKUs avoid marketplace markups.
2. **Map Unconventional Discount Windows Beyond Diwali & Republic Day**:
   - **Feb–Mar (FY-End Clearance)**: Offline retailers (Croma, Reliance Digital) & OEM corporate portals flush outgoing stock before March 31 fiscal audit.
   - **Post-Launch Clearance (Q1/Q2 post-CES)**: Previous-gen Ultrabooks dip 10–18% right as new Intel/AMD/Apple generations land in India.
   - **May–Jun (Summer / Pre-College)**: Early student promos & card cashback rotations.
   - **Jul–Aug (Peak Student / Back-to-School)**: OEM UNiDAYS / student ID discounts on CTO configs + Independence Day sales (~Aug 10–17).
   - **Sep–Nov (GIF / Big Billion Days / Black Friday)**: Historic annual floor on mass-market SKUs + 10% SBI/ICICI/Axis bank discounts.
   - **Dec (Year-End Clearance)** & **Intra-Week Rhythm**: Brand e-shops & Flipkart electronics drops frequently land **Tue–Thu** with bank-card instant discount resets at month start.
3. **Evaluate Technological Obsolescence & Lifespan**:
   - Identify current silicon generation vs announced/imminent successor (Intel Arrow/Lunar/Panther Lake, AMD Ryzen AI 300/400, Apple M4/M5).
   - Score **upgradeability** (dual DDR5 SO-DIMM vs soldered LPDDR5X, dual M.2 SSD slots, user-replaceable battery), **repairability**, **OS/security support horizon**, and calculate **annual ownership cost** (`price / expectedLifespanYears`).
4. **Compute 30 / 60 / 90-Day Wait Trade-Offs**:
   - Compare expected drop magnitude against **opportunity cost** (months delayed without productivity, warranty coverage risk, exchange-rate drift, customs risk).
   - Emit one clear signal:
     - **Buy now** (`buy-now`): Strong current value or urgency makes waiting negative EV.
     - **Wait** (`wait`): High-confidence discount window sits within 30–60 days.
     - **Upcoming gen** (`upcoming-gen`): Direct successor imminent (~60–120 days) likely triggers clearance or better silicon.
     - **Avoid** (`avoid`): Overpriced vs local/global baseline or nearing end-of-support obsolescence.
5. **Render Visually**: Feed structured timing metrics to `visual-intelligence` components (`PurchaseSignalBadge`, `PriceSparkline`, `DealHeatmap12M`), keeping deep research inside progressive disclosure (`ExpandableRow`).

## References
- [references/india-discount-calendar.md](references/india-discount-calendar.md)
- [references/obsolescence-and-tco.md](references/obsolescence-and-tco.md)
- [references/verification-rules.md](references/verification-rules.md)
