import { xor, type Silver, type Move } from './model'
export function pairing(p: Silver) {
  const forcedPocket =
    p.rule === 'pocket' && p.dollar !== null && p.coins[0] === p.dollar
  if (forcedPocket)
    return { full: false, forcedPocket, gaps: [], heaps: [], value: null }
  const full =
    p.dollar !== null &&
    ((p.rule === 'standard' && p.coins[0] === p.dollar) ||
      (p.rule === 'pocket' && p.coins[1] === p.dollar))
  const coins = full ? [0, ...p.coins] : p.coins
  const gaps = coins.map((right, i) => ({
    right,
    left: coins[i - 1] ?? -1,
    size: right - (coins[i - 1] ?? -1) - 1,
    counted: (coins.length - i) % 2 === 1,
  }))
  const heaps = gaps.filter((g) => g.counted).map((g) => g.size)
  return { full, forcedPocket, gaps, heaps, value: xor(heaps) }
}
export function silverMoves(p: Silver): Move[] {
  const moves: Move[] = []
  p.coins.forEach((from, i) => {
    for (let to = (p.coins[i - 1] ?? -1) + 1; to < from; to++) {
      const bagged = p.rule !== 'pennies' && to === 0
      const isDollar = p.dollar === from
      const terminal =
        bagged && isDollar
          ? p.rule === 'standard'
            ? 'lose'
            : 'win'
          : undefined
      moves.push({
        id: 'c' + from + '-' + to,
        label:
          (isDollar ? 'Dollar' : 'Penny') +
          ' ' +
          from +
          ' → ' +
          (bagged ? 'bag' : to),
        next: {
          ...p,
          coins: bagged
            ? p.coins.filter((c) => c !== from)
            : p.coins.map((c) => (c === from ? to : c)),
          dollar: isDollar ? (bagged ? null : to) : p.dollar,
          bag: p.bag + (bagged ? 1 : 0),
        },
        terminal,
      })
    }
  })
  return moves
}
export function silverBrute(
  p: Silver,
  memo = new Map<string, boolean>(),
): boolean {
  const key = [p.rule, p.dollar, p.coins.join(',')].join('/')
  const known = memo.get(key)
  if (known !== undefined) return known
  const win = silverMoves(p).some((m) =>
    m.terminal ? m.terminal === 'win' : !silverBrute(m.next as Silver, memo),
  )
  memo.set(key, win)
  return win
}
