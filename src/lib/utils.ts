import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmtUsd(value: number, showSign = false): string {
  const abs = Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value < 0) return `-$${abs}`;
  return showSign && value > 0 ? `+$${abs}` : `$${abs}`;
}

export function fmtPrice(value: number): string {
  if (value >= 1000) {
    return `$${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (value >= 10) return `$${value.toFixed(2)}`;
  if (value >= 0.1) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(5)}`;
}

export function fmtPct(value: number, showSign = true): string {
  const abs = Math.abs(value).toFixed(2);
  if (value < 0) return `-${abs}%`;
  return showSign && value > 0 ? `+${abs}%` : `${abs}%`;
}
