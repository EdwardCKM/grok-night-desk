import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

export interface NightTabItem<T extends string> {
  id: T;
  label: string;
}

interface NightTabsProps<T extends string> {
  label: string;
  options: NightTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}

export function NightTabs<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: NightTabsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (index + 1) % options.length;
    else if (e.key === "ArrowLeft") nextIdx = (index - 1 + options.length) % options.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = options.length - 1;

    if (nextIdx >= 0) {
      e.preventDefault();
      onChange(options[nextIdx].id);
      refs.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b border-[#162032] px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {options.map((opt, idx) => {
        const selected = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(node) => {
              refs.current[idx] = node;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(opt.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className="night-tab"
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
