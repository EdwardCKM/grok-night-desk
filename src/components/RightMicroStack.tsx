import { useEffect, useRef, useState } from "react";
import { CoinBadge } from "@/components/CoinBadge";
import { NightTabs } from "@/components/NightTabs";
import type {
  FundingSample,
  NewsWireItem,
  PerpTicker,
  Wire5mItem,
} from "@/data/nightDeskData";
import { cn, fmtPct, fmtPrice } from "@/lib/utils";

interface RightMicroStackProps {
  selectedTicker: PerpTicker;
  fundingClock: string;
  fundingSeries: FundingSample[];
  headlines: NewsWireItem[];
  wire5m: Wire5mItem[];
  tickers: PerpTicker[];
  selectedSymbol: string;
  onSelectSymbol: (sym: string) => void;
}

type NewsChannelTab = "headlines" | "wire";

export function RightMicroStack({
  selectedTicker,
  fundingClock,
  fundingSeries,
  headlines,
  wire5m,
  tickers,
  selectedSymbol,
  onSelectSymbol,
}: RightMicroStackProps) {
  const [newsTab, setNewsTab] = useState<NewsChannelTab>("headlines");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const latestFunding = fundingSeries[fundingSeries.length - 1] ?? {
    time: "00:09",
    rate: selectedTicker.fundingRate,
    baseline: 0,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(200, Math.floor(rect.width));
      const height = 74;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx || fundingSeries.length < 2) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const pad = 6;
      const plotW = width - pad * 2;
      const plotH = height - pad * 2;
      const rates = fundingSeries.map((f) => f.rate);
      const minR = Math.min(0, ...rates) - 0.001;
      const maxR = Math.max(0.004, ...rates) + 0.001;
      const span = Math.max(0.002, maxR - minR);

      const toX = (i: number) =>
        pad + (i / Math.max(1, fundingSeries.length - 1)) * plotW;
      const toY = (v: number) => pad + (1 - (v - minR) / span) * plotH;

      // Dotted zero baseline
      const zeroY = toY(0);
      ctx.beginPath();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = "#243248";
      ctx.moveTo(pad, zeroY);
      ctx.lineTo(width - pad, zeroY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Gradient fill & emerald funding curve
      ctx.beginPath();
      fundingSeries.forEach((pt, idx) => {
        const x = toX(idx);
        const y = toY(pt.rate);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(toX(fundingSeries.length - 1), zeroY);
      ctx.lineTo(toX(0), zeroY);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, pad, 0, zeroY);
      grad.addColorStop(0, "rgba(16, 185, 129, 0.28)");
      grad.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      fundingSeries.forEach((pt, idx) => {
        const x = toX(idx);
        const y = toY(pt.rate);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 1.9;
      ctx.stroke();
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [fundingSeries]);

  const filteredNews =
    newsTab === "wire" ? headlines.filter((h) => h.channel === "wire") : headlines;

  return (
    <div className="flex flex-col gap-3 min-w-0">
      {/* Funding Card */}
      <section className="night-panel p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#f1f5f9]">Funding</h2>
          <span className="font-mono text-[12px] text-[#94a3b8] tabular-nums">
            Next {fundingClock}
          </span>
        </div>

        <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
          <span
            className={cn(
              "text-[18px] font-bold",
              latestFunding.rate >= 0 ? "text-[#10b981]" : "text-[#ef4444]"
            )}
          >
            {latestFunding.rate >= 0 ? "+" : ""}
            {latestFunding.rate.toFixed(4)}%
          </span>
          <span className="text-[12px] text-[#94a3b8]">
            mark {fmtPrice(selectedTicker.mark)}
          </span>
        </div>

        <div ref={wrapRef} className="mt-1 w-full">
          <canvas
            ref={canvasRef}
            aria-label="Funding rate mini sparkline"
            className="block w-full"
          />
        </div>
      </section>

      {/* Headlines Card */}
      <section className="night-panel flex flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-[#162032] px-3 pt-2">
          <h2 className="pb-1.5 text-[14px] font-semibold text-[#f1f5f9]">
            Headlines
          </h2>
          <NightTabs
            label="News channel tabs"
            value={newsTab}
            onChange={setNewsTab}
            className="border-b-0"
            options={[
              { id: "headlines", label: "Headlines" },
              { id: "wire", label: "Wire" },
            ]}
          />
        </div>

        <ul className="night-scroll max-h-[164px] divide-y divide-[#162032] overflow-y-auto px-3 py-1">
          {filteredNews.map((item) => (
            <li key={item.id} className="py-2">
              <div className="flex items-center justify-between gap-2 font-mono text-[12px] tabular-nums">
                <span className="text-[#94a3b8]">
                  {item.time} · {item.source}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectSymbol(item.symbol)}
                  className={cn(
                    "font-semibold transition-colors duration-150 hover:underline",
                    item.movePct >= 0 ? "text-[#10b981]" : "text-[#ef4444]"
                  )}
                >
                  {item.symbol} {fmtPct(item.movePct)}
                </button>
              </div>
              <p className="mt-0.5 text-[13px] leading-snug text-[#e2e8f0]">
                {item.title}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Wire 5m Card */}
      <section className="night-panel p-3">
        <div className="flex items-center justify-between gap-2 pb-1.5">
          <h2 className="text-[14px] font-semibold text-[#f1f5f9]">Wire 5m</h2>
          <span className="font-mono text-[12px] text-[#94a3b8]">5m · vol</span>
        </div>

        <div className="space-y-1">
          {wire5m.map((row) => {
            const coinMeta = tickers.find((t) => t.symbol === row.symbol);
            const active = row.symbol === selectedSymbol;
            return (
              <button
                key={row.symbol}
                type="button"
                onClick={() => onSelectSymbol(row.symbol)}
                className={cn(
                  "flex w-full items-center justify-between rounded px-2 py-1 text-left font-mono text-[13px] tabular-nums transition-colors duration-150 hover:bg-[#0f1624]",
                  active && "bg-[#0f1624] ring-1 ring-[#38bdf8]/45"
                )}
              >
                <span className="flex items-center gap-2">
                  {coinMeta && <CoinBadge glyph={coinMeta.glyph} color={coinMeta.color} size="sm" />}
                  <span className="font-semibold text-[#f1f5f9]">{row.symbol}</span>
                </span>
                <span className="text-[#cbd5e1]">{fmtPrice(row.price)}</span>
                <span className={row.move5m >= 0 ? "text-[#10b981]" : "text-[#ef4444]"}>
                  {fmtPct(row.move5m)}
                </span>
                <span className="text-[12px] text-[#94a3b8]">{row.volBoost}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
