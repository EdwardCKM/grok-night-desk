import { cn } from "@/lib/utils";

interface CoinBadgeProps {
  glyph: string;
  color: string;
  size?: "sm" | "md";
  className?: string;
}

export function CoinBadge({ glyph, color, size = "sm", className }: CoinBadgeProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-mono font-bold text-[#040609]",
        size === "sm" ? "h-5 w-5 text-[10px]" : "h-6 w-6 text-[11px]",
        className
      )}
      style={{
        backgroundColor: color,
        boxShadow: `0 0 10px ${color}55`,
      }}
    >
      {glyph}
    </span>
  );
}
