import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, Star } from "lucide-react";
import { CoinBadge } from "@/components/CoinBadge";
import { NightTabs } from "@/components/NightTabs";
import type { PerpPosition, PerpTicker } from "@/data/nightDeskData";
import { cn, fmtPct, fmtPrice, fmtUsd } from "@/lib/utils";

interface ScannerAndPositionsProps {
  tickers: PerpTicker[];
  watchlisted: Set<string>;
  selectedSymbol: string;
  onSelectSymbol: (sym: string) => void;
  onToggleWatch: (sym: string) => void;
  positions: PerpPosition[];
  closedPositions: PerpPosition[];
  onManagePosition: (pos: PerpPosition) => void;
}

type ScannerTab = "scanner" | "watchlist" | "blocked";
type PositionsTab = "positions" | "history";

function MiniSpark({ values, positive }: { values: number[]; positive: boolean }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.00001, max - min);
  const w = 74;
  const h = 22;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 2 - ((v - min) / span) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline
        fill="none"
        stroke={positive ? "#10b981" : "#ef4444"}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export function ScannerAndPositions({
  tickers,
  watchlisted,
  selectedSymbol,
  onSelectSymbol,
  onToggleWatch,
  positions,
  closedPositions,
  onManagePosition,
}: ScannerAndPositionsProps) {
  const [scanTab, setScanTab] = useState<ScannerTab>("scanner");
  const [posTab, setPosTab] = useState<PositionsTab>("positions");
  const [search, setSearch] = useState("");

  const visibleTickers = useMemo(() => {
    const q = search.trim().toUpperCase();
    return tickers.filter((t) => {
      if (scanTab === "watchlist" && !watchlisted.has(t.symbol)) return false;
      if (scanTab === "blocked" && !t.blockedReason) return false;
      if (q && !t.symbol.includes(q) && !t.name.toUpperCase().includes(q)) return false;
      return true;
    });
  }, [tickers, scanTab, watchlisted, search]);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      {/* Scanner Panel */}
      <section className="night-panel flex flex-col lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#162032] px-3 pt-2">
          <div className="flex items-center gap-2 pb-1.5">
            <h2 className="text-[14px] font-semibold text-[#f1f5f9]">Scanner</h2>
            <span className="whitespace-nowrap font-mono text-[12px] text-[#94a3b8] tabular-nums">
              1,354 pairs
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter pair..."
                aria-label="Filter perpetuals scanner"
                className="h-7 w-28 rounded border border-[#162032] bg-[#06090f] pr-2 pl-7 font-mono text-[12px] text-[#f1f5f9] placeholder:text-[#64748b] focus:border-[#38bdf8] focus:outline-none sm:w-32"
              />
            </div>

            <NightTabs
              label="Scanner filter tabs"
              value={scanTab}
              onChange={setScanTab}
              className="border-b-0"
              options={[
                { id: "scanner", label: "Scanner" },
                { id: "watchlist", label: `Watchlist (${watchlisted.size})` },
                { id: "blocked", label: "Blocked" },
              ]}
            />
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="night-scanner-caption"
          className="table-scroll-region max-h-[290px]"
        >
          <table className="w-full min-w-[490px] border-collapse text-left text-[13px]">
            <caption id="night-scanner-caption" className="sr-only">
              Perpetual markets scanner table with live marks, 24h delta, and sparklines
            </caption>
            <thead className="sticky top-0 z-10 bg-[#0f1624] text-[#94a3b8]">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Pair
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Mark
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  24h
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  24h Curve
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  watch
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162032]">
              {visibleTickers.map((coin) => {
                const up = coin.change24h >= 0;
                const active = coin.symbol === selectedSymbol;
                const isWatched = watchlisted.has(coin.symbol);
                return (
                  <tr
                    key={coin.symbol}
                    className={cn(
                      "transition-colors duration-150 hover:bg-[#0f1624]",
                      active && "bg-[#0f1624]/90"
                    )}
                  >
                    <th scope="row" className="px-3 py-2 font-normal">
                      <button
                        type="button"
                        onClick={() => onSelectSymbol(coin.symbol)}
                        className="flex items-center gap-2.5 text-left hover:text-[#38bdf8]"
                      >
                        <CoinBadge glyph={coin.glyph} color={coin.color} size="sm" />
                        <span>
                          <span className="block font-mono font-semibold text-[#f1f5f9]">
                            {coin.symbol}
                          </span>
                          <span className="block text-[12px] text-[#94a3b8]">
                            {coin.blockedReason ? coin.blockedReason : coin.name}
                          </span>
                        </span>
                      </button>
                    </th>
                    <td className="px-3 py-2 text-right font-mono text-[#f1f5f9] tabular-nums">
                      {fmtPrice(coin.mark)}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2 text-right font-mono font-medium tabular-nums",
                        up ? "text-[#10b981]" : "text-[#ef4444]"
                      )}
                    >
                      {fmtPct(coin.change24h)}
                    </td>
                    <td className="px-3 py-2">
                      <MiniSpark values={coin.sparkline} positive={up} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        aria-pressed={isWatched}
                        aria-label={isWatched ? `Remove ${coin.symbol}` : `Watch ${coin.symbol}`}
                        onClick={() => onToggleWatch(coin.symbol)}
                        className={cn(
                          "inline-flex items-center justify-center rounded border p-1.5 transition-colors duration-150",
                          isWatched
                            ? "border-[#f59e0b]/45 bg-[#f59e0b]/12 text-[#fbbf24]"
                            : "border-[#162032] bg-[#06090f] text-[#94a3b8] hover:text-[#f1f5f9]"
                        )}
                      >
                        <Star
                          className="h-3.5 w-3.5"
                          fill={isWatched ? "currentColor" : "none"}
                          aria-hidden="true"
                        />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Positions Panel */}
      <section className="night-panel flex flex-col lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#162032] px-3 pt-2">
          <div className="flex items-center gap-2 pb-1.5">
            <h2 className="text-[14px] font-semibold text-[#f1f5f9]">Positions</h2>
            <span className="whitespace-nowrap font-mono text-[12px] text-[#94a3b8] tabular-nums">
              {positions.length} open · {closedPositions.length} closed
            </span>
          </div>

          <NightTabs
            label="Positions status tabs"
            value={posTab}
            onChange={setPosTab}
            className="border-b-0"
            options={[
              { id: "positions", label: `Positions (${positions.length})` },
              { id: "history", label: `History (${closedPositions.length})` },
            ]}
          />
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="night-positions-caption"
          className="table-scroll-region max-h-[290px]"
        >
          <table className="w-full min-w-[540px] border-collapse text-left font-mono text-[13px] tabular-nums">
            <caption id="night-positions-caption" className="sr-only">
              Active and closed perpetual positions with entry, mark, liquidation, size, and ROE
            </caption>
            <thead className="sticky top-0 z-10 bg-[#0f1624] font-sans text-[#94a3b8]">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Side
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Entry
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {posTab === "positions" ? "Mark" : "Exit"}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Liq.
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Size
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  PnL (ROE)
                </th>
                {posTab === "positions" && (
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Desk
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162032]">
              {(posTab === "positions" ? positions : closedPositions).map((pos) => {
                const coinMeta = tickers.find((t) => t.symbol === pos.symbol);
                const pnl =
                  pos.status === "closed"
                    ? pos.realizedPnl ?? 0
                    : ((pos.side === "LONG"
                        ? pos.mark - pos.entry
                        : pos.entry - pos.mark) /
                        pos.entry) *
                      pos.sizeUsd;
                const roe = ((pnl * pos.leverage) / Math.max(1, pos.sizeUsd)) * 100;
                const gain = pnl >= 0;

                return (
                  <tr
                    key={pos.id}
                    className={cn(
                      "transition-colors duration-150 hover:bg-[#0f1624]",
                      pos.status === "closed" && "opacity-75"
                    )}
                  >
                    <th scope="row" className="px-3 py-2 font-normal">
                      <button
                        type="button"
                        onClick={() => onSelectSymbol(pos.symbol)}
                        className="flex items-center gap-2 text-left hover:text-[#38bdf8]"
                      >
                        {coinMeta && (
                          <CoinBadge glyph={coinMeta.glyph} color={coinMeta.color} size="sm" />
                        )}
                        <span>
                          <span className="block font-semibold text-[#f1f5f9]">
                            {pos.symbol}{" "}
                            <span
                              className={
                                pos.side === "LONG" ? "text-[#10b981]" : "text-[#ef4444]"
                              }
                            >
                              {pos.side} {pos.leverage}x
                            </span>
                          </span>
                          <span className="block text-[12px] text-[#94a3b8]">
                            {pos.openTime}
                          </span>
                        </span>
                      </button>
                    </th>
                    <td className="px-3 py-2 text-right text-[#cbd5e1]">
                      {fmtPrice(pos.entry)}
                    </td>
                    <td className="px-3 py-2 text-right text-[#f1f5f9]">
                      {fmtPrice(pos.mark)}
                    </td>
                    <td className="px-3 py-2 text-right text-[#ef4444]">
                      {fmtPrice(pos.liqPrice)}
                    </td>
                    <td className="px-3 py-2 text-right text-[#cbd5e1]">
                      {fmtUsd(pos.sizeUsd)}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2 text-right font-semibold",
                        gain ? "text-[#10b981]" : "text-[#ef4444]"
                      )}
                    >
                      <div>{fmtUsd(pnl, true)}</div>
                      <div className="text-[12px] font-normal">
                        ({fmtPct(roe)})
                      </div>
                    </td>
                    {posTab === "positions" && (
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onManagePosition(pos)}
                          aria-label={`Manage ${pos.symbol} position`}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[#162032] bg-[#06090f] px-2.5 py-1 font-sans text-[12px] text-[#e2e8f0] transition-colors duration-150 hover:border-[#38bdf8] hover:text-[#38bdf8]"
                        >
                          <SlidersHorizontal className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Manage</span>
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
