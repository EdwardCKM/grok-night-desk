import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { CoinBadge } from "@/components/CoinBadge";
import { NightTabs } from "@/components/NightTabs";
import {
  buildHoldersClusters,
  buildTradesTape,
  type Candle,
  type LiquidityLevel,
  type PerpPosition,
  type PerpTicker,
} from "@/data/nightDeskData";
import { cn, fmtPct, fmtPrice, fmtUsd } from "@/lib/utils";

interface HeatmapCardProps {
  ticker: PerpTicker;
  quickPairs: string[];
  onSelectSymbol: (sym: string) => void;
  candles: Candle[];
  liquidity: LiquidityLevel[];
  activePosition?: PerpPosition;
  onOpenTradeModal: () => void;
}

type HeatmapTab = "heatmap" | "trades" | "holders" | "info";

interface HoverCrosshair {
  idx: number;
  x: number;
  y: number;
  bar: Candle;
  band?: LiquidityLevel;
}

export function HeatmapCard({
  ticker,
  quickPairs,
  onSelectSymbol,
  candles,
  liquidity,
  activePosition,
  onOpenTradeModal,
}: HeatmapCardProps) {
  const [tab, setTab] = useState<HeatmapTab>("heatmap");
  const [hover, setHover] = useState<HoverCrosshair | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const tradesTape = useMemo(
    () => buildTradesTape(ticker.symbol, ticker.mark),
    [ticker.symbol, ticker.mark]
  );
  const holders = useMemo(() => buildHoldersClusters(), []);

  const bounds = useMemo(() => {
    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of candles) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    if (activePosition) {
      minP = Math.min(minP, activePosition.stopLoss, activePosition.entry);
      maxP = Math.max(maxP, activePosition.takeProfit, activePosition.entry);
    }
    const pad = Math.max(ticker.mark * 0.004, (maxP - minP) * 0.14);
    return { low: minP - pad, high: maxP + pad };
  }, [candles, activePosition, ticker.mark]);

  useEffect(() => {
    if (tab !== "heatmap") return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width));
      const height = 342;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx || candles.length === 0) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padL = 8;
      const padR = 76;
      const padT = 16;
      const padB = 24;
      const plotW = width - padL - padR;
      const plotH = height - padT - padB;
      const range = Math.max(0.00001, bounds.high - bounds.low);
      const toY = (p: number) => padT + (1 - (p - bounds.low) / range) * plotH;
      const clampY = (p: number) => Math.max(padT + 8, Math.min(padT + plotH - 8, toY(p)));
      const stepX = plotW / candles.length;
      const candleW = Math.max(3, Math.min(8.5, stepX * 0.64));

      // Layer 1: Luminous Order-Book Liquidity Heat Bands (signature blue/cyan bands)
      const bandH = Math.max(7, plotH / Math.max(1, liquidity.length));
      for (const band of liquidity) {
        const by = toY(band.price) - bandH / 2;
        if (by < padT - 4 || by > padTopPlus(padT, plotH)) continue;
        const grad = ctx.createLinearGradient(padL, 0, padL + plotW, 0);
        const alpha = 0.08 + band.intensity * 0.44;
        if (band.intensity > 0.72) {
          grad.addColorStop(0, `rgba(14, 165, 233, ${alpha * 0.3})`);
          grad.addColorStop(0.55, `rgba(56, 189, 248, ${alpha * 0.85})`);
          grad.addColorStop(0.88, `rgba(186, 230, 253, ${alpha * 0.95})`);
          grad.addColorStop(1, `rgba(56, 189, 248, ${alpha * 0.6})`);
        } else {
          grad.addColorStop(0, `rgba(30, 58, 138, ${alpha * 0.35})`);
          grad.addColorStop(0.5, `rgba(37, 99, 235, ${alpha * 0.65})`);
          grad.addColorStop(1, `rgba(56, 189, 248, ${alpha * 0.72})`);
        }
        ctx.fillStyle = grad;
        ctx.fillRect(padL, by, plotW, bandH * 0.92);
      }

      // Layer 2: Horizontal price grid + collision-safe right-axis ticks
      const occupiedYs = activePosition
        ? [
            clampY(activePosition.takeProfit),
            clampY(activePosition.stopLoss),
            clampY(activePosition.entry),
            clampY(ticker.mark),
          ]
        : [clampY(ticker.mark)];

      ctx.font = '11px "Fira Code", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let g = 0; g <= 4; g += 1) {
        const pv = bounds.low + (range * g) / 4;
        const gy = toY(pv);
        ctx.beginPath();
        ctx.setLineDash([2, 5]);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = 1;
        ctx.moveTo(padL, gy);
        ctx.lineTo(padL + plotW, gy);
        ctx.stroke();
        ctx.setLineDash([]);
        if (!occupiedYs.some((oy) => Math.abs(oy - gy) < 16)) {
          ctx.fillStyle = "#94a3b8";
          ctx.fillText(fmtPrice(pv), padL + plotW + 6, gy);
        }
      }

      // Layer 3: Crisp OHLC Candlesticks
      candles.forEach((bar, idx) => {
        const cx = padL + (idx + 0.5) * stepX;
        const up = bar.close >= bar.open;
        const col = up ? "#10b981" : "#ef4444";

        ctx.beginPath();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.25;
        ctx.moveTo(cx, toY(bar.high));
        ctx.lineTo(cx, toY(bar.low));
        ctx.stroke();

        const yo = toY(bar.open);
        const yc = toY(bar.close);
        ctx.fillStyle = col;
        ctx.fillRect(cx - candleW / 2, Math.min(yo, yc), candleW, Math.max(2, Math.abs(yc - yo)));
      });

      // Layer 4: Entry, SL, TP, Mark Overlay Lines & Callouts
      const drawOverlayLine = (price: number, label: string, color: string) => {
        const ly = clampY(price);
        ctx.beginPath();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.3;
        ctx.moveTo(padL, ly);
        ctx.lineTo(padL + plotW, ly);
        ctx.stroke();
        ctx.setLineDash([]);

        if (label) {
          ctx.fillStyle = "rgba(4, 6, 9, 0.88)";
          const wBox = label.length * 6.9 + 12;
          ctx.fillRect(padL + 6, ly - 17, wBox, 16);
          ctx.fillStyle = color;
          ctx.font = '600 11px "Fira Code", monospace';
          ctx.fillText(label, padL + 11, ly - 9);
        }

        ctx.fillStyle = color;
        ctx.fillRect(padL + plotW + 3, ly - 9, 71, 18);
        ctx.fillStyle = "#040609";
        ctx.font = '700 11px "Fira Code", monospace';
        ctx.fillText(fmtPrice(price), padL + plotW + 7, ly);
      };

      if (activePosition) {
        drawOverlayLine(
          activePosition.takeProfit,
          `TP +2.4R · ${fmtPrice(activePosition.takeProfit)}`,
          "#10b981"
        );
        drawOverlayLine(
          activePosition.stopLoss,
          `SL stop -30% margin ${fmtPrice(activePosition.stopLoss)}`,
          "#ef4444"
        );
        drawOverlayLine(
          activePosition.entry,
          `entry ${fmtPrice(activePosition.entry)}`,
          "#38bdf8"
        );

        const ei = Math.min(candles.length - 3, activePosition.entryCandleIdx);
        const ex = padL + (ei + 0.5) * stepX;
        const ey = clampY(activePosition.entry);
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#38bdf8";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#f1f5f9";
        ctx.stroke();
      } else {
        drawOverlayLine(ticker.mark, `MARK ${fmtPrice(ticker.mark)}`, "#38bdf8");
      }

      // Layer 5: Crosshair
      if (hover) {
        const hx = padL + (hover.idx + 0.5) * stepX;
        const hy = Math.max(padT, Math.min(padT + plotH, hover.y));
        ctx.beginPath();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "rgba(241, 245, 249, 0.35)";
        ctx.moveTo(hx, padT);
        ctx.lineTo(hx, padT + plotH);
        ctx.moveTo(padL, hy);
        ctx.lineTo(padL + plotW, hy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // X-axis times
      ctx.fillStyle = "#94a3b8";
      ctx.font = '11px "Fira Code", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      [0, 14, 28, 42, candles.length - 1].forEach((idx) => {
        if (candles[idx]) {
          ctx.fillText(candles[idx].time, padL + (idx + 0.5) * stepX, padT + plotH + 6);
        }
      });
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [tab, candles, liquidity, bounds, activePosition, ticker.mark, hover]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || candles.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const padL = 8;
    const padR = 76;
    const plotW = rect.width - padL - padR;
    if (x < padL || x > padL + plotW) {
      setHover(null);
      return;
    }
    const idx = Math.max(
      0,
      Math.min(candles.length - 1, Math.floor(((x - padL) / plotW) * candles.length))
    );
    const bar = candles[idx];
    const plotH = rect.height - 40;
    const ratioY = Math.max(0, Math.min(1, 1 - (y - 16) / Math.max(1, plotH)));
    const hoveredP = bounds.low + ratioY * (bounds.high - bounds.low);
    const nearestBand = liquidity.reduce<LiquidityLevel | undefined>((best, cur) => {
      if (!best) return cur;
      return Math.abs(cur.price - hoveredP) < Math.abs(best.price - hoveredP)
        ? cur
        : best;
    }, undefined);
    setHover({ idx, x, y, bar, band: nearestBand });
  };

  const posUpnl = activePosition
    ? ((activePosition.side === "LONG"
        ? activePosition.mark - activePosition.entry
        : activePosition.entry - activePosition.mark) /
        activePosition.entry) *
      activePosition.sizeUsd
    : 0;

  return (
    <section className="night-panel flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#162032] px-3 pt-2">
        <div className="flex flex-wrap items-center gap-2 pb-1.5">
          <h2 className="text-[14px] font-semibold text-[#f1f5f9]">Heatmap</h2>
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Switch perpetual pair">
            {quickPairs.map((sym) => {
              const active = sym === ticker.symbol;
              return (
                <button
                  key={sym}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectSymbol(sym)}
                  className={cn(
                    "rounded px-2 py-0.5 font-mono text-[12px] font-semibold transition-colors duration-150",
                    active
                      ? "bg-[#38bdf8]/20 text-[#38bdf8] ring-1 ring-[#38bdf8]/45"
                      : "bg-[#06090f] text-[#94a3b8] hover:text-[#f1f5f9]"
                  )}
                >
                  {sym}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTradeModal}
            className="mb-1 inline-flex items-center gap-1 whitespace-nowrap rounded border border-[#38bdf8]/45 bg-[#38bdf8]/12 px-2 py-0.5 font-mono text-[12px] font-semibold text-[#38bdf8] transition-colors duration-150 hover:bg-[#38bdf8]/25"
          >
            <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Trade</span>
          </button>

          <NightTabs
            label="Heatmap panel tabs"
            value={tab}
            onChange={setTab}
            className="border-b-0"
            options={[
              { id: "heatmap", label: "Heatmap" },
              { id: "trades", label: "Trades" },
              { id: "holders", label: "Holders" },
              { id: "info", label: "Info" },
            ]}
          />
        </div>
      </div>

      {/* Sub-header Asset & Active Position Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#162032] bg-[#06090f] px-3 py-2 font-mono text-[13px] tabular-nums">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div className="flex items-center gap-2">
            <CoinBadge glyph={ticker.glyph} color={ticker.color} size="md" />
            <span className="text-[15px] font-bold text-[#f1f5f9]">{ticker.pair}</span>
          </div>
          <span className="text-[16px] font-bold text-[#f1f5f9]">
            {fmtPrice(ticker.mark)}
          </span>
          <span className={ticker.change24h >= 0 ? "text-[#10b981]" : "text-[#ef4444]"}>
            {fmtPct(ticker.change24h)}
          </span>
          <span className="text-[#94a3b8]">
            funding{" "}
            <span className={ticker.fundingRate >= 0 ? "text-[#10b981]" : "text-[#ef4444]"}>
              {ticker.fundingRate >= 0 ? "+" : ""}
              {ticker.fundingRate.toFixed(4)}%
            </span>
          </span>
        </div>

        {activePosition && (
          <div className="flex items-center gap-2 text-right">
            <span
              className={cn(
                "font-semibold",
                activePosition.side === "LONG" ? "text-[#10b981]" : "text-[#ef4444]"
              )}
            >
              {activePosition.side === "LONG" ? "Long" : "Short"} {activePosition.leverage}x ·{" "}
              {fmtUsd(activePosition.sizeUsd)}
            </span>
            <span className={posUpnl >= 0 ? "text-[#10b981]" : "text-[#ef4444]"}>
              {fmtUsd(posUpnl, true)}
            </span>
          </div>
        )}
      </div>

      {tab === "heatmap" && (
        <div role="tabpanel" className="relative p-2">
          <div ref={wrapRef} className="relative w-full min-h-[342px]">
            <canvas
              ref={canvasRef}
              onPointerMove={handlePointerMove}
              onPointerLeave={() => setHover(null)}
              aria-label={`${ticker.pair} luminous order-book liquidity heatmap and candlestick chart`}
              className="block w-full cursor-crosshair touch-none"
            />
            {hover && (
              <div className="pointer-events-none absolute top-2 left-3 rounded border border-[#243248] bg-[#040609]/95 px-2.5 py-1.5 font-mono text-[12px] text-[#f1f5f9] tabular-nums">
                <div>
                  {hover.bar.time} · O {fmtPrice(hover.bar.open)} H {fmtPrice(hover.bar.high)} L{" "}
                  {fmtPrice(hover.bar.low)} C {fmtPrice(hover.bar.close)}
                </div>
                {hover.band && (
                  <div className="text-[#38bdf8]">
                    book liquidity @ {fmtPrice(hover.band.price)}: ${hover.band.usdK}k resting{" "}
                    {hover.band.side}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "trades" && (
        <div role="tabpanel" className="table-scroll-region max-h-[358px] p-2">
          <table className="w-full border-collapse text-left font-mono text-[13px] tabular-nums">
            <thead className="sticky top-0 bg-[#0f1624] text-[#94a3b8]">
              <tr>
                <th className="px-3 py-2 font-medium">Time</th>
                <th className="px-3 py-2 font-medium">Side</th>
                <th className="px-3 py-2 text-right font-medium">Price</th>
                <th className="px-3 py-2 text-right font-medium">Size USD</th>
                <th className="px-3 py-2 text-right font-medium">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162032]">
              {tradesTape.map((row) => (
                <tr key={row.id} className="hover:bg-[#0f1624]">
                  <td className="px-3 py-2 text-[#94a3b8]">{row.time}</td>
                  <td
                    className={cn(
                      "px-3 py-2 font-semibold",
                      row.side === "BUY" ? "text-[#10b981]" : "text-[#ef4444]"
                    )}
                  >
                    {row.side}
                  </td>
                  <td className="px-3 py-2 text-right text-[#f1f5f9]">
                    {fmtPrice(row.price)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#cbd5e1]">
                    {fmtUsd(row.sizeUsd)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#94a3b8]">{row.maker}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "holders" && (
        <div role="tabpanel" className="table-scroll-region max-h-[358px] p-2">
          <table className="w-full border-collapse text-left font-mono text-[13px] tabular-nums">
            <thead className="sticky top-0 bg-[#0f1624] text-[#94a3b8]">
              <tr>
                <th className="px-3 py-2 font-medium">Cohort</th>
                <th className="px-3 py-2 text-right font-medium">Accounts</th>
                <th className="px-3 py-2 text-right font-medium">OI Share</th>
                <th className="px-3 py-2 text-right font-medium">Bias</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162032]">
              {holders.map((h) => (
                <tr key={h.tier} className="hover:bg-[#0f1624]">
                  <td className="px-3 py-2 font-sans font-medium text-[#f1f5f9]">
                    {h.tier}
                  </td>
                  <td className="px-3 py-2 text-right text-[#cbd5e1]">{h.addressCount}</td>
                  <td className="px-3 py-2 text-right text-[#38bdf8]">
                    {h.oiSharePct.toFixed(1)}%
                  </td>
                  <td
                    className={cn(
                      "px-3 py-2 text-right font-semibold",
                      h.netBias === "LONG"
                        ? "text-[#10b981]"
                        : h.netBias === "SHORT"
                          ? "text-[#ef4444]"
                          : "text-[#94a3b8]"
                    )}
                  >
                    {h.netBias}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "info" && (
        <div role="tabpanel" className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3">
          {[
            { k: "Contract Pair", v: ticker.pair },
            { k: "24h Perp Vol", v: `$${ticker.vol24hM.toFixed(1)}M` },
            { k: "Open Interest", v: `$${ticker.openInterestM.toFixed(1)}M` },
            { k: "Funding (8h)", v: `${ticker.fundingRate.toFixed(4)}%` },
            { k: "Prev Mark", v: fmtPrice(ticker.prevMark) },
            { k: "Max Allowed Lev", v: "20x Isolated" },
          ].map((stat) => (
            <div
              key={stat.k}
              className="rounded-md border border-[#162032] bg-[#06090f] p-2.5"
            >
              <div className="text-[12px] text-[#94a3b8]">{stat.k}</div>
              <div className="mt-1 font-mono text-[14px] font-semibold text-[#f1f5f9] tabular-nums">
                {stat.v}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function padTopPlus(top: number, height: number): number {
  return top + height;
}
