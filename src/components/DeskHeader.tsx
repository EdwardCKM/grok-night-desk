import { Pause, Play, Radio, SlidersHorizontal, Zap } from "lucide-react";
import { CoinBadge } from "@/components/CoinBadge";
import type { PerpTicker } from "@/data/nightDeskData";
import { cn, fmtPct, fmtPrice, fmtUsd } from "@/lib/utils";

interface DeskHeaderProps {
  sessionClock: string;
  nightPnl: number;
  tradesCount: number;
  winRate: number;
  openCount: number;
  skippedCount: number;
  isRunning: boolean;
  onToggleRunning: () => void;
  speed: 1 | 2;
  onChangeSpeed: (next: 1 | 2) => void;
  autoTrade: boolean;
  onToggleAutoTrade: () => void;
  feedMode: "sim" | "connecting" | "ws";
  feedStatusText: string;
  onToggleLiveWs: () => void;
  onOpenSettings: () => void;
  tickers: PerpTicker[];
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
}

export function DeskHeader({
  sessionClock,
  nightPnl,
  tradesCount,
  winRate,
  openCount,
  skippedCount,
  isRunning,
  onToggleRunning,
  speed,
  onChangeSpeed,
  autoTrade,
  onToggleAutoTrade,
  feedMode,
  feedStatusText,
  onToggleLiveWs,
  onOpenSettings,
  tickers,
  selectedSymbol,
  onSelectSymbol,
}: DeskHeaderProps) {
  const pnlUp = nightPnl >= 0;

  return (
    <header className="sticky top-0 z-30 border-b border-[#162032] bg-[#040609]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2 sm:px-4">
        {/* Mini Glowing Dual-Eye Bot Avatar + Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#38bdf8]/45 bg-[#090d14] shadow-[0_0_16px_rgba(56,189,248,0.22)]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#07101e" stroke="#38bdf8" strokeWidth="1.2" />
              <rect x="7" y="9.5" width="3.5" height="5" rx="1.75" fill="#f1f5f9" />
              <rect x="13.5" y="9.5" width="3.5" height="5" rx="1.75" fill="#38bdf8" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <h1 className="text-[16px] font-bold tracking-tight text-[#f1f5f9]">
                Grok Bot Night Desk
              </h1>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[13px] tabular-nums">
              <span className="text-[#10b981]">{sessionClock}</span>
              <span className="text-[#94a3b8]">· fomo perps</span>
            </div>
          </div>
        </div>

        {/* Stacked Top Terminal KPIs */}
        <dl className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
          <div className="flex flex-col leading-tight">
            <dt className="font-mono text-[13px] text-[#94a3b8]">NIGHT PNL</dt>
            <dd
              className={cn(
                "font-mono text-[14px] font-bold tabular-nums",
                pnlUp ? "text-[#10b981]" : "text-[#ef4444]"
              )}
            >
              {fmtUsd(nightPnl, true)}
            </dd>
          </div>
          <div className="flex flex-col leading-tight">
            <dt className="font-mono text-[13px] text-[#94a3b8]">TRADES</dt>
            <dd className="font-mono text-[14px] font-bold text-[#f1f5f9] tabular-nums">
              {tradesCount}
            </dd>
          </div>
          <div className="flex flex-col leading-tight">
            <dt className="font-mono text-[13px] text-[#94a3b8]">WIN RATE</dt>
            <dd className="font-mono text-[14px] font-bold text-[#f1f5f9] tabular-nums">
              {winRate}%
            </dd>
          </div>
          <div className="flex flex-col leading-tight">
            <dt className="font-mono text-[13px] text-[#94a3b8]">OPEN</dt>
            <dd className="font-mono text-[14px] font-bold text-[#f1f5f9] tabular-nums">
              {openCount}
            </dd>
          </div>
          <div className="hidden sm:flex flex-col leading-tight">
            <dt className="font-mono text-[13px] text-[#94a3b8]">SKIPPED</dt>
            <dd className="font-mono text-[14px] font-bold text-[#94a3b8] tabular-nums">
              {skippedCount}
            </dd>
          </div>
        </dl>

        {/* Action & Stream Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleLiveWs}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 font-mono text-[13px] font-medium transition-colors duration-150",
              feedMode === "ws"
                ? "border-[#10b981]/50 bg-[#10b981]/15 text-[#34d399]"
                : "border-[#162032] bg-[#090d14] text-[#94a3b8] hover:border-[#38bdf8]/50 hover:text-[#f1f5f9]"
            )}
          >
            <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{feedStatusText}</span>
          </button>

          <button
            type="button"
            aria-pressed={autoTrade}
            onClick={onToggleAutoTrade}
            className={cn(
              "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1.5 font-mono text-[13px] font-medium transition-colors duration-150",
              autoTrade
                ? "border-[#38bdf8]/45 bg-[#38bdf8]/12 text-[#38bdf8]"
                : "border-[#162032] bg-[#090d14] text-[#94a3b8]"
            )}
          >
            <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Auto</span>
          </button>

          <button
            type="button"
            onClick={onToggleRunning}
            aria-label={isRunning ? "Pause live stream" : "Resume live stream"}
            className={cn(
              "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-1.5 text-[13px] font-medium transition-colors duration-150",
              isRunning
                ? "border-[#10b981]/40 bg-[#10b981]/10 text-[#34d399]"
                : "border-[#f59e0b]/40 bg-[#f59e0b]/10 text-[#fbbf24]"
            )}
          >
            {isRunning ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <div
            role="group"
            aria-label="Simulation speed"
            className="inline-flex rounded-md border border-[#162032] bg-[#090d14] p-0.5"
          >
            {([1, 2] as const).map((rate) => (
              <button
                key={rate}
                type="button"
                aria-pressed={speed === rate}
                onClick={() => onChangeSpeed(rate)}
                className={cn(
                  "rounded px-2 py-1 font-mono text-[13px] font-medium transition-colors duration-150",
                  speed === rate
                    ? "bg-[#162032] text-[#38bdf8]"
                    : "text-[#94a3b8] hover:text-[#f1f5f9]"
                )}
              >
                {rate}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#38bdf8]/40 bg-[#090d14] px-3 py-1.5 font-mono text-[13px] font-semibold text-[#f1f5f9] transition-colors duration-150 hover:border-[#38bdf8] hover:bg-[#0f1624]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
            <span>@lumbav</span>
          </button>
        </div>
      </div>

      {/* Slim Scrolling Perpetuals Marquee */}
      <div className="ticker-viewport overflow-hidden border-t border-[#162032] bg-[#06090f]">
        <div className="ticker-track">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1}
              className="flex items-center gap-5 px-3 py-1.5"
            >
              {tickers.map((coin) => {
                const up = coin.change24h >= 0;
                const active = coin.symbol === selectedSymbol;
                return (
                  <button
                    key={`${dup}-${coin.symbol}`}
                    type="button"
                    tabIndex={dup === 1 ? -1 : 0}
                    onClick={() => onSelectSymbol(coin.symbol)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded px-1.5 py-0.5 font-mono text-[13px] tabular-nums transition-colors duration-150 hover:bg-[#0f1624]",
                      active && "bg-[#0f1624] ring-1 ring-[#38bdf8]/45"
                    )}
                  >
                    <CoinBadge glyph={coin.glyph} color={coin.color} size="sm" />
                    <span className="font-semibold text-[#f1f5f9]">{coin.symbol}</span>
                    <span className="text-[#cbd5e1]">{fmtPrice(coin.mark)}</span>
                    <span className={up ? "text-[#10b981]" : "text-[#ef4444]"}>
                      {fmtPct(coin.change24h)}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
