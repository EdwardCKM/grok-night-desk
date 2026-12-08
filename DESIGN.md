# Design System: Grok Bot Night Desk

## 1. Visual Theme & Atmosphere
Grok Bot Night Desk is an ultra-deep obsidian cryptocurrency perpetuals AI trading terminal inspired by rule-based automated night trading desks. It opens immediately into live execution telemetry with zero marketing hero banner, relying on luminous semantic contrast against a near-pitch-black canvas, crisp 1px slate structural borders, and tabular-numeric precision.

## 2. Color Palette & Roles
* **Pitch Obsidian Canvas (`#040609`):** Deepest viewport background eliminating eye strain and accentuating glowing order-book heatmaps.
* **Deep Carbon Panel (`#090d14`):** Card container surface cleanly separated by crisp 1px slate hairlines.
* **Interactive Hover Surface (`#0f1624`):** Elevated row highlight, active pair button tint, and sticky table header surface.
* **Slate Hairline Border (`#162032`):** Subtle 1px card boundaries and tabular grid dividers.
* **Electric Cyan (`#38bdf8`) & Luminous Azure (`#0ea5e9` / `#2563eb`):** Glowing balance mountain area stroke and gradient fill, vivid resting order-book liquidity heatmap heat bands, central Grok bot orbital arc rings, and active tab underlines.
* **Emerald Signal (`#10b981`):** Positive Night PnL, long perpetual positions, bullish candlesticks, glowing stepped Realized PNL curve, positive funding rates, and advancing alt-breadth histogram bars.
* **Crimson Alert (`#ef4444`):** Short perpetual positions, bearish candlesticks, negative moves, `SL stop -30% margin` guardrail lines, liquidation prices, and declining alt-breadth histogram bars.
* **Agent Multi-Accent Nodes:** Orange (`#f97316`), Blue (`#3b82f6`), Rose (`#f43f5e`), Amber (`#f59e0b`), Emerald (`#10b981`), Teal (`#14b8a6`), Violet (`#a855f7`), and Indigo (`#6366f1`) strictly assigned to the 8 functional pipeline node emblems.
* **High-Contrast Ink (`#f1f5f9`) & Muted Steel (`#94a3b8`):** Primary typography and secondary labels meeting >= 7:1 contrast on `#090d14`.

## 3. Typography Rules
* **Font Families (Max 2):**
  * **Sans UI:** `Fira Sans` (`system-ui`, `sans-serif`) for panel titles, tab controls, and news headlines.
  * **Monospace Metrics & Tickers:** `Fira Code` strictly for perpetual pair symbols, mark prices, funding countdowns, ROE percentages, and execution timestamps.
* **Numeric Alignment:** Strict `font-variant-numeric: tabular-nums` across every readout, ticker strip, KPI metric, and table cell.
* **Dense Dashboard 4-Step Scale:** `28px` primary Balance KPI readout, `14px` panel headers, `13px` header/table/body data (zero `< 13px` text in top header), and `12px` axis/timestamp captions.

## 4. Component Stylings & Hygiene
* **Cards & Tabs:** Subtly rounded (`8px`) panels with zero nested card-in-card cages. Tabs (`role="tab"`) always combine crisp ink color with a `2px` bottom cyan border indicator.
* **Coin Emblems:** Circular SVG/CSS geometric coin badges with distinct brand accent colors rather than emojis.
* **Dialogs & Controls:** Native `<dialog closedby="any">` modals with Safari light-dismiss fallback, explicit CSS transitions (`150ms–200ms`, never `transition-all`), zero decorative non-interactive pills, zero em-dashes, and full `prefers-reduced-motion` support.
