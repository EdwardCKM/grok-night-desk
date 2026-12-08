export interface PerpTicker {
  symbol: string;
  pair: string;
  name: string;
  color: string;
  glyph: string;
  binanceStream?: string;
  mark: number;
  prevMark: number;
  change24h: number;
  fundingRate: number;
  openInterestM: number;
  vol24hM: number;
  sparkline: number[];
  blockedReason?: string;
}

export interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LiquidityLevel {
  price: number;
  usdK: number;
  side: "bid" | "ask";
  intensity: number;
}

export interface BotAgent {
  id: string;
  code: string;
  subtitle: string;
  side: "left" | "right";
  slot: number;
  color: string;
  metric: string;
}

export interface BotRule {
  id: string;
  name: string;
  threshold: string;
  description: string;
  enabled: boolean;
  triggers: number;
}

export interface PerpPosition {
  id: string;
  symbol: string;
  pair: string;
  side: "LONG" | "SHORT";
  leverage: number;
  entry: number;
  mark: number;
  liqPrice: number;
  stopLoss: number;
  takeProfit: number;
  sizeUsd: number;
  realizedPnl?: number;
  openTime: string;
  closeTime?: string;
  entryCandleIdx: number;
  thesis: string;
  status: "open" | "closed";
}

export interface FillRecord {
  id: string;
  time: string;
  side: "LONG" | "SHORT";
  symbol: string;
  sizeUsd: number;
  price: number;
  pnl?: number;
  tag: string;
}

export interface OpenOrder {
  id: string;
  symbol: string;
  type: "STOP LOSS" | "TAKE PROFIT" | "LIMIT";
  price: number;
  sizeUsd: number;
  reduceOnly: boolean;
}

export interface NewsWireItem {
  id: string;
  time: string;
  source: string;
  channel: "headlines" | "wire";
  title: string;
  symbol: string;
  movePct: number;
}

export interface Wire5mItem {
  symbol: string;
  price: number;
  move5m: number;
  volBoost: string;
}

export interface EquitySample {
  time: string;
  balance: number;
  equity: number;
}

export interface RealizedStep {
  time: string;
  total: number;
}

export interface AltBreadthPoint {
  time: string;
  advancing: number;
  total: number;
  score: number;
}

export interface FundingSample {
  time: string;
  rate: number;
  baseline: number;
}

export interface PerpTradePrint {
  id: string;
  time: string;
  side: "BUY" | "SELL";
  price: number;
  sizeUsd: number;
  maker: string;
}

export interface HolderCluster {
  tier: string;
  addressCount: number;
  oiSharePct: number;
  netBias: "LONG" | "SHORT" | "NEUTRAL";
}

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function generateCandles(symbol: string, mark: number, driftSign: number): Candle[] {
  let hash = 0;
  for (let i = 0; i < symbol.length; i += 1) {
    hash += symbol.charCodeAt(i) * (i + 11);
  }
  const count = 56;
  const volScale = mark * 0.0055;
  const rawCloses: number[] = [];
  let cursor = mark * (driftSign >= 0 ? 0.962 : 1.038);

  for (let i = 0; i < count; i += 1) {
    const wave = Math.sin((i + (hash % 7)) * 0.25) * volScale * 0.65;
    const step = (seededNoise(hash + i * 3.7) - 0.48 + driftSign * 0.14) * volScale;
    cursor = Math.max(mark * 0.72, cursor + step + wave * 0.2);
    rawCloses.push(cursor);
  }

  const finalShift = mark - rawCloses[rawCloses.length - 1];
  const bars: Candle[] = [];

  for (let i = 0; i < count; i += 1) {
    const close = rawCloses[i] + finalShift * (i / (count - 1));
    const open = i === 0 ? close * (1 - driftSign * 0.003) : bars[i - 1].close;
    const high = Math.max(open, close) + (0.2 + seededNoise(hash + i * 11.3) * 0.75) * volScale * 0.6;
    const low = Math.min(open, close) - (0.2 + seededNoise(hash + i * 17.9) * 0.75) * volScale * 0.6;
    const mins = i * 5;
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");

    bars.push({
      time: `${hh}:${mm}`,
      open,
      high,
      low,
      close,
      volume: Math.round(90000 + seededNoise(hash + i * 5.9) * 520000),
    });
  }
  return bars;
}

function generateLiquidity(candles: Candle[], mark: number, symbol: string): LiquidityLevel[] {
  let minP = Infinity;
  let maxP = -Infinity;
  for (const c of candles) {
    if (c.low < minP) minP = c.low;
    if (c.high > maxP) maxP = c.high;
  }
  const pad = (maxP - minP) * 0.14;
  const lowB = minP - pad;
  const highB = maxP + pad;
  const bands = 28;
  const step = (highB - lowB) / bands;

  let seed = 23;
  for (let i = 0; i < symbol.length; i += 1) {
    seed += symbol.charCodeAt(i);
  }

  const levels: LiquidityLevel[] = [];
  for (let i = 0; i < bands; i += 1) {
    const price = lowB + (i + 0.5) * step;
    const cluster1 = Math.exp(-Math.pow((i - 9) / 2.8, 2));
    const cluster2 = Math.exp(-Math.pow((i - 19) / 3.1, 2));
    const rand = seededNoise(seed + i * 6.7);
    const intensity = Math.min(1, 0.16 + cluster1 * 0.45 + cluster2 * 0.42 + rand * 0.3);
    levels.push({
      price,
      usdK: Math.round(intensity * 940 + 45),
      side: price <= mark ? "bid" : "ask",
      intensity,
    });
  }
  return levels;
}

const BASE_TICKERS: Omit<PerpTicker, "sparkline">[] = [
  {
    symbol: "XMR",
    pair: "XMR-USD",
    name: "Monero Perp",
    color: "#f97316",
    glyph: "M",
    mark: 297.35,
    prevMark: 292.7,
    change24h: 1.59,
    fundingRate: 0.0044,
    openInterestM: 48.2,
    vol24hM: 214.6,
  },
  {
    symbol: "BTC",
    pair: "BTC-USD",
    name: "Bitcoin Perp",
    color: "#f59e0b",
    glyph: "B",
    binanceStream: "btcusdt",
    mark: 96420.5,
    prevMark: 95180.0,
    change24h: 1.3,
    fundingRate: 0.0102,
    openInterestM: 4820.5,
    vol24hM: 18420.0,
  },
  {
    symbol: "ETH",
    pair: "ETH-USD",
    name: "Ethereum Perp",
    color: "#6366f1",
    glyph: "E",
    binanceStream: "ethusdt",
    mark: 3435.8,
    prevMark: 3478.2,
    change24h: -1.22,
    fundingRate: 0.0078,
    openInterestM: 2140.8,
    vol24hM: 9120.4,
  },
  {
    symbol: "LTC",
    pair: "LTC-USD",
    name: "Litecoin Perp",
    color: "#60a5fa",
    glyph: "L",
    binanceStream: "ltcusdt",
    mark: 118.42,
    prevMark: 113.2,
    change24h: 4.61,
    fundingRate: 0.0061,
    openInterestM: 142.3,
    vol24hM: 618.2,
  },
  {
    symbol: "HYPE",
    pair: "HYPE-USD",
    name: "Hyperliquid Perp",
    color: "#10b981",
    glyph: "H",
    mark: 24.66,
    prevMark: 22.9,
    change24h: 7.69,
    fundingRate: 0.0145,
    openInterestM: 386.0,
    vol24hM: 1290.5,
  },
  {
    symbol: "SOL",
    pair: "SOL-USD",
    name: "Solana Perp",
    color: "#a855f7",
    glyph: "S",
    binanceStream: "solusdt",
    mark: 228.4,
    prevMark: 223.8,
    change24h: 2.06,
    fundingRate: 0.0088,
    openInterestM: 1490.2,
    vol24hM: 4980.1,
  },
  {
    symbol: "HBAR",
    pair: "HBAR-USD",
    name: "Hedera Perp",
    color: "#38bdf8",
    glyph: "Hb",
    binanceStream: "hbarusdt",
    mark: 0.2856,
    prevMark: 0.2738,
    change24h: 4.31,
    fundingRate: 0.0052,
    openInterestM: 64.8,
    vol24hM: 198.4,
  },
  {
    symbol: "ALGO",
    pair: "ALGO-USD",
    name: "Algorand Perp",
    color: "#14b8a6",
    glyph: "A",
    binanceStream: "algousdt",
    mark: 0.4128,
    prevMark: 0.425,
    change24h: -2.87,
    fundingRate: -0.0018,
    openInterestM: 39.2,
    vol24hM: 112.0,
  },
  {
    symbol: "STRK",
    pair: "STRK-USD",
    name: "Starknet Perp",
    color: "#8b5cf6",
    glyph: "St",
    binanceStream: "strkusdt",
    mark: 0.5534,
    prevMark: 0.5625,
    change24h: -1.62,
    fundingRate: -0.0009,
    openInterestM: 44.1,
    vol24hM: 88.6,
  },
  {
    symbol: "ENA",
    pair: "ENA-USD",
    name: "Ethena Perp",
    color: "#0ea5e9",
    glyph: "En",
    binanceStream: "enausdt",
    mark: 0.942,
    prevMark: 0.899,
    change24h: 4.78,
    fundingRate: 0.0112,
    openInterestM: 194.5,
    vol24hM: 540.9,
  },
  {
    symbol: "MEME",
    pair: "MEME-USD",
    name: "Memecoin Perp",
    color: "#ec4899",
    glyph: "Me",
    binanceStream: "memeusdt",
    mark: 0.01482,
    prevMark: 0.0144,
    change24h: 2.92,
    fundingRate: 0.0031,
    openInterestM: 22.4,
    vol24hM: 76.2,
  },
  {
    symbol: "ZEC",
    pair: "ZEC-USD",
    name: "Zcash Perp",
    color: "#eab308",
    glyph: "Z",
    binanceStream: "zecusdt",
    mark: 58.9,
    prevMark: 56.4,
    change24h: 4.43,
    fundingRate: 0.0049,
    openInterestM: 28.1,
    vol24hM: 94.3,
  },
  {
    symbol: "PUMP",
    pair: "PUMP-USD",
    name: "Pump Micro Perp",
    color: "#ef4444",
    glyph: "P",
    mark: 0.00841,
    prevMark: 0.00912,
    change24h: -7.79,
    fundingRate: -0.0195,
    openInterestM: 4.8,
    vol24hM: 18.2,
    blockedReason: "Spread > 85 bps · Thin Liquidity Gate",
  },
];

export const INITIAL_TICKERS: PerpTicker[] = BASE_TICKERS.map((item) => {
  const bars = generateCandles(item.symbol, item.mark, item.change24h >= 0 ? 1 : -1);
  return {
    ...item,
    sparkline: bars.filter((_, i) => i % 2 === 0).slice(-24).map((b) => b.close),
  };
});

export const INITIAL_CANDLES: Record<string, Candle[]> = Object.fromEntries(
  INITIAL_TICKERS.map((t) => [
    t.symbol,
    generateCandles(t.symbol, t.mark, t.change24h >= 0 ? 1 : -1),
  ])
);

export const INITIAL_LIQUIDITY: Record<string, LiquidityLevel[]> = Object.fromEntries(
  INITIAL_TICKERS.map((t) => [
    t.symbol,
    generateLiquidity(INITIAL_CANDLES[t.symbol], t.mark, t.symbol),
  ])
);

export const BOT_AGENTS: BotAgent[] = [
  {
    id: "scanner",
    code: "SCANNER",
    subtitle: "1,354 pairs",
    side: "left",
    slot: 0,
    color: "#f97316",
    metric: "momentum scan",
  },
  {
    id: "volume",
    code: "VOLUME",
    subtitle: "3.2x RVol gate",
    side: "left",
    slot: 1,
    color: "#3b82f6",
    metric: "CVD spike",
  },
  {
    id: "news_gate",
    code: "NEWS GATE",
    subtitle: "headline veto",
    side: "left",
    slot: 2,
    color: "#f43f5e",
    metric: "post-quantum",
  },
  {
    id: "sizer",
    code: "SIZER",
    subtitle: "2.5% risk cap",
    side: "left",
    slot: 3,
    color: "#f59e0b",
    metric: "5x–20x kelly",
  },
  {
    id: "executor",
    code: "EXECUTOR",
    subtitle: "post-only / IOC",
    side: "right",
    slot: 0,
    color: "#10b981",
    metric: "0.4 bps slip",
  },
  {
    id: "stop_guard",
    code: "STOP GUARD",
    subtitle: "-30% margin SL",
    side: "right",
    slot: 1,
    color: "#14b8a6",
    metric: "enforced",
  },
  {
    id: "take_profit",
    code: "TAKE PROFIT",
    subtitle: "scale +2.4R",
    side: "right",
    slot: 2,
    color: "#a855f7",
    metric: "ask wall trim",
  },
  {
    id: "logger",
    code: "LOGGER",
    subtitle: "audit ledger",
    side: "right",
    slot: 3,
    color: "#6366f1",
    metric: "100% synced",
  },
];

export const INITIAL_BOT_RULES: BotRule[] = [
  {
    id: "sl_margin",
    name: "Hard Stop-Loss (-30% Margin)",
    threshold: "-30% margin",
    description: "Attach reduce-only hard stop immediately upon every perp fill.",
    enabled: true,
    triggers: 0,
  },
  {
    id: "max_risk",
    name: "Max Position Risk per Trade",
    threshold: "2.5% equity",
    description: "Position sizer caps downside risk per setup relative to live equity.",
    enabled: true,
    triggers: 1,
  },
  {
    id: "lev_cap",
    name: "Adaptive Leverage Ceiling",
    threshold: "<= 20x max",
    description: "Low-OI alts limited to 5x while BTC/ETH permit up to 20x.",
    enabled: true,
    triggers: 0,
  },
  {
    id: "news_veto",
    name: "News Gate Volatility Veto",
    threshold: "Spread > 85 bps",
    description: "Pause entries on coins flagged by emergency headline spikes or wide spreads.",
    enabled: true,
    triggers: 1,
  },
  {
    id: "tp_trail",
    name: "Liquidity Wall Scale-Out",
    threshold: "2.4R target",
    description: "Automatically trim 50% size into resting heatmap ask/bid liquidity clusters.",
    enabled: true,
    triggers: 3,
  },
];

// Reconciled mathematically: from $150.00 + realized +$349.70 + unrealized +$6.82 = $506.52
export const INITIAL_OPEN_POSITIONS: PerpPosition[] = [
  {
    id: "pos-xmr",
    symbol: "XMR",
    pair: "XMR-USD",
    side: "LONG",
    leverage: 5,
    entry: 291.74,
    mark: 297.35,
    liqPrice: 238.1,
    stopLoss: 274.24,
    takeProfit: 316.4,
    sizeUsd: 354.76,
    openTime: "00:08:11",
    entryCandleIdx: 24,
    thesis: "Bid liquidity stacked at $289-$292 heatmap bands while CVD turned sharply positive.",
    status: "open",
  },
];

export const INITIAL_CLOSED_POSITIONS: PerpPosition[] = [
  {
    id: "closed-hype",
    symbol: "HYPE",
    pair: "HYPE-USD",
    side: "LONG",
    leverage: 10,
    entry: 22.84,
    mark: 24.48,
    liqPrice: 20.6,
    stopLoss: 22.15,
    takeProfit: 24.5,
    sizeUsd: 2064.4,
    realizedPnl: 148.2,
    openTime: "00:01:14",
    closeTime: "00:03:48",
    entryCandleIdx: 12,
    thesis: "Breakout above midnight VWAP backed by 3.4x spot-led volume.",
    status: "closed",
  },
  {
    id: "closed-btc-short",
    symbol: "BTC",
    pair: "BTC-USD",
    side: "SHORT",
    leverage: 20,
    entry: 97120.0,
    mark: 95980.0,
    liqPrice: 101850.0,
    stopLoss: 97840.0,
    takeProfit: 95950.0,
    sizeUsd: 7871.0,
    realizedPnl: 92.4,
    openTime: "00:04:02",
    closeTime: "00:05:39",
    entryCandleIdx: 18,
    thesis: "Rejected heavy ask wall liquidity band at $97.2k.",
    status: "closed",
  },
  {
    id: "closed-ltc",
    symbol: "LTC",
    pair: "LTC-USD",
    side: "LONG",
    leverage: 10,
    entry: 112.9,
    mark: 117.85,
    liqPrice: 102.4,
    stopLoss: 109.5,
    takeProfit: 118.0,
    sizeUsd: 1462.0,
    realizedPnl: 64.1,
    openTime: "00:06:10",
    closeTime: "00:07:22",
    entryCandleIdx: 22,
    thesis: "Momentum rotation into legacy PoW alts with clean funding.",
    status: "closed",
  },
  {
    id: "closed-btc-long",
    symbol: "BTC",
    pair: "BTC-USD",
    side: "LONG",
    leverage: 15,
    entry: 95640.0,
    mark: 96380.0,
    liqPrice: 89420.0,
    stopLoss: 94850.0,
    takeProfit: 96400.0,
    sizeUsd: 5816.2,
    realizedPnl: 45.0,
    openTime: "00:07:45",
    closeTime: "00:08:40",
    entryCandleIdx: 30,
    thesis: "Reclaimed intraday equilibrium with rising alt breadth.",
    status: "closed",
  },
];

export const INITIAL_FILLS: FillRecord[] = [
  { id: "f-8", time: "00:08:40", side: "LONG", symbol: "BTC", sizeUsd: 5816.2, price: 96380.0, pnl: 45.0, tag: "TP" },
  { id: "f-7", time: "00:08:11", side: "LONG", symbol: "XMR", sizeUsd: 354.76, price: 291.74, tag: "OPEN" },
  { id: "f-6", time: "00:07:45", side: "LONG", symbol: "BTC", sizeUsd: 5816.2, price: 95640.0, tag: "OPEN" },
  { id: "f-5", time: "00:07:22", side: "LONG", symbol: "LTC", sizeUsd: 1462.0, price: 117.85, pnl: 64.1, tag: "TP" },
  { id: "f-4", time: "00:06:10", side: "LONG", symbol: "LTC", sizeUsd: 1462.0, price: 112.9, tag: "OPEN" },
  { id: "f-3", time: "00:05:39", side: "SHORT", symbol: "BTC", sizeUsd: 7871.0, price: 95980.0, pnl: 92.4, tag: "TP" },
  { id: "f-2", time: "00:03:48", side: "LONG", symbol: "HYPE", sizeUsd: 2064.4, price: 24.48, pnl: 148.2, tag: "TP" },
  { id: "f-1", time: "00:01:14", side: "LONG", symbol: "HYPE", sizeUsd: 2064.4, price: 22.84, tag: "OPEN" },
];

export const INITIAL_ORDERS: OpenOrder[] = [
  { id: "o-1", symbol: "XMR", type: "STOP LOSS", price: 274.24, sizeUsd: 354.76, reduceOnly: true },
  { id: "o-2", symbol: "XMR", type: "TAKE PROFIT", price: 316.4, sizeUsd: 177.38, reduceOnly: true },
  { id: "o-3", symbol: "SOL", type: "LIMIT", price: 224.5, sizeUsd: 620.0, reduceOnly: false },
];

export const INITIAL_HEADLINES: NewsWireItem[] = [
  {
    id: "n-1",
    time: "00:09:04",
    source: "CoinTelegraph",
    channel: "headlines",
    title: "Bitcoin ETF spot inflows cross $480M ahead of Asia open",
    symbol: "BTC",
    movePct: 1.3,
  },
  {
    id: "n-2",
    time: "00:08:22",
    source: "The Block",
    channel: "headlines",
    title: "Vitalik outlines post-quantum signature roadmap for Ethereum L1",
    symbol: "ETH",
    movePct: -1.22,
  },
  {
    id: "n-3",
    time: "00:06:51",
    source: "Decrypt",
    channel: "wire",
    title: "Hyperliquid perp open interest reaches fresh weekly high led by HYPE",
    symbol: "HYPE",
    movePct: 7.69,
  },
  {
    id: "n-4",
    time: "00:05:18",
    source: "CryptoSlate",
    channel: "wire",
    title: "Privacy coins catch bid as Monero and Zcash spot spreads tighten",
    symbol: "XMR",
    movePct: 1.59,
  },
];

export const INITIAL_WIRE_5M: Wire5mItem[] = [
  { symbol: "HYPE", price: 24.66, move5m: 2.18, volBoost: "3.4x vol" },
  { symbol: "BTC", price: 96420.5, move5m: 0.48, volBoost: "1.9x vol" },
  { symbol: "XMR", price: 297.35, move5m: 0.84, volBoost: "2.4x vol" },
  { symbol: "HBAR", price: 0.2856, move5m: 1.12, volBoost: "2.1x vol" },
  { symbol: "ETH", price: 3435.8, move5m: -0.62, volBoost: "1.7x vol" },
];

export const INITIAL_EQUITY_CURVE: EquitySample[] = [
  { time: "00:00", balance: 150.0, equity: 150.0 },
  { time: "00:01", balance: 150.0, equity: 168.4 },
  { time: "00:02", balance: 150.0, equity: 215.8 },
  { time: "00:03", balance: 298.2, equity: 298.2 },
  { time: "00:04", balance: 298.2, equity: 334.6 },
  { time: "00:05", balance: 390.6, equity: 390.6 },
  { time: "00:06", balance: 390.6, equity: 422.9 },
  { time: "00:07", balance: 454.7, equity: 468.5 },
  { time: "00:08", balance: 499.7, equity: 504.2 },
  { time: "00:09", balance: 499.7, equity: 506.52 },
];

export const INITIAL_REALIZED_STEPS: RealizedStep[] = [
  { time: "00:00", total: 0 },
  { time: "00:03", total: 148.2 },
  { time: "00:05", total: 240.6 },
  { time: "00:07", total: 304.7 },
  { time: "00:08", total: 349.7 },
];

export const INITIAL_BREADTH_BARS: AltBreadthPoint[] = [
  { time: "00:01", advancing: 242, total: 398, score: 0.44 },
  { time: "00:02", advancing: 268, total: 398, score: 0.68 },
  { time: "00:03", advancing: 284, total: 398, score: 0.82 },
  { time: "00:04", advancing: 221, total: 398, score: 0.22 },
  { time: "00:05", advancing: 172, total: 398, score: -0.28 },
  { time: "00:06", advancing: 154, total: 398, score: -0.46 },
  { time: "00:07", advancing: 185, total: 398, score: -0.15 },
  { time: "00:08", advancing: 256, total: 398, score: 0.56 },
  { time: "00:09", advancing: 300, total: 398, score: 0.88 },
  { time: "00:09", advancing: 288, total: 398, score: 0.76 },
];

export const INITIAL_FUNDING_SERIES: FundingSample[] = [
  { time: "00:00", rate: 0.0012, baseline: 0 },
  { time: "00:02", rate: 0.0021, baseline: 0 },
  { time: "00:04", rate: 0.0018, baseline: 0 },
  { time: "00:06", rate: 0.0034, baseline: 0 },
  { time: "00:08", rate: 0.0039, baseline: 0 },
  { time: "00:09", rate: 0.0044, baseline: 0 },
];

export function buildTradesTape(symbol: string, mark: number): PerpTradePrint[] {
  const rows: PerpTradePrint[] = [];
  for (let i = 0; i < 8; i += 1) {
    const buy = i % 3 !== 1;
    const drift = (seededNoise(symbol.length * 19 + i * 7) - 0.48) * mark * 0.0012;
    const sizeUsd = Math.round(1400 + seededNoise(i * 11 + mark) * 18500);
    rows.push({
      id: `${symbol}-t-${i}`,
      time: `00:09:${String(54 - i * 5).padStart(2, "0")}`,
      side: buy ? "BUY" : "SELL",
      price: mark + drift,
      sizeUsd,
      maker: i % 2 === 0 ? "post-only" : "taker-ioc",
    });
  }
  return rows;
}

export function buildHoldersClusters(): HolderCluster[] {
  return [
    { tier: "Whales (> $5M OI)", addressCount: 14, oiSharePct: 34.2, netBias: "LONG" },
    { tier: "Quant Funds ($500k–$5M)", addressCount: 68, oiSharePct: 41.6, netBias: "LONG" },
    { tier: "Perp Arbitrage Desks", addressCount: 192, oiSharePct: 16.4, netBias: "NEUTRAL" },
    { tier: "Retail Leveraged", addressCount: 3410, oiSharePct: 7.8, netBias: "SHORT" },
  ];
}
