export type Dyadic = { num: bigint; exp: number }
export function dyadic(num: bigint, exp = 0): Dyadic {
  if (!Number.isSafeInteger(exp) || exp < 0)
    throw new Error('Invalid dyadic exponent')
  while (exp && num % 2n === 0n) {
    num /= 2n
    exp--
  }
  return { num, exp }
}
const shifted = (d: Dyadic, exp: number) => d.num << BigInt(exp - d.exp)
export function add(a: Dyadic, b: Dyadic) {
  const exp = Math.max(a.exp, b.exp)
  return dyadic(shifted(a, exp) + shifted(b, exp), exp)
}
export function compare(a: Dyadic, b: Dyadic) {
  const exp = Math.max(a.exp, b.exp)
  const delta = shifted(a, exp) - shifted(b, exp)
  return delta < 0n ? -1 : delta > 0n ? 1 : 0
}
// Signed right shift is floor division, including for negative numerators.
export function simplestBetween(
  left: Dyadic | null,
  right: Dyadic | null,
): Dyadic {
  if (left && right && compare(left, right) >= 0)
    throw new Error('Bounds must be strictly ordered')
  for (let exp = 0; ; exp++) {
    const low = left && shifted(left, exp) + 1n
    const high =
      right && -shifted({ num: -right.num, exp: right.exp }, exp) - 1n
    if (low !== null && high !== null && low > high) continue
    return dyadic(
      low !== null && low > 0n ? low : high !== null && high < 0n ? high : 0n,
      exp,
    )
  }
}
export function printDyadic(d: Dyadic) {
  return d.exp
    ? d.num.toString() + '/' + (1n << BigInt(d.exp)).toString()
    : d.num.toString()
}
export function signValue(signs: string) {
  let total = dyadic(0n),
    exp = 0
  for (const s of signs) {
    if (exp || s !== signs[0]) exp++
    total = add(total, dyadic(s === 'B' ? 1n : -1n, exp))
  }
  return total
}
