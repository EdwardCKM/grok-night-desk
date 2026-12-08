import { useEffect, useRef, useState } from "react";
import { CoinBadge } from "@/components/CoinBadge";
import { NightTabs } from "@/components/NightTabs";
import type {
  AltBreadthPoint,
  FillRecord,
  OpenOrder,
  PerpTicker,
  RealizedStep,
} from "@/data/nightDeskData";
import { cn, fmtPrice, fmtUsd } from "@/lib/utils";

interface BottomTelemetryProps {
  fills: FillRecord[];
  orders: OpenOrder[];
  skippedCount: number;
  tickers: PerpTicker[];
  realized: number;
  unrealized: number;
  realizedSeries: RealizedStep[];
  breadthSeries: AltBreadthPoint[];
}

type ExecTab = "executions" | "orders";

export function BottomTelemetry({
  fills,
  orders,
  skippedCount,
  tickers,
  realized,
  unrealized,
  realizedSeries,
  breadthSeries,
}: BottomTelemetryProps) {
  const [execTab, setExecTab] = useState<ExecTab>("executions");
  const realCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const realWrapRef = useRef<HTMLDivElement | null>(null);
  const brCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const brWrapRef = useRef<HTMLDivElement | null>(null);

  // Glowing stepped Realized PNL area chart
  useEffect(() => {
    const canvas = realCanvasRef.current;
    const wrap = realWrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(220, Math.floor(rect.width));
      const height = 148;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx || realizedSeries.length < 2) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padL = 8;
      const padR = 52;
      const padT = 12;
      const padB = 22;
      const plotW = width - padL - padR;
      const plotH = height - padT - padB;

      const vals = realizedSeries.map((r) => r.total);
      const minV = Math.min(0, ...vals);
      const maxV = Math.max(100, ...vals) * 1.15;
      const range = Math.max(20, maxV - minV);

      const toX = (i: number) =>
        padL + (i / Math.max(1, realizedSeries.length - 1)) * plotW;
      const toY = (v: number) => padT + (1 - (v - minV) / range) * plotH;

      // Subtle vertical gridlines matching screenshot
      for (let g = 0; g <= 3; g += 1) {
        const vx = padL + (plotW * g) / 3;
        ctx.beginPath();
        ctx.strokeStyle = "#121b2b";
        ctx.lineWidth = 1;
        ctx.moveTo(vx, padT);
        ctx.lineTo(vx, padT + plotH);
        ctx.stroke();
      }

      // Axis ticks right
      ctx.font = '11px "Fira Code", monospace';
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      [minV, (minV + maxV) / 2, maxV].forEach((v) => {
        ctx.fillText(`$${Math.round(v)}`, padL + plotW + 6, toY(v));
      });

      // Stepped gradient area
      ctx.beginPath();
      realizedSeries.forEach((pt, idx) => {
        const x = toX(idx);
        const y = toY(pt.total);
        if (idx === 0) ctx.moveTo(x, y);
        else {
          ctx.lineTo(x, toY(realizedSeries[idx - 1].total));
          ctx.lineTo(x, y);
        }
      });
      ctx.lineTo(toX(realizedSeries.length - 1), padT + plotH);
      ctx.lineTo(toX(0), padT + plotH);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      grad.addColorStop(0, "rgba(16, 185, 129, 0.34)");
      grad.addColorStop(1, "rgba(16, 185, 129, 0.02)");
      ctx.fillStyle = grad;
      ctx.fill();

      // Glowing stepped emerald stroke
      ctx.save();
      ctx.beginPath();
      realizedSeries.forEach((pt, idx) => {
        const x = toX(idx);
        const y = toY(pt.total);
        if (idx === 0) ctx.moveTo(x, y);
        else {
          ctx.lineTo(x, toY(realizedSeries[idx - 1].total));
          ctx.lineTo(x, y);
        }
      });
      ctx.shadowColor = "rgba(16, 185, 129, 0.65)";
      ctx.shadowBlur = 8;
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(realizedSeries[0].time, toX(0) + 12, padT + plotH + 6);
      ctx.fillText(
        realizedSeries[realizedSeries.length - 1].time,
        toX(realizedSeries.length - 1) - 10,
        padT + plotH + 6
      );
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [realizedSeries]);

  // Bold Diverging Alt Breadth 5m Bar Histogram
  useEffect(() => {
    const canvas = brCanvasRef.current;
    const wrap = brWrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(220, Math.floor(rect.width));
      const height = 148;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx || breadthSeries.length === 0) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padL = 8;
      const padR = 12;
      const padT = 10;
      const padB = 22;
      const plotW = width - padL - padR;
      const plotH = height - padT - padB;
      const midY = padT + plotH * 0.52;

      ctx.beginPath();
      ctx.strokeStyle = "#223047";
      ctx.lineWidth = 1;
      ctx.moveTo(padL, midY);
      ctx.lineTo(padL + plotW, midY);
      ctx.stroke();

      const slotW = plotW / breadthSeries.length;
      const barW = Math.max(6, slotW * 0.68);

      breadthSeries.forEach((b, idx) => {
        const bx = padL + idx * slotW + (slotW - barW) / 2;
        const mag = Math.min(1, Math.abs(b.score));
        const bh = Math.max(5, mag * (plotH * 0.45));
        if (b.score >= 0) {
          ctx.fillStyle = "#10b981";
          ctx.fillRect(bx, midY - bh, barW, bh);
        } else {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(bx, midY, barW, bh);
        }
      });

      ctx.fillStyle = "#94a3b8";
      ctx.font = '11px "Fira Code", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(breadthSeries[0].time, padL, padT + plotH + 6);
      ctx.textAlign = "right";
      ctx.fillText(
        breadthSeries[breadthSeries.length - 1].time,
        padL + plotW,
        padT + plotH + 6
      );
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [breadthSeries]);

  const latestBreadth = breadthSeries[breadthSeries.length - 1] ?? {
    advancing: 300,
    total: 398,
    score: 0.76,
  };

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      {/* Bottom Left: Executions Log */}
      <section className="night-panel flex flex-col lg:col-span-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#162032] px-3 pt-2">
          <div className="flex items-center gap-2 pb-1.5">
            <h2 className="text-[14px] font-semibold text-[#f1f5f9]">
              Executions
            </h2>
            <span className="whitespace-nowrap font-mono text-[12px] text-[#94a3b8] tabular-nums">
              {fills.length} fills · {skippedCount} skipped
            </span>
          </div>

          <NightTabs
            label="Executions tabs"
            value={execTab}
            onChange={setExecTab}
            className="border-b-0"
            options={[
              { id: "executions", label: "Executions" },
              { id: "orders", label: "Orders" },
            ]}
          />
        </div>

        <div className="night-scroll max-h-[188px] overflow-y-auto px-3 py-1 font-mono text-[13px] tabular-nums">
          {execTab === "executions" ? (
            <ul className="divide-y divide-[#162032]">
              {fills.map((f) => {
                const coinMeta = tickers.find((t) => t.symbol === f.symbol);
                return (
                  <li
                    key={f.id}
                    className="flex items-center justify-between gap-2 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[12px] text-[#94a3b8]">{f.time}</span>
                      <span
                        className={cn(
                          "font-semibold",
                          f.side === "LONG" ? "text-[#10b981]" : "text-[#ef4444]"
                        )}
                      >
                        {f.side}
                      </span>
                      {coinMeta && (
                        <CoinBadge glyph={coinMeta.glyph} color={coinMeta.color} size="sm" />
                      )}
                      <span className="font-semibold text-[#f1f5f9]">{f.symbol}</span>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 font-semibold",
                        f.pnl === undefined
                          ? "text-[#94a3b8]"
                          : f.pnl >= 0
                            ? "text-[#10b981]"
                            : "text-[#ef4444]"
                      )}
                    >
                      {f.pnl === undefined ? fmtUsd(f.sizeUsd) : fmtUsd(f.pnl, true)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="divide-y divide-[#162032]">
              {orders.map((ord) => (
                <li
                  key={ord.id}
                  className="flex items-center justify-between gap-2 py-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#f1f5f9]">{ord.symbol}</span>
                    <span
                      className={
                        ord.type === "STOP LOSS" ? "text-[#ef4444]" : "text-[#10b981]"
                      }
                    >
                      {ord.type}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#f1f5f9]">{fmtPrice(ord.price)}</span>
                    <span className="ml-2 text-[12px] text-[#94a3b8]">
                      {fmtUsd(ord.sizeUsd)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Bottom Center: Realized PNL */}
      <section className="night-panel flex flex-col justify-between p-3 lg:col-span-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#f1f5f9]">
            Realized PNL
          </h2>
          <span
            className={cn(
              "font-mono text-[16px] font-bold tabular-nums",
              realized >= 0 ? "text-[#10b981]" : "text-[#ef4444]"
            )}
          >
            {fmtUsd(realized, true)}
          </span>
        </div>

        <div className="mt-1 flex items-center gap-3 font-mono text-[12px] text-[#94a3b8] tabular-nums">
          <span>
            real{" "}
            <span className={realized >= 0 ? "text-[#10b981]" : "text-[#ef4444]"}>
              {fmtUsd(realized, true)}
            </span>
          </span>
          <span>·</span>
          <span>
            open{" "}
            <span className={unrealized >= 0 ? "text-[#10b981]" : "text-[#ef4444]"}>
              {fmtUsd(unrealized, true)}
            </span>
          </span>
        </div>

        <div ref={realWrapRef} className="mt-1 w-full">
          <canvas
            ref={realCanvasRef}
            aria-label="Glowing stepped cumulative realized PnL chart"
            className="block w-full"
          />
        </div>
      </section>

      {/* Bottom Right: Alt breadth 5m */}
      <section className="night-panel flex flex-col justify-between p-3 lg:col-span-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#f1f5f9]">
            Alt breadth 5m
          </h2>
          <span className="font-mono text-[15px] font-bold text-[#38bdf8] tabular-nums">
            {latestBreadth.advancing}/{latestBreadth.total}
          </span>
        </div>

        <div className="mt-1 flex items-center justify-between font-mono text-[12px] text-[#94a3b8] tabular-nums">
          <span>{latestBreadth.total - latestBreadth.advancing} declining</span>
          <span
            className={
              latestBreadth.score >= 0 ? "text-[#10b981]" : "text-[#ef4444]"
            }
          >
            breadth {latestBreadth.score >= 0 ? "+" : ""}
            {latestBreadth.score.toFixed(2)}
          </span>
        </div>

        <div ref={brWrapRef} className="mt-1 w-full">
          <canvas
            ref={brCanvasRef}
            aria-label="Altcoin 5m diverging advancing and declining histogram"
            className="block w-full"
          />
        </div>
      </section>
    </div>
  );
}
