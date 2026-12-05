import { describe, it, expect } from 'vitest'
import {
  dyadic as d,
  add,
  compare,
  printDyadic,
  simplestBetween,
} from './dyadic'
import {
  blueValue,
  cut,
  greenAnalysis,
  greenBrute,
  stalkSigns,
  fusedPicture,
} from './graph'
import {
  chooseMove,
  legalMoves,
  moveWins,
  nextWins,
  other,
  valueText,
} from './game'
import {
  emptyGraph,
  ground,
  type Graph,
  type Position,
  type Side,
} from './model'
import { nimValue, takeTable } from './nim'
import { importPosition, exportPosition } from './positions'
import { presets, addStalk, addArch, silver } from './presets'
import { pairing, silverBrute } from './silver'
describe('exact numbers', () => {
  it('normalizes and adds without losing bits', () => {
    expect(d(-12n, 3)).toEqual(d(-3n, 1))
    expect(add(d(1n, 90), d(1n, 90))).toEqual(d(1n, 89))
    expect(compare(d(-3n, 1), d(-1n))).toBe(-1)
  })
  it.each([
    [d(0n), d(1n), '1/2'],
    [d(0n), d(1n, 1), '1/4'],
    [d(5n, 1), d(17n), '3'],
    [d(-1n), d(2n), '0'],
    [null, null, '0'],
    [d(0n), null, '1'],
    [null, d(-1n), '-2'],
    [d(-1n), d(-1n, 1), '-3/4'],
  ] as const)('selects the simplest interior number', (l, r, want) =>
    expect(printDyadic(simplestBetween(l, r))).toBe(want),
  )
  it.each([
    ['B', '1'],
    ['BR', '1/2'],
    ['BRR', '1/4'],
    ['BBR', '3/2'],
    ['R', '-1'],
  ])('evaluates stalk %s', (s, v) => {
    const g = addStalk(emptyGraph('blue-red'), s, 200)
    expect(stalkSigns(g)).toBe(s)
    expect(printDyadic(blueValue(g))).toBe(v)
  })
})
let seed = 733267
function random(n: number) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed % n
}
function smallGraph(): Graph {
  const n = random(6) + 2
  const g: Graph = {
    kind: 'green',
    nodes: Array.from({ length: n }, (_, i) => ({
      x: i * 30,
      y: i === 0 || random(5) === 0 ? ground : 80,
    })),
    edges: [],
  }
  for (let i = 1; i < n; i++) g.edges.push({ a: i, b: random(i), c: 'G' })
  const extra = random(9 - g.edges.length)
  for (let i = 0; i < extra; i++)
    g.edges.push({ a: random(n), b: random(n), c: 'G' })
  return g
}
it('checks green fusion and perfect cuts against mex on 200 seeded multigraphs', () => {
  for (let t = 0; t < 200; t++) {
    const g = smallGraph(),
      exact = greenBrute(g)
    expect(greenAnalysis(g).value).toBe(exact)
    expect(greenAnalysis(fusedPicture(g)).stresses).toEqual(
      greenAnalysis(g).stresses,
    )
    if (exact) expect(greenBrute(chooseMove(g, 0)!.next as Graph)).toBe(0)
  }
  expect(greenAnalysis(addArch(emptyGraph('green'), 2)).value).toBe(0)
})
it('checks the partizan CPU against independent normal-play search', () => {
  function brute(p: Position, s: Side): boolean {
    return legalMoves(p, s).some((m) => !brute(m.next, other(s)))
  }
  for (let i = 0; i < 45; i++) {
    const g = smallGraph()
    g.kind = 'blue-red'
    g.edges.forEach((e) => {
      e.c = random(7) < 3 ? 'B' : 'R'
    })
    for (const s of [0, 1] as const) {
      expect(nextWins(g, s)).toBe(brute(g, s))
      if (nextWins(g, s))
        expect(brute(chooseMove(g, s)!.next, other(s))).toBe(false)
    }
  }
})
it('balances Nim and the restricted take-away pile', () => {
  expect(nimValue({ kind: 'nim', heaps: [3, 2, 1] })).toBe(0)
  const p = presets.nim[1].position
  expect(
    legalMoves(p, 0)
      .filter((m) => moveWins(m, 0))
      .map((m) => m.id),
  ).toEqual(['h0-3'])
  expect(takeTable(7)).toEqual([0, 1, 2, 0, 1, 2, 0, 1])
  expect(nimValue({ kind: 'nim', heaps: [2], take: 5 })).toBe(0)
  const memo = new Map<string, boolean>()
  function brute(p: Position): boolean {
    const k = JSON.stringify(p)
    if (memo.has(k)) return memo.get(k)!
    const w = legalMoves(p, 0).some((m) => !brute(m.next))
    memo.set(k, w)
    return w
  }
  for (let a = 0; a <= 6; a++)
    for (let b = 0; b <= 5; b++)
      for (let take = 0; take <= 5; take++) {
        const p: Position = { kind: 'nim', heaps: [a, b], take }
        expect(nextWins(p, 0)).toBe(brute(p))
        if (brute(p)) expect(brute(chooseMove(p, 0)!.next)).toBe(false)
      }
})
it.each(['pennies', 'standard', 'pocket'] as const)(
  'exhausts Silver Dollar positions for %s',
  (rule) => {
    const ordinary = rule === 'pennies',
      n = ordinary ? 12 : 10,
      memo = new Map<string, boolean>()
    for (let mask = 0; mask < 1 << n; mask++) {
      const coins = Array.from({ length: n }, (_, i) => i)
        .filter((i) => mask & (1 << i))
        .map((i) => i + (ordinary ? 0 : 1))
      if (coins.length > (ordinary ? 5 : 4)) continue
      for (const dollar of ordinary ? [null] : coins) {
        const p = silver(coins, dollar, rule),
          exact = silverBrute(p, memo)
        expect(pairing(p).forcedPocket || pairing(p).value !== 0).toBe(exact)
        if (exact) {
          const m = chooseMove(p, 0)!
          expect(
            m.terminal
              ? m.terminal === 'win'
              : !silverBrute(m.next as typeof p, memo),
          ).toBe(true)
        }
      }
    }
  },
)
it.each(Object.entries(presets))(
  '%s has ten graded presets and a fourth-preset puzzle',
  (kind, group) => {
    expect(group).toHaveLength(10)
    expect(
      new Set(group.map((preset) => exportPosition(preset.position))).size,
    ).toBe(10)
    expect(group.every((preset) => preset.position.kind === kind)).toBe(true)
    expect(group.map((preset) => preset.difficulty)).toEqual([
      'Easy',
      'Easy',
      'Easy',
      'Medium',
      'Medium',
      'Medium',
      'Medium',
      'Hard',
      'Hard',
      'Hard',
    ])
    const moves = legalMoves(group[3].position, 0)
    expect(moves.length).toBeGreaterThanOrEqual(4)
    const winning = moves.filter((move) => moveWins(move, 0))
    expect(winning).toHaveLength(1)
    expect(winning[0].terminal).toBeUndefined()
    expect(legalMoves(winning[0].next, 1).length).toBeGreaterThan(0)
  },
)
it.each([
  ['blue-red', 6],
  ['blue-red', 9],
  ['green', 7],
] as const)(
  '%s preset %i survives every opening support cut',
  (kind, number) => {
    const p = presets[kind][number - 1].position
    if (p.kind !== kind) throw new Error('Expected a Hackenbush graph')
    const roots = new Set<number>()
    p.edges.forEach((edge, i) => {
      const endpoints = [edge.a, edge.b].filter((n) => p.nodes[n].y === ground)
      if (!endpoints.length) return
      endpoints.forEach((n) => roots.add(n))
      expect(cut(p, i).edges).toHaveLength(p.edges.length - 1)
    })
    expect(roots.size).toBeGreaterThanOrEqual(2)
    for (const side of [0, 1] as const) {
      for (const move of legalMoves(p, side)) {
        expect(legalMoves(move.next, other(side)).length).toBeGreaterThan(1)
      }
    }
    expect(legalMoves(p, 0).filter((m) => moveWins(m, 0))).toHaveLength(1)
  },
)
for (const group of Object.values(presets))
  for (const { name, position, value } of group) {
    it(name + ' has the stated value, outcome, and lossless JSON', () => {
      expect(valueText(position)).toBe(value)
      expect(nextWins(position, 0)).toBe(
        value !== '0' && !value.startsWith('-'),
      )
      expect(nextWins(position, 1)).toBe(
        position.kind === 'blue-red' ? value.startsWith('-') : value !== '0',
      )
      expect(importPosition(exportPosition(position), position.kind)).toEqual(
        position,
      )
    })
  }
it('rejects invalid imports with readable errors', () => {
  for (const s of [
    '{',
    'null',
    '{}',
    '{"kind":"nim","heaps":[32]}',
    '{"kind":"green","nodes":[],"edges":[null]}',
    JSON.stringify(silver([2, 2])),
    JSON.stringify(silver([1, 2], 5)),
    JSON.stringify({ ...silver([1, 3], 3), rule: ['standard'] }),
    JSON.stringify({ ...silver([1, 3], 3), bag: 1 }),
    JSON.stringify({ ...addArch(emptyGraph('green'), 2), nodes: [] }),
  ]) {
    expect(() => importPosition(s)).toThrow()
  }
  expect(() =>
    importPosition(exportPosition(presets.nim[0].position), 'silver'),
  ).toThrow(/different game/)
})
