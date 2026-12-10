// Parses a dollar string like "12.34" into integer cents, or null if it isn't a
// plain non-negative amount with at most two decimals. Converts from the string
// parts, not through a float, so large values stay exact or are rejected.
export function parseDollarsToCents(s: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(s.trim())
  if (!match) return null
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(cents) ? cents : null
}
