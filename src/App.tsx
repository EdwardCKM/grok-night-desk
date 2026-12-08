import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { BalanceCard } from "@/components/BalanceCard";
import { BotAgentsCard } from "@/components/BotAgentsCard";
import { BottomTelemetry } from "@/components/BottomTelemetry";
import { DeskHeader } from "@/components/DeskHeader";
import { HeatmapCard } from "@/components/HeatmapCard";
import { RightMicroStack } from "@/components/RightMicroStack";
import { ScannerAndPositions } from "@/components/ScannerAndPositions";
import { TradeDeskDialog } from "@/components/TradeDeskDialog";
import { INITIAL_HEADLINES, type PerpPosition } from "@/data/nightDeskData";
import { useNightDeskEngine } from "@/hooks/useNightDeskEngine";

gsap.registerPlugin(useGSAP);

const QUICK_PAIRS = ["XMR", "BTC", "ETH", "LTC", "HYPE", "SOL"];

export default function App() {
  const {
    isRunning,
    setIsRunning,
    speed,
    setSpeed,
    autoTrade,
    setAutoTrade,
    feedMode,
    feedStatusText,
    toggleLiveWs,
    selectedSymbol,
    setSelectedSymbol,
    watchlisted,
    toggleWatch,
    tickers,
    candlesBySymbol,
    liquidityBySymbol,
    positions,
    closedPositions,
    fills,
    orders,
    rules,
    toggleRule,
    activeAgent,
    botLog,
    sessionClock,
    fundingClock,
    equitySeries,
    realizedSeries,
    breadthSeries,
    fundingSeries,
    wire5m,
    metrics,
    openManualTrade,
    updateStopLoss,
    closePosition,
  } = useNightDeskEngine();

  const mainRef = useRef<HTMLElement | null>(null);
  const [dialogMode, setDialogMode] = useState<"position" | "trade" | "settings" | null>(
    null
  );
  const [managedPosId, setManagedPosId] = useState<string | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".desk-band", {
          opacity: 0,
          y: 10,
          duration: 0.34,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      });
    },
    { scope: mainRef }
  );

  const selectedTicker =
    tickers.find((t) => t.symbol === selectedSymbol) ?? tickers[0];
  const selectedCandles = candlesBySymbol[selectedTicker.symbol] ?? [];
  const selectedLiquidity = liquidityBySymbol[selectedTicker.symbol] ?? [];
  const activePositionForSymbol = positions.find(
    (p) => p.symbol === selectedTicker.symbol
  );
  const managedPosition: PerpPosition | null =
    positions.find((p) => p.id === managedPosId) ?? null;

  return (
    <div className="min-h-dvh bg-[#040609] text-[#f1f5f9]">
      <DeskHeader
        sessionClock={sessionClock}
        nightPnl={metrics.nightPnl}
        tradesCount={metrics.tradesCount}
        winRate={metrics.winRate}
        openCount={metrics.openCount}
        skippedCount={metrics.skipped}
        isRunning={isRunning}
        onToggleRunning={() => setIsRunning((prev) => !prev)}
        speed={speed}
        onChangeSpeed={setSpeed}
        autoTrade={autoTrade}
        onToggleAutoTrade={() => setAutoTrade((prev) => !prev)}
        feedMode={feedMode}
        feedStatusText={feedStatusText}
        onToggleLiveWs={toggleLiveWs}
        onOpenSettings={() => setDialogMode("settings")}
        tickers={tickers}
        selectedSymbol={selectedTicker.symbol}
        onSelectSymbol={setSelectedSymbol}
      />

      <main
        ref={mainRef}
        className="mx-auto max-w-[1680px] space-y-3 px-3 py-3 sm:px-4"
      >
        {/* Row 1: Agents Hub (5 cols) + Balance Equity Card (7 cols) */}
        <div className="desk-band grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="flex flex-col lg:col-span-5">
            <BotAgentsCard
              activeAgent={activeAgent}
              botLog={botLog}
              rules={rules}
              onToggleRule={toggleRule}
              totalVol={metrics.totalVol}
              winRate={metrics.winRate}
              realized={metrics.realized}
            />
          </div>
          <div className="flex flex-col lg:col-span-7">
            <BalanceCard
              startingBalance={metrics.startingBalance}
              equity={metrics.equity}
              unrealized={metrics.unrealized}
              totalVol={metrics.totalVol}
              tradesCount={metrics.tradesCount}
              winRate={metrics.winRate}
              openCount={metrics.openCount}
              series={equitySeries}
              positions={positions}
            />
          </div>
        </div>

        {/* Row 2: Luminous Order-Book Heatmap (8 cols) + Stacked Micro Cards (4 cols) */}
        <div className="desk-band grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <HeatmapCard
              ticker={selectedTicker}
              quickPairs={QUICK_PAIRS}
              onSelectSymbol={setSelectedSymbol}
              candles={selectedCandles}
              liquidity={selectedLiquidity}
              activePosition={activePositionForSymbol}
              onOpenTradeModal={() => setDialogMode("trade")}
            />
          </div>
          <div className="lg:col-span-4">
            <RightMicroStack
              selectedTicker={selectedTicker}
              fundingClock={fundingClock}
              fundingSeries={fundingSeries}
              headlines={INITIAL_HEADLINES}
              wire5m={wire5m}
              tickers={tickers}
              selectedSymbol={selectedTicker.symbol}
              onSelectSymbol={setSelectedSymbol}
            />
          </div>
        </div>

        {/* Row 3: Scanner + Positions */}
        <div className="desk-band">
          <ScannerAndPositions
            tickers={tickers}
            watchlisted={watchlisted}
            selectedSymbol={selectedTicker.symbol}
            onSelectSymbol={setSelectedSymbol}
            onToggleWatch={toggleWatch}
            positions={positions}
            closedPositions={closedPositions}
            onManagePosition={(pos) => {
              setManagedPosId(pos.id);
              setDialogMode("position");
            }}
          />
        </div>

        {/* Row 4: Executions + Realized PNL + Alt Breadth 5m */}
        <div className="desk-band">
          <BottomTelemetry
            fills={fills}
            orders={orders}
            skippedCount={metrics.skipped}
            tickers={tickers}
            realized={metrics.realized}
            unrealized={metrics.unrealized}
            realizedSeries={realizedSeries}
            breadthSeries={breadthSeries}
          />
        </div>
      </main>

      <TradeDeskDialog
        mode={dialogMode}
        position={managedPosition}
        selectedSymbol={selectedTicker.symbol}
        tickers={tickers}
        rules={rules}
        autoTrade={autoTrade}
        feedMode={feedMode}
        feedStatusText={feedStatusText}
        onClose={() => {
          setDialogMode(null);
          setManagedPosId(null);
        }}
        onToggleRule={toggleRule}
        onToggleAutoTrade={() => setAutoTrade((prev) => !prev)}
        onToggleLiveWs={toggleLiveWs}
        onUpdateStop={updateStopLoss}
        onClosePosition={closePosition}
        onOpenTrade={openManualTrade}
      />
    </div>
  );
}
