# Equity-only layout correction — prior rendering

**Current rendering:** [the user-supplied rounded component is now applied](../equity-rounded/README.md). The layout restoration below remains in place; its linear connector/shading screenshots are historical.

The reference applies to the equity curve, not its neighboring monthly bar chart. The added monthly feature has been removed. **Visual review is still open.**

## Equity treatment

![Current equity: emerald fade, subdued boundary, no dotted grid](individual-dashboard-dark-1440-equity.png)

[Previous rejected treatment](../checkpoint-4-reference/after/individual-dashboard-dark-1440-pair.png) · [Light mode](individual-dashboard-light-1440-equity.png) · [390px](individual-dashboard-dark-390-equity.png) · [320px](individual-dashboard-dark-320-equity.png) · [768px](individual-dashboard-light-768-equity.png).

## Original Dashboard neighbor restored

![Equity with original Trade status panel](dashboard-dark-1440-layout.png)

## Original Analytics neighbors restored

![Equity/drawdown with Win/loss and Profit/loss panels](analytics-dark-1440-layout.png)

[Global normalized R](global-analytics-dark-1440-equity.png) · [Global light mobile](global-dashboard-light-390-equity.png) · [Negative dark data](negative-dark-390.png) · [Negative light data](negative-light-390.png).

No smoothing, fabricated observations or new financial calculations. Drawdown is unchanged. Existing monthly tables and multi-year heatmap remain; the unsolicited monthly bar component is deleted.

[32-view numerical comparison](results/value-comparison.json) · [Browser validation and restored-layout checks](results/browser.txt) · [Real Django/PostgreSQL integration](results/real.txt) · [Full manifest](results/manifest.json) · [Correction report](../../CHECKPOINT_4_EQUITY_CORRECTION.md).

Source: `d31be37`, existing `feat/phase-a-foundation` branch. All screenshot data is synthetic test data from the same fixed 96 trades used in the prior delivery. Before/after checks preserve every KPI, status count and existing table value. The complete 32-view capture matrix remains reproducible with `tests/equity-reference-browser.mjs`; these are focused review captures. Nothing is merged or deployed.
