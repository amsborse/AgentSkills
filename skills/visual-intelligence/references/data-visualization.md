# Data & Numerical Visualization

1. **Tabular Numerals Everywhere**: Every price, currency conversion, discount %, vote ratio (`5/6`), and rank movement uses `font-variant-numeric: tabular-nums`.
2. **Comparison Basis & Currency Clarity**:
   - Always label country flags (inline SVG — crisp on Windows, macOS, Linux, mobile) beside local vs US pricing.
   - Show equivalent unit basis cleanly (e.g., `₹1.35L–₹1.80L` vs `$1,750 (~₹1.46L)`).
3. **Charts Only When Numbers Alone Lose**:
   - Use a compact SVG ring (`ConsensusMeter`) to communicate `X/N` voting progress at a glance.
   - Avoid multi-axis bar/pie charts when a single large metric + signed delta communicates faster.
4. **Consensus Indicators**: Keep voter avatar slots in a fixed left-to-right order (`[A][B][A][D][M][✦]`) with individual voted/pending state dots below each circle so missing consensus is immediately scannable across rows.
