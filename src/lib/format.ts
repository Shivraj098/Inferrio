/** USD for display: whole dollars from $100 up, cents below, so small amounts stay honest. */
export function formatUsd(n: number): string {
  const abs = Math.abs(n);
  const value = abs >= 100 ? Math.round(abs) : Math.round(abs * 100) / 100;
  const text = value.toLocaleString("en-US", {
    minimumFractionDigits: abs >= 100 ? 0 : 2,
    maximumFractionDigits: abs >= 100 ? 0 : 2,
  });
  return `${n < 0 ? "-" : ""}$${text}`;
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

/** Per-1M-token price: $8, $0.40, $0.075. */
export function formatRate(n: number): string {
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: n < 1 ? 2 : 0, maximumFractionDigits: 4 })}`;
}
