# Verification & Anti-Fabrication Policy

1. **Observed Price Log (`priceHistory`)**: Only append data points actually observed from a live store, verified search snippet, or user-recorded quote with exact `YYYY-MM-DD` date and channel label. When only current observation exists, display a single-point verified live anchor (`Live tracking`) instead of synthesizing fake jagged historical curves.
2. **Category Seasonal Heatmap**: Clearly badge 12-month heatmaps built from retail calendar patterns with `basis: "category-history"` rather than claiming per-SKU 5-year price telemetry unless product telemetry was actually recorded.
3. **Non-Guarantee Framing**: Label forward predictions (`targetPrice`, `nextWindow`, `30/60/90d wait`) with confidence tiers (`low | medium | high`) and note that vendor stock, FX, and card caps remain variable.
