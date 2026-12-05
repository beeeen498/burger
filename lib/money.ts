// ----- Money helpers -----

// -- Round to whole cents. Prices are decimals, and computers store those with tiny errors
//    (8.99 - 0.899 = 8.091000000000001), so every amount we show or save goes through this. --
export function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
