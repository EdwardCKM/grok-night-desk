import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BOT_AGENTS,
  INITIAL_BOT_RULES,
  INITIAL_BREADTH_BARS,
  INITIAL_CANDLES,
  INITIAL_CLOSED_POSITIONS,
  INITIAL_EQUITY_CURVE,
  INITIAL_FILLS,
  INITIAL_FUNDING_SERIES,
  INITIAL_LIQUIDITY,
  INITIAL_OPEN_POSITIONS,
  INITIAL_ORDERS,
  INITIAL_REALIZED_STEPS,
  INITIAL_TICKERS,
  INITIAL_WIRE_5M,
  type AltBreadthPoint,
  type BotRule,
  type Candle,
  type EquitySample,
  type FillRecord,
  type FundingSample,
  type OpenOrder,
  type PerpPosition,
  type PerpTicker,
  type RealizedStep,
  type Wire5mItem,
} from "@/data/nightDeskData";

const BOT_LOGS: Record<string, string> = {
  scanner: "scanning 1,354 fomo perps pairs for bid wall compression",
  volume: "detected +3.4x spot CVD surge across HYPE and XMR books",
  news_gate: "evaluating post-quantum & ETF headlines before sizing",
  sizer: "capping single-trade risk at 2.5% equity across 5x–20x tiers",
  executor: "routing post-only / IOC clips at 0.4 bps average slippage",
  stop_guard: "verifying hard SL stop -30% margin triggers on open books",
  take_profit: "tracking overhead liquidity ask bands for +2.4R partial trim",
  logger: "writing signed fill & unrealized ROE snapshots to desk log",
};

function fmtClockHms(totalSeconds: number): string {
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function useNightDeskEngine() {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [isRunning, setIsRunning] = useState<boolean>(!prefersReducedMotion);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [autoTrade, setAutoTrade] = useState<boolean>(true);
  const [feedMode, setFeedMode] = useState<"sim" | "connecting" | "ws">("sim");
  const [feedStatusText, setFeedStatusText] = useState<string>("Sim Engine");

  const [selectedSymbol, setSelectedSymbol] = useState<string>("XMR");
  const [watchlisted, setWatchlisted] = useState<Set<string>>(
    () => new Set(["XMR", "BTC", "ETH", "LTC", "HYPE", "SOL"])
  );

  const [tickers, setTickers] = useState<PerpTicker[]>(INITIAL_TICKERS);
  const [candlesBySymbol, setCandlesBySymbol] =
    useState<Record<string, Candle[]>>(INITIAL_CANDLES);
  const [liquidityBySymbol] = useState(INITIAL_LIQUIDITY);
  const [positions, setPositions] = useState<PerpPosition[]>(INITIAL_OPEN_POSITIONS);
  const [closedPositions, setClosedPositions] = useState<PerpPosition[]>(
    INITIAL_CLOSED_POSITIONS
  );
  const [fills, setFills] = useState<FillRecord[]>(INITIAL_FILLS);
  const [orders, setOrders] = useState<OpenOrder[]>(INITIAL_ORDERS);
  const [rules, setRules] = useState<BotRule[]>(INITIAL_BOT_RULES);

  const [activeAgentIdx, setActiveAgentIdx] = useState<number>(2);
  const [botLog, setBotLog] = useState<string>(BOT_LOGS.news_gate);
  const [sessionSeconds, setSessionSeconds] = useState<number>(9 * 60 + 16);
  const [fundingCountdown, setFundingCountdown] = useState<number>(6 * 60 + 28);

  const [equitySeries, setEquitySeries] =
    useState<EquitySample[]>(INITIAL_EQUITY_CURVE);
  const [realizedSeries, setRealizedSeries] =
    useState<RealizedStep[]>(INITIAL_REALIZED_STEPS);
  const [breadthSeries, setBreadthSeries] =
    useState<AltBreadthPoint[]>(INITIAL_BREADTH_BARS);
  const [fundingSeries, setFundingSeries] =
    useState<FundingSample[]>(INITIAL_FUNDING_SERIES);
  const [wire5m, setWire5m] = useState<Wire5mItem[]>(INITIAL_WIRE_5M);

  const tickRef = useRef<number>(0);
  const wsRef = useRef<WebSocket | null>(null);
  const wsTimeoutRef = useRef<number | null>(null);
  const startingBalance = 150.0;

  const metrics = useMemo(() => {
    const unrealized = positions.reduce((acc, p) => {
      const pctMove =
        p.side === "LONG"
          ? (p.mark - p.entry) / p.entry
          : (p.entry - p.mark) / p.entry;
      return acc + pctMove * p.sizeUsd;
    }, 0);

    const realized = closedPositions.reduce(
      (acc, p) => acc + (p.realizedPnl ?? 0),
      0
    );

    const nightPnl = realized + unrealized;
    const equity = startingBalance + nightPnl;
    const balance = startingBalance + realized;
    const wins = closedPositions.filter((p) => (p.realizedPnl ?? 0) > 0).length;
    const winRate =
      closedPositions.length > 0
        ? Math.round((wins / closedPositions.length) * 100)
        : 100;
    const totalVol =
      positions.reduce((acc, p) => acc + p.sizeUsd, 0) +
      closedPositions.reduce((acc, p) => acc + p.sizeUsd, 0);
    const skipped = rules.reduce((acc, r) => acc + r.triggers, 0);

    return {
      startingBalance,
      balance,
      equity,
      realized,
      unrealized,
      nightPnl,
      winRate,
      tradesCount: closedPositions.length + positions.length,
      openCount: positions.length,
      closedCount: closedPositions.length,
      totalVol,
      skipped,
    };
  }, [positions, closedPositions, rules]);

  // Keep latest equity point reconciled to actual live equity
  useEffect(() => {
    setEquitySeries((prev) => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      const last = copy[copy.length - 1];
      const nextEq = Number(metrics.equity.toFixed(2));
      if (Math.abs(last.equity - nextEq) < 0.02) return prev;
      copy[copy.length - 1] = {
        ...last,
        balance: Number(metrics.balance.toFixed(2)),
        equity: nextEq,
      };
      return copy;
    });
  }, [metrics.equity, metrics.balance]);

  const activeAgent = BOT_AGENTS[activeAgentIdx] ?? BOT_AGENTS[0];

  const applyExternalMarkMap = useCallback((updates: Map<string, { mark: number; change24h: number }>) => {
    setTickers((prev) =>
      prev.map((t) => {
        const up = updates.get(t.symbol);
        if (!up) return t;
        return {
          ...t,
          mark: up.mark,
          change24h: up.change24h,
          sparkline: [...t.sparkline.slice(1), up.mark],
        };
      })
    );
    setCandlesBySymbol((prev) => {
      const next: Record<string, Candle[]> = {};
      for (const sym of Object.keys(prev)) {
        const list = prev[sym];
        const up = updates.get(sym);
        if (!list || list.length === 0 || !up) {
          next[sym] = list;
          continue;
        }
        const copy = [...list];
        const last = { ...copy[copy.length - 1] };
        last.close = up.mark;
        last.high = Math.max(last.high, up.mark);
        last.low = Math.min(last.low, up.mark);
        copy[copy.length - 1] = last;
        next[sym] = copy;
      }
      return next;
    });
    setPositions((prev) =>
      prev.map((p) => {
        const up = updates.get(p.symbol);
        return up ? { ...p, mark: up.mark } : p;
      })
    );
  }, []);

  // Optional Binance Public WebSocket live price bridge
  const disconnectWs = useCallback((notice?: string) => {
    if (wsTimeoutRef.current !== null) {
      window.clearTimeout(wsTimeoutRef.current);
      wsTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setFeedMode("sim");
    setFeedStatusText(notice ?? "Sim Engine");
  }, []);

  const toggleLiveWs = useCallback(() => {
    if (feedMode === "ws" || feedMode === "connecting") {
      disconnectWs("Sim Engine");
      return;
    }

    setFeedMode("connecting");
    setFeedStatusText("Connecting WS...");

    const streams = INITIAL_TICKERS.filter((t) => t.binanceStream)
      .map((t) => `${t.binanceStream}@miniTicker`)
      .join("/");
    const url = `wss://stream.binance.com:9443/stream?streams=${streams}`;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      wsTimeoutRef.current = window.setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          disconnectWs("WS unavailable · Sim");
        }
      }, 4000);

      ws.onopen = () => {
        if (wsTimeoutRef.current !== null) {
          window.clearTimeout(wsTimeoutRef.current);
          wsTimeoutRef.current = null;
        }
        setFeedMode("ws");
        setFeedStatusText("Binance Live WS");
        setBotLog("live stream connected to Binance miniTicker perps prices");
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data as string);
          const data = payload?.data;
          if (!data || !data.s || !data.c) return;
          const rawSym = String(data.s).toLowerCase();
          const matched = INITIAL_TICKERS.find((t) => t.binanceStream === rawSym);
          if (!matched) return;
          const mark = Number(data.c);
          const openPrice = Number(data.o) || mark;
          const change24h = Number((((mark - openPrice) / openPrice) * 100).toFixed(2));
          if (!Number.isFinite(mark)) return;
          const m = new Map<string, { mark: number; change24h: number }>();
          m.set(matched.symbol, { mark, change24h });
          applyExternalMarkMap(m);
        } catch {
          // ignore malformed ticker packet
        }
      };

      ws.onerror = () => {
        disconnectWs("WS unavailable · Sim");
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          wsRef.current = null;
          setFeedMode((cur) => {
            if (cur !== "sim") setFeedStatusText("Sim Engine");
            return "sim";
          });
        }
      };
    } catch {
      disconnectWs("WS unavailable · Sim");
    }
  }, [feedMode, disconnectWs, applyExternalMarkMap]);

  useEffect(() => {
    return () => {
      if (wsTimeoutRef.current !== null) window.clearTimeout(wsTimeoutRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  // Stopwatch + Funding countdown timer every 1s when running
  useEffect(() => {
    if (!isRunning) return;
    const tId = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
      setFundingCountdown((f) => (f <= 1 ? 8 * 60 : f - 1));
    }, 1000);
    return () => window.clearInterval(tId);
  }, [isRunning]);

  const closePosition = useCallback(
    (posId: string) => {
      setPositions((prevOpen) => {
        const target = prevOpen.find((p) => p.id === posId);
        if (!target) return prevOpen;

        const pctMove =
          target.side === "LONG"
            ? (target.mark - target.entry) / target.entry
            : (target.entry - target.mark) / target.entry;
        const realized = Number((pctMove * target.sizeUsd).toFixed(2));
        const timeNow = fmtClockHms(sessionSeconds);

        setClosedPositions((prevClosed) => [
          { ...target, realizedPnl: realized, closeTime: timeNow, status: "closed" },
          ...prevClosed,
        ]);

        setFills((prevFills) => [
          {
            id: `fill-${Date.now()}`,
            time: timeNow,
            side: target.side,
            symbol: target.symbol,
            sizeUsd: target.sizeUsd,
            price: target.mark,
            pnl: realized,
            tag: realized >= 0 ? "CLOSE" : "SL",
          },
          ...prevFills,
        ]);

        setRealizedSeries((prevSteps) => {
          const lastVal = prevSteps[prevSteps.length - 1]?.total ?? 0;
          return [
            ...prevSteps,
            {
              time: timeNow.slice(0, 5),
              total: Number((lastVal + realized).toFixed(2)),
            },
          ];
        });

        setOrders((prevOrd) => prevOrd.filter((o) => o.symbol !== target.symbol));
        setBotLog(
          `closed ${target.symbol} ${target.side} (${realized >= 0 ? "+" : ""}$${realized.toFixed(2)})`
        );
        setActiveAgentIdx(4);

        return prevOpen.filter((p) => p.id !== posId);
      });
    },
    [sessionSeconds]
  );

  const openManualTrade = useCallback(
    (params: { symbol: string; side: "LONG" | "SHORT"; leverage: number; marginUsd: number }) => {
      const ticker = tickers.find((t) => t.symbol === params.symbol);
      if (!ticker) return;

      const entry = ticker.mark;
      const notional = Number((params.marginUsd * params.leverage).toFixed(2));
      const slDist = 0.3 / params.leverage;
      const tpDist = slDist * 2.2;
      const stopLoss =
        params.side === "LONG" ? entry * (1 - slDist) : entry * (1 + slDist);
      const takeProfit =
        params.side === "LONG" ? entry * (1 + tpDist) : entry * (1 - tpDist);
      const liqDist = 0.9 / params.leverage;
      const liqPrice =
        params.side === "LONG" ? entry * (1 - liqDist) : entry * (1 + liqDist);
      const timeNow = fmtClockHms(sessionSeconds);

      const newPos: PerpPosition = {
        id: `pos-${params.symbol.toLowerCase()}-${Date.now()}`,
        symbol: params.symbol,
        pair: ticker.pair,
        side: params.side,
        leverage: params.leverage,
        entry,
        mark: entry,
        liqPrice,
        stopLoss,
        takeProfit,
        sizeUsd: notional,
        openTime: timeNow,
        entryCandleIdx: 44,
        thesis: `Manual ${params.side} entry routed with ${params.leverage}x isolated margin ($${params.marginUsd}).`,
        status: "open",
      };

      setPositions((prev) => [newPos, ...prev]);
      setFills((prev) => [
        {
          id: `fill-${Date.now()}`,
          time: timeNow,
          side: params.side,
          symbol: params.symbol,
          sizeUsd: notional,
          price: entry,
          tag: "OPEN",
        },
        ...prev,
      ]);
      setOrders((prev) => [
        {
          id: `ord-sl-${Date.now()}`,
          symbol: params.symbol,
          type: "STOP LOSS",
          price: stopLoss,
          sizeUsd: notional,
          reduceOnly: true,
        },
        ...prev,
      ]);
      setSelectedSymbol(params.symbol);
      setActiveAgentIdx(4);
      setBotLog(`executed ${params.side} ${params.symbol} ${params.leverage}x ($${notional})`);
    },
    [tickers, sessionSeconds]
  );

  const updateStopLoss = useCallback((posId: string, nextSl: number) => {
    setPositions((prev) =>
      prev.map((p) => (p.id === posId ? { ...p, stopLoss: nextSl } : p))
    );
    setActiveAgentIdx(5);
    setBotLog(`updated hard stop-loss guardrail to $${nextSl.toFixed(2)}`);
  }, []);

  const stepMarket = useCallback(() => {
    const t = tickRef.current + 1;
    tickRef.current = t;

    const agentIdx = t % BOT_AGENTS.length;
    setActiveAgentIdx(agentIdx);
    const agent = BOT_AGENTS[agentIdx];
    setBotLog(BOT_LOGS[agent.id] ?? BOT_LOGS.scanner);

    setTickers((prev) => {
      const map = new Map<string, number>();
      const next = prev.map((coin, idx) => {
        // When Binance WS is live, only simulate tickers without a Binance stream
        if (feedMode === "ws" && coin.binanceStream) {
          map.set(coin.symbol, coin.mark);
          return coin;
        }
        const wave =
          Math.sin(t * 0.72 + idx * 1.9) * 0.0014 +
          (idx % 3 === 0 ? 0.00025 : -0.00018);
        const nextMark = Math.max(0.0001, coin.mark * (1 + wave));
        const chg = Number(
          (((nextMark - coin.prevMark) / coin.prevMark) * 100).toFixed(2)
        );
        map.set(coin.symbol, nextMark);
        return {
          ...coin,
          mark: nextMark,
          change24h: chg,
          sparkline: [...coin.sparkline.slice(1), nextMark],
        };
      });

      setCandlesBySymbol((prevC) => {
        const out: Record<string, Candle[]> = {};
        for (const sym of Object.keys(prevC)) {
          const bars = prevC[sym];
          const mk = map.get(sym);
          if (!bars || bars.length === 0 || mk === undefined) {
            out[sym] = bars;
            continue;
          }
          const copy = [...bars];
          const last = { ...copy[copy.length - 1] };
          last.close = mk;
          last.high = Math.max(last.high, mk);
          last.low = Math.min(last.low, mk);
          last.volume += 1800 + ((t * 613) % 4200);
          copy[copy.length - 1] = last;
          out[sym] = copy;
        }
        return out;
      });

      setPositions((prevPos) =>
        prevPos.map((p) => {
          const mk = map.get(p.symbol);
          return mk !== undefined ? { ...p, mark: mk } : p;
        })
      );

      setWire5m((prevW) =>
        prevW.map((w, idx) => ({
          ...w,
          price: map.get(w.symbol) ?? w.price,
          move5m: Number((w.move5m + Math.sin(t * 0.5 + idx) * 0.08).toFixed(2)),
        }))
      );

      return next;
    });

    if (t % 2 === 0) {
      const mmss = fmtClockHms(sessionSeconds).slice(0, 5);
      setEquitySeries((prev) => {
        const last = prev[prev.length - 1];
        return [...prev.slice(-15), { ...last, time: mmss }];
      });
      setFundingSeries((prev) => {
        const last = prev[prev.length - 1];
        const nextR = Number((last.rate + Math.sin(t * 0.4) * 0.0004).toFixed(4));
        return [...prev.slice(-13), { time: mmss, rate: nextR, baseline: 0 }];
      });
      setBreadthSeries((prev) => {
        const last = prev[prev.length - 1];
        const adv = Math.min(370, Math.max(115, last.advancing + Math.round(Math.sin(t * 0.8) * 26)));
        return [
          ...prev.slice(-17),
          {
            time: mmss,
            advancing: adv,
            total: 398,
            score: Number(((adv - 199) / 145).toFixed(2)),
          },
        ];
      });
    }

    // Autonomous AI bot sweep event on autoTrade when tick hits milestone
    if (autoTrade && t % 20 === 0) {
      setBotLog("grok · verified stop-guard +0.2R trailing lock on open perp");
    }
  }, [feedMode, sessionSeconds, autoTrade]);

  useEffect(() => {
    if (!isRunning) return;
    const ms = speed === 2 ? 700 : 1400;
    const id = window.setInterval(stepMarket, ms);
    return () => window.clearInterval(id);
  }, [isRunning, speed, stepMarket]);

  const toggleWatch = useCallback((sym: string) => {
    setWatchlisted((prev) => {
      const next = new Set(prev);
      if (next.has(sym)) next.delete(sym);
      else next.add(sym);
      return next;
    });
  }, []);

  const toggleRule = useCallback((ruleId: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r))
    );
  }, []);

  return {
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
    sessionClock: fmtClockHms(sessionSeconds),
    fundingClock: `${Math.floor(fundingCountdown / 60)}m ${String(fundingCountdown % 60).padStart(2, "0")}s`,
    equitySeries,
    realizedSeries,
    breadthSeries,
    fundingSeries,
    wire5m,
    metrics,
    openManualTrade,
    updateStopLoss,
    closePosition,
  };
}
