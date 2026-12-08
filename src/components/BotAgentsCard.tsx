import { useState } from "react";
import { NightTabs } from "@/components/NightTabs";
import { BOT_AGENTS, type BotAgent, type BotRule } from "@/data/nightDeskData";
import { cn, fmtUsd } from "@/lib/utils";

interface BotAgentsCardProps {
  activeAgent: BotAgent;
  botLog: string;
  rules: BotRule[];
  onToggleRule: (ruleId: string) => void;
  totalVol: number;
  winRate: number;
  realized: number;
}

type AgentsTab = "agents" | "rules" | "report";

const NODE_COORDS: Record<string, { y: number; path: string }> = {
  scanner: { y: 36, path: "M 148 36 C 204 36, 224 96, 250 116" },
  volume: { y: 98, path: "M 148 98 C 194 98, 214 114, 246 124" },
  news_gate: { y: 162, path: "M 148 162 C 194 162, 214 146, 246 136" },
  sizer: { y: 224, path: "M 148 224 C 204 224, 224 164, 250 144" },
  executor: { y: 36, path: "M 432 36 C 376 36, 356 96, 330 116" },
  stop_guard: { y: 98, path: "M 432 98 C 386 98, 366 114, 334 124" },
  take_profit: { y: 162, path: "M 432 162 C 386 162, 366 146, 334 136" },
  logger: { y: 224, path: "M 432 224 C 376 224, 356 164, 330 144" },
};

const ORBIT_COINS = [
  { label: "BTC", angle: 0, color: "#f59e0b" },
  { label: "ETH", angle: 45, color: "#6366f1" },
  { label: "XMR", angle: 90, color: "#f97316" },
  { label: "LTC", angle: 135, color: "#60a5fa" },
  { label: "HYPE", angle: 180, color: "#10b981" },
  { label: "SOL", angle: 225, color: "#a855f7" },
  { label: "HBAR", angle: 270, color: "#38bdf8" },
  { label: "ALGO", angle: 315, color: "#14b8a6" },
];

export function BotAgentsCard({
  activeAgent,
  botLog,
  rules,
  onToggleRule,
  totalVol,
  winRate,
  realized,
}: BotAgentsCardProps) {
  const [tab, setTab] = useState<AgentsTab>("agents");
  const activeCount = rules.filter((r) => r.enabled).length;

  return (
    <section className="night-panel flex flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#162032] px-3 pt-2">
        <div className="flex items-center gap-2 pb-1.5">
          <h2 className="text-[14px] font-semibold text-[#f1f5f9]">Agents</h2>
          <span className="whitespace-nowrap font-mono text-[12px] text-[#94a3b8] tabular-nums">
            8 agents · {activeCount}/5 rules · 7 checks
          </span>
        </div>

        <NightTabs
          label="Bot pipeline views"
          value={tab}
          onChange={setTab}
          className="border-b-0"
          options={[
            { id: "agents", label: "Agents" },
            { id: "rules", label: "Rules" },
            { id: "report", label: "Night report" },
          ]}
        />
      </div>

      {tab === "agents" && (
        <div role="tabpanel" className="flex flex-1 flex-col justify-between p-3">
          <div className="w-full">
            <svg
              viewBox="0 0 580 262"
              className="h-auto w-full max-h-[252px] select-none"
              role="img"
              aria-label="8-node autonomous crypto trading bot hub diagram"
            >
              <defs>
                <radialGradient id="grok-orb-aura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
                  <stop offset="65%" stopColor="#2563eb" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#040609" stopOpacity="0" />
                </radialGradient>
              </defs>

              <circle cx="290" cy="130" r="92" fill="url(#grok-orb-aura)" />

              {/* Connection Traces */}
              {BOT_AGENTS.map((node) => {
                const coords = NODE_COORDS[node.id];
                const isAct = node.id === activeAgent.id;
                return (
                  <path
                    key={`trace-${node.id}`}
                    d={coords.path}
                    fill="none"
                    stroke={isAct ? node.color : "#1e293b"}
                    strokeWidth={isAct ? 2.2 : 1.15}
                    strokeDasharray={isAct ? undefined : "4 4"}
                  />
                );
              })}

              {/* Concentric Orbit Rings */}
              <circle
                cx="290"
                cy="130"
                r="70"
                fill="none"
                stroke="#223047"
                strokeWidth="1"
                strokeDasharray="3 5"
                className="orb-ccw"
              />
              <circle
                cx="290"
                cy="130"
                r="46"
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.55"
                strokeWidth="2.2"
                strokeDasharray="24 12 8 12"
                className="orb-cw"
              />

              {/* 8 Orbiting Coin Chips */}
              {ORBIT_COINS.map((coin) => {
                const rad = (coin.angle * Math.PI) / 180;
                const cx = 290 + Math.cos(rad) * 70;
                const cy = 130 + Math.sin(rad) * 70;
                return (
                  <g key={coin.label}>
                    <rect
                      x={cx - 18}
                      y={cy - 9}
                      width="36"
                      height="18"
                      rx="9"
                      fill="#090d14"
                      stroke={coin.color}
                      strokeOpacity="0.75"
                      strokeWidth="1"
                    />
                    <text
                      x={cx}
                      y={cy + 3.5}
                      textAnchor="middle"
                      fill="#f1f5f9"
                      fontSize="9.5"
                      fontFamily="Fira Code, monospace"
                      fontWeight="700"
                    >
                      {coin.label}
                    </text>
                  </g>
                );
              })}

              {/* Central Glowing Dual-Eye Bot Sphere */}
              <circle
                cx="290"
                cy="130"
                r="31"
                fill="#07101f"
                stroke="#38bdf8"
                strokeWidth="2"
              />
              <rect x="275" y="120" width="11" height="17" rx="5.5" fill="#f1f5f9" />
              <rect x="294" y="120" width="11" height="17" rx="5.5" fill="#38bdf8" />

              {/* 8 Peripheral Colored Agent Nodes */}
              {BOT_AGENTS.map((node) => {
                const coords = NODE_COORDS[node.id];
                const isAct = node.id === activeAgent.id;
                const cardX = node.side === "left" ? 12 : 422;
                return (
                  <g key={node.id}>
                    <rect
                      x={cardX}
                      y={coords.y - 21}
                      width="146"
                      height="42"
                      rx="6"
                      fill={isAct ? "#0f192d" : "#0b1019"}
                      stroke={isAct ? node.color : "#1e293b"}
                      strokeWidth={isAct ? 1.8 : 1}
                    />
                    <circle
                      cx={cardX + 13}
                      cy={coords.y - 6}
                      r="5"
                      fill={node.color}
                    />
                    <text
                      x={cardX + 24}
                      y={coords.y - 2}
                      fill="#f1f5f9"
                      fontSize="11"
                      fontFamily="Fira Code, monospace"
                      fontWeight="700"
                    >
                      {node.code}
                    </text>
                    <text
                      x={cardX + 13}
                      y={coords.y + 13}
                      fill="#94a3b8"
                      fontSize="11"
                      fontFamily="Fira Sans, sans-serif"
                    >
                      {node.subtitle} · {node.metric}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-[#162032] bg-[#06090f] px-3 py-1.5 text-[13px]">
            <div className="flex min-w-0 items-center gap-2 font-mono">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: activeAgent.color }}
                aria-hidden="true"
              />
              <span className="shrink-0 font-semibold text-[#38bdf8]">
                grok ·
              </span>
              <span className="truncate text-[#e2e8f0]">{botLog}</span>
            </div>
            <span className="hidden sm:inline shrink-0 font-mono text-[12px] text-[#94a3b8]">
              {activeAgent.code}
            </span>
          </div>
        </div>
      )}

      {tab === "rules" && (
        <div role="tabpanel" className="flex-1 space-y-2 p-3">
          {rules.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-md border border-[#162032] bg-[#06090f] px-3 py-2"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-semibold text-[#f1f5f9]">
                    {r.name}
                  </span>
                  <span className="font-mono text-[12px] text-[#38bdf8]">
                    {r.threshold}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-[#94a3b8]">
                  {r.description}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={r.enabled}
                aria-label={`Toggle ${r.name}`}
                onClick={() => onToggleRule(r.id)}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150",
                  r.enabled
                    ? "border-[#10b981] bg-[#10b981]/25"
                    : "border-[#334155] bg-[#111827]"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 rounded-full transition-transform duration-150",
                    r.enabled
                      ? "translate-x-5.5 bg-[#10b981]"
                      : "translate-x-1 bg-[#94a3b8]"
                  )}
                />
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "report" && (
        <div role="tabpanel" className="grid flex-1 grid-cols-2 gap-2.5 p-3 sm:grid-cols-3">
          {[
            { k: "Realized Profit", v: fmtUsd(realized, true), c: "text-[#10b981]" },
            { k: "Win Rate", v: `${winRate}%`, c: "text-[#38bdf8]" },
            { k: "Avg Slippage", v: "0.42 bps", c: "text-[#f1f5f9]" },
            { k: "Perp Volume", v: fmtUsd(totalVol), c: "text-[#f1f5f9]" },
            { k: "Max Drawdown", v: "-$12.40", c: "text-[#10b981]" },
            { k: "Rule Veto Saves", v: "1 skipped", c: "text-[#f59e0b]" },
          ].map((stat) => (
            <div
              key={stat.k}
              className="flex flex-col justify-between rounded-md border border-[#162032] bg-[#06090f] p-2.5"
            >
              <span className="text-[12px] text-[#94a3b8]">{stat.k}</span>
              <span className={cn("mt-1 font-mono text-[16px] font-bold tabular-nums", stat.c)}>
                {stat.v}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
