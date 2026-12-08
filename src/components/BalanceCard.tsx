import { useEffect, useRef, useState } from "react";
import { NightTabs } from "@/components/NightTabs";
import type { EquitySample, PerpPosition } from "@/data/nightDeskData";
import { cn, fmtUsd } from "@/lib/utils";

interface BalanceCardProps {
  startingBalance: number;
  equity: number;
  unrealized: number;
  totalVol: number;
  tradesCount: number;
  winRate: number;
  openCount: number;
  series: EquitySample[];
  positions: PerpPosition[];
}

type BalanceTab = "balance" | "equity" | "positions";

export function BalanceCard({
  startingBalance,
  equity,
  unrealized,
  totalVol,
  tradesCount,
  winRate,
  openCount,
  series,
  positions,
}: BalanceCardProps) {
  const [tab, setTab] = useState<BalanceTab>("balance");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (tab === "positions") return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(260, Math.floor(rect.width));
      const height = 192;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx || series.length < 2) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padL = 8;
      const padR = 66;
      const padT = 14;
      const padB = 22;
      const plotW = width - padL - padR;
      const plotH = height - padT - padB;

      const values = series.map((s) => (tab === "balance" ? s.equity : s.balance));
      const minV = Math.min(...values, startingBalance) - 18;
      const maxV = Math.max(...values) + 28;
      const range = Math.max(40, maxV - minV);

      const toX = (i: number) =>
        padL + (i / Math.max(1, series.length - 1)) * plotW;
      const toY = (v: number) => padT + (1 - (v - minV) / range) * plotH;

      const latestVal = values[values.length - 1];
      const lx = toX(values.length - 1);
      const ly = toY(latestVal);
      const tagY = Math.max(12, Math.min(height - 28, ly));

      // Horizontal dashed gridlines with label collision protection
      ctx.font = '11px "Fira Code", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let g = 0; g <= 3; g += 1) {
        const val = minV + (range * g) / 3;
        const y = toY(val);
        ctx.beginPath();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = "#162032";
        ctx.lineWidth = 1;
        ctx.moveTo(padL, y);
        ctx.lineTo(padLeftPlus(padL, plotW), y);
        ctx.stroke();
        ctx.setLineDash([]);
        if (Math.abs(y - tagY) > 16) {
          ctx.fillStyle = "#94a3b8";
          ctx.fillText(`$${Math.round(val)}`, padL + plotW + 8, y);
        }
      }

      // Luminous mountain area fill
      ctx.beginPath();
      values.forEach((v, idx) => {
        const x = toX(idx);
        const y = toY(v);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(toX(values.length - 1), padT + plotH);
      ctx.lineTo(toX(0), padT + plotH);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      grad.addColorStop(0, "rgba(56, 189, 248, 0.34)");
      grad.addColorStop(0.55, "rgba(37, 99, 235, 0.14)");
      grad.addColorStop(1, "rgba(4, 6, 9, 0.01)");
      ctx.fillStyle = grad;
      ctx.fill();

      // Glowing Cyan Stroke
      ctx.save();
      ctx.beginPath();
      values.forEach((v, idx) => {
        const x = toX(idx);
        const y = toY(v);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.shadowColor = "rgba(56, 189, 248, 0.7)";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();

      // Glowing tip dot + right-axis cyan pill
      ctx.beginPath();
      ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = "#f1f5f9";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#38bdf8";
      ctx.stroke();

      ctx.fillStyle = "#0ea5e9";
      ctx.fillRect(padL + plotW + 4, tagY - 9, 60, 18);
      ctx.fillStyle = "#040609";
      ctx.font = '700 11px "Fira Code", monospace';
      ctx.fillText(`$${latestVal.toFixed(0)}`, padL + plotW + 8, tagY);

      // X-axis session timestamps
      ctx.fillStyle = "#94a3b8";
      ctx.font = '11px "Fira Code", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      [0, Math.floor(series.length / 2), series.length - 1].forEach((ti) => {
        ctx.fillText(series[ti].time, toX(ti), padT + plotH + 7);
      });
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [tab, series, startingBalance]);

  return (
    <section className="night-panel flex flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#162032] px-3 pt-2">
        <div className="flex items-center gap-2 pb-1.5">
          <h2 className="text-[14px] font-semibold text-[#f1f5f9]">Balance</h2>
          <span className="whitespace-nowrap font-mono text-[12px] text-[#94a3b8] tabular-nums">
            from {fmtUsd(startingBalance)}
          </span>
        </div>

        <NightTabs
          label="Balance chart tabs"
          value={tab}
          onChange={setTab}
          className="border-b-0"
          options={[
            { id: "balance", label: "Balance" },
            { id: "equity", label: "Equity" },
            { id: "positions", label: "Positions" },
          ]}
        />
      </div>

      <div className="px-3 pt-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span className="font-mono text-[30px] font-bold tracking-tight text-[#f1f5f9] tabular-nums">
            {fmtUsd(equity)}
          </span>
          <p className="font-mono text-[13px] text-[#94a3b8] tabular-nums">
            vol ${totalVol >= 1000 ? `${(totalVol / 1000).toFixed(1)}k` : totalVol.toFixed(0)} · uPNL{" "}
            <span className={unrealized >= 0 ? "text-[#10b981]" : "text-[#ef4444]"}>
              {fmtUsd(unrealized, true)}
            </span>{" "}
            · {tradesCount} trades · {winRate}% WR · {openCount} open
          </p>
        </div>
      </div>

      {tab === "positions" ? (
        <div role="tabpanel" className="flex-1 space-y-2.5 p-3">
          {positions.length === 0 ? (
            <p className="py-8 text-center font-mono text-[13px] text-[#94a3b8]">
              No active open perp positions
            </p>
          ) : (
            positions.map((p) => {
              const pct =
                p.side === "LONG"
                  ? ((p.mark - p.entry) / p.entry) * p.leverage * 100
                  : ((p.entry - p.mark) / p.entry) * p.leverage * 100;
              const u =
                ((p.side === "LONG" ? p.mark - p.entry : p.entry - p.mark) /
                  p.entry) *
                p.sizeUsd;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-md border border-[#162032] bg-[#06090f] px-3 py-2 font-mono text-[13px] tabular-nums"
                >
                  <div>
                    <span className="font-semibold text-[#f1f5f9]">{p.pair}</span>{" "}
                    <span
                      className={cn(
                        "font-semibold",
                        p.side === "LONG" ? "text-[#10b981]" : "text-[#ef4444]"
                      )}
                    >
                      {p.side} {p.leverage}x
                    </span>
                    <div className="text-[12px] text-[#94a3b8]">
                      size {fmtUsd(p.sizeUsd)} · entry ${p.entry.toFixed(2)}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "text-right font-semibold",
                      u >= 0 ? "text-[#10b981]" : "text-[#ef4444]"
                    )}
                  >
                    <div>{fmtUsd(u, true)}</div>
                    <div className="text-[12px] font-normal">
                      ({pct >= 0 ? "+" : ""}
                      {pct.toFixed(2)}% ROE)
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div ref={wrapRef} role="tabpanel" className="flex-1 px-2 pt-1 pb-2 min-h-[196px]">
          <canvas
            ref={canvasRef}
            aria-label="Live glowing portfolio equity curve chart"
            className="block w-full"
          />
        </div>
      )}
    </section>
  );
}

function padLeftPlus(left: number, width: number): number {
  return left + width;
}
