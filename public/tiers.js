// Prices and range boundaries use integer cents. The upper bound is exclusive.
const tiers = ['B', 'A', 'S', 'SS', 'SSS']
const bodies = [0, 600_000, 1_200_000, 2_000_000, 4_000_000]
const lenses = [0, 200_000, 500_000, 1_000_000, 2_000_000]

export function tierRanges(camera) {
  const limits = camera ? bodies : lenses
  return tiers.map((tier, i) => ({tier, min:limits[i], max:limits[i+1] ?? null}))
}

export function priceTier({camera, price}) {
  if (!Number.isSafeInteger(price) || price <= 0) return null
  const limits = camera ? bodies : lenses
  return tiers[limits.findLastIndex(min => price >= min)]
}
