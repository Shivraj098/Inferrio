/** Formats a per-million-token price: at least two decimals, no trailing zeros beyond that (8 -> 8.00, 0.075 -> 0.075). */
export function formatPrice(n: number): string {
  let s = n.toFixed(4).replace(/0+$/, "");
  if (s.endsWith(".")) s += "00";
  else if (/\.\d$/.test(s)) s += "0";
  return s;
}
