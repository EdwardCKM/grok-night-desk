import { useEffect, useRef, useState } from "react";
import { Radio, X, Zap } from "lucide-react";
import type { BotRule, PerpPosition, PerpTicker } from "@/data/nightDeskData";
import { cn, fmtPrice, fmtUsd } from "@/lib/utils";

interface TradeDeskDialogProps {
  mode: "position" | "trade" | "settings" | null;
  position: PerpPosition | null;
  selectedSymbol: string;
  tickers: PerpTicker[];
  rules: BotRule[];
  autoTrade: boolean;
  feedMode: "sim" | "connecting" | "ws";
  feedStatusText: string;
  onClose: () => void;
  onToggleRule: (ruleId: string) => void;
  onToggleAutoTrade: () => void;
  onToggleLiveWs: () => void;
  onUpdateStop: (posId: string, nextSl: number) => void;
  onClosePosition: (posId: string) => void;
  onOpenTrade: (params: {
    symbol: string;
    side: "LONG" | "SHORT";
    leverage: number;
    marginUsd: number;
  }) => void;
}

export function TradeDeskDialog({
  mode,
  position,
  selectedSymbol,
  tickers,
  rules,
  autoTrade,
  feedMode,
  feedStatusText,
  onClose,
  onToggleRule,
  onToggleAutoTrade,
  onToggleLiveWs,
  onUpdateStop,
  onClosePosition,
  onOpenTrade,
}: TradeDeskDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [draftSl, setDraftSl] = useState("");
  const [tradeSym, setTradeSym] = useState(selectedSymbol);
  const [tradeSide, setTradeSide] = useState<"LONG" | "SHORT">("LONG");
  const [tradeLev, setTradeLev] = useState<number>(10);
  const [tradeMargin, setTradeMargin] = useState<number>(50);

  useEffect(() => {
    if (position) setDraftSl(position.stopLoss.toFixed(2));
  }, [position]);

  useEffect(() => {
    setTradeSym(selectedSymbol);
  }, [selectedSymbol]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (mode !== null) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [mode]);

  // Safari fallback for declarative light-dismiss <dialog closedby="any">
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || "closedBy" in HTMLDialogElement.prototype) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dlg.close();
    };
    dlg.addEventListener("click", handleClick);
    return () => dlg.removeEventListener("click", handleClick);
  }, []);

  const tradeCoin = tickers.find((t) => t.symbol === tradeSym) ?? tickers[0];

  const posUpnl = position
    ? ((position.side === "LONG"
        ? position.mark - position.entry
        : position.entry - position.mark) /
        position.entry) *
      position.sizeUsd
    : 0;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="night-dialog-title"
      onClose={onClose}
      className="night-dialog"
    >
      <div className="flex items-center justify-between border-b border-[#162032] px-4 py-3">
        <h2 id="night-dialog-title" className="font-mono text-[15px] font-bold text-[#f1f5f9]">
          {mode === "position" && position
            ? `${position.pair} ${position.side} ${position.leverage}x`
            : mode === "trade"
              ? "Perp Order Ticket"
              : "@lumbav · Desk Settings"}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded p-1.5 text-[#94a3b8] transition-colors duration-150 hover:bg-[#0f1624] hover:text-[#f1f5f9]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {mode === "position" && position && (
        <div className="space-y-4 p-4 text-[13px]">
          <div className="grid grid-cols-2 gap-3 rounded-md border border-[#162032] bg-[#06090f] p-3 font-mono tabular-nums">
            <div>
              <div className="font-sans text-[12px] text-[#94a3b8]">Size / Entry</div>
              <div className="mt-0.5 text-[#f1f5f9]">
                {fmtUsd(position.sizeUsd)} @ {fmtPrice(position.entry)}
              </div>
            </div>
            <div>
              <div className="font-sans text-[12px] text-[#94a3b8]">Mark / uPNL</div>
              <div
                className={cn(
                  "mt-0.5 font-semibold",
                  posUpnl >= 0 ? "text-[#10b981]" : "text-[#ef4444]"
                )}
              >
                {fmtPrice(position.mark)} ({fmtUsd(posUpnl, true)})
              </div>
            </div>
          </div>

          <p className="leading-relaxed text-[#cbd5e1]">{position.thesis}</p>

          <div className="space-y-2 rounded-md border border-[#162032] bg-[#06090f] p-3">
            <label htmlFor="sl-input" className="block font-medium text-[#f1f5f9]">
              Hard Stop-Loss Price (USD)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="sl-input"
                type="number"
                step="0.01"
                value={draftSl}
                onChange={(e) => setDraftSl(e.target.value)}
                className="h-9 w-36 rounded border border-[#243248] bg-[#090d14] px-3 font-mono text-[13px] text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const val = Number.parseFloat(draftSl);
                  if (Number.isFinite(val) && val > 0) {
                    onUpdateStop(position.id, val);
                    onClose();
                  }
                }}
                className="h-9 rounded border border-[#38bdf8]/45 bg-[#38bdf8]/15 px-3 font-medium text-[#38bdf8] transition-colors duration-150 hover:bg-[#38bdf8]/25"
              >
                Update SL
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#162032] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded border border-[#162032] px-3 text-[#cbd5e1] transition-colors duration-150 hover:bg-[#0f1624]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClosePosition(position.id);
                onClose();
              }}
              className="h-9 rounded border border-[#ef4444]/60 bg-[#ef4444]/20 px-4 font-semibold text-[#fca5a5] transition-colors duration-150 hover:bg-[#ef4444]/30"
            >
              Market Close
            </button>
          </div>
        </div>
      )}

      {mode === "trade" && (
        <div className="space-y-4 p-4 text-[13px]">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="trade-pair" className="block text-[12px] text-[#94a3b8]">
                Pair
              </label>
              <select
                id="trade-pair"
                value={tradeSym}
                onChange={(e) => setTradeSym(e.target.value)}
                className="mt-1 h-9 w-full rounded border border-[#243248] bg-[#06090f] px-2 font-mono text-[13px] text-[#f1f5f9]"
              >
                {tickers
                  .filter((t) => !t.blockedReason)
                  .map((t) => (
                    <option key={t.symbol} value={t.symbol}>
                      {t.pair} ({fmtPrice(t.mark)})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <span className="block text-[12px] text-[#94a3b8]">Direction</span>
              <div className="mt-1 grid grid-cols-2 gap-1 rounded border border-[#162032] bg-[#06090f] p-0.5">
                {(["LONG", "SHORT"] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    aria-pressed={tradeSide === side}
                    onClick={() => setTradeSide(side)}
                    className={cn(
                      "h-8 rounded font-mono text-[12px] font-bold transition-colors duration-150",
                      tradeSide === side
                        ? side === "LONG"
                          ? "bg-[#10b981]/25 text-[#10b981]"
                          : "bg-[#ef4444]/25 text-[#ef4444]"
                        : "text-[#94a3b8]"
                    )}
                  >
                    {side}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-[12px] text-[#94a3b8]">Leverage</span>
              <div className="mt-1 grid grid-cols-4 gap-1">
                {[2, 5, 10, 20].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    aria-pressed={tradeLev === lv}
                    onClick={() => setTradeLev(lv)}
                    className={cn(
                      "h-8 rounded border font-mono text-[12px] font-semibold transition-colors duration-150",
                      tradeLev === lv
                        ? "border-[#38bdf8] bg-[#38bdf8]/15 text-[#38bdf8]"
                        : "border-[#162032] bg-[#06090f] text-[#94a3b8]"
                    )}
                  >
                    {lv}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="margin-input" className="block text-[12px] text-[#94a3b8]">
                Margin USD ($25–$200)
              </label>
              <input
                id="margin-input"
                type="number"
                min={25}
                max={200}
                step={5}
                value={tradeMargin}
                onChange={(e) => setTradeMargin(Number(e.target.value) || 50)}
                className="mt-1 h-8 w-full rounded border border-[#243248] bg-[#06090f] px-3 font-mono text-[13px] text-[#f1f5f9]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border border-[#162032] bg-[#06090f] px-3 py-2 font-mono text-[12px] tabular-nums">
            <span className="text-[#94a3b8]">Notional / SL (-30% margin)</span>
            <span className="text-[#f1f5f9]">
              {fmtUsd(tradeMargin * tradeLev)} · SL auto-attached @ {fmtPrice(tradeCoin.mark * (tradeSide === "LONG" ? 1 - 0.3 / tradeLev : 1 + 0.3 / tradeLev))}
            </span>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#162032] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded border border-[#162032] px-3 text-[#cbd5e1]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenTrade({
                  symbol: tradeSym,
                  side: tradeSide,
                  leverage: tradeLev,
                  marginUsd: Math.min(200, Math.max(10, tradeMargin)),
                });
                onClose();
              }}
              className={cn(
                "h-9 rounded px-4 font-mono font-bold transition-colors duration-150",
                tradeSide === "LONG"
                  ? "bg-[#10b981] text-[#040609] hover:bg-[#34d399]"
                  : "bg-[#ef4444] text-[#040609] hover:bg-[#f87171]"
              )}
            >
              Execute {tradeSide} {tradeSym}
            </button>
          </div>
        </div>
      )}

      {mode === "settings" && (
        <div className="space-y-3 p-4 text-[13px]">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={onToggleLiveWs}
              className={cn(
                "flex items-center justify-between rounded-md border px-3 py-2 font-mono text-[12px]",
                feedMode === "ws"
                  ? "border-[#10b981]/50 bg-[#10b981]/15 text-[#34d399]"
                  : "border-[#162032] bg-[#06090f] text-[#e2e8f0]"
              )}
            >
              <span className="flex items-center gap-2">
                <Radio className="h-4 w-4" aria-hidden="true" />
                <span>Market Feed</span>
              </span>
              <span>{feedStatusText}</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoTrade}
              className={cn(
                "flex items-center justify-between rounded-md border px-3 py-2 font-mono text-[12px]",
                autoTrade
                  ? "border-[#38bdf8]/50 bg-[#38bdf8]/15 text-[#38bdf8]"
                  : "border-[#162032] bg-[#06090f] text-[#94a3b8]"
              )}
            >
              <span className="flex items-center gap-2">
                <Zap className="h-4 w-4" aria-hidden="true" />
                <span>Grok Auto Cycle</span>
              </span>
              <span>{autoTrade ? "ON" : "OFF"}</span>
            </button>
          </div>

          <div className="space-y-2">
            {rules.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-md border border-[#162032] bg-[#06090f] px-3 py-2"
              >
                <div>
                  <div className="font-semibold text-[#f1f5f9]">{r.name}</div>
                  <div className="font-mono text-[12px] text-[#38bdf8]">{r.threshold}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={r.enabled}
                  onClick={() => onToggleRule(r.id)}
                  className={cn(
                    "rounded border px-2.5 py-1 font-mono text-[12px] font-semibold",
                    r.enabled
                      ? "border-[#10b981]/45 bg-[#10b981]/15 text-[#10b981]"
                      : "border-[#334155] text-[#94a3b8]"
                  )}
                >
                  {r.enabled ? "ON" : "OFF"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
