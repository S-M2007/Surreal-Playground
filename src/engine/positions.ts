import { fullMask, grounded } from './graph'
import { ground, type Kind, type Position } from './model'
const record = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x)
const integer = (x: unknown, min: number, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max
const coord = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max
export function validate(p: unknown, kind?: Kind): string | null {
  if (!record(p)) return 'A position must be a JSON object.'
  if (kind && p.kind !== kind)
    return 'This position belongs to a different game.'
  if (p.kind === 'nim') {
    if (
      !Array.isArray(p.heaps) ||
      p.heaps.length > 8 ||
      !p.heaps.every((n) => integer(n, 0, 31))
    )
      return 'Use up to eight heaps with whole sizes from 0 to 31.'
    if (p.take !== undefined && !integer(p.take, 0, 31))
      return 'The Take 1 or 2 pile must contain 0–31 counters.'
  } else if (p.kind === 'silver') {
    if (!integer(p.length, 8, 20))
      return 'Choose a strip length from 8 to 20 squares.'
    if (p.rule !== 'standard' && p.rule !== 'pocket' && p.rule !== 'pennies')
      return 'Choose a supported moneybag rule.'
    const length = p.length,
      min = p.rule === 'pennies' ? 0 : 1
    if (
      !Array.isArray(p.coins) ||
      !p.coins.every((n) => integer(n, min, length - 1))
    )
      return 'Place coins on the strip, outside the moneybag.'
    if (p.coins.some((n, i, a) => i > 0 && n <= a[i - 1]))
      return 'List coins in order from left to right, with one coin per square.'
    if (
      p.rule === 'pennies'
        ? p.dollar !== null
        : typeof p.dollar !== 'number' || !p.coins.includes(p.dollar)
    )
      return 'The dollar variant needs exactly one marked Dollar. The penny variant uses only pennies.'
    if (p.bag !== 0)
      return 'Start with an empty moneybag. Its count must be zero.'
  } else if (p.kind === 'blue-red' || p.kind === 'green') {
    if (
      !Array.isArray(p.nodes) ||
      !p.nodes.every((n) => record(n) && coord(n.x, 640) && coord(n.y, ground))
    )
      return 'Place each node inside the board and above or on the ground.'
    if (!Array.isArray(p.edges) || p.edges.length > 20)
      return 'A board can hold up to 20 edges.'
    const max = p.nodes.length - 1
    if (
      !p.edges.every(
        (e) =>
          record(e) &&
          integer(e.a, 0, max) &&
          integer(e.b, 0, max) &&
          (p.kind === 'green' ? e.c === 'G' : e.c === 'B' || e.c === 'R'),
      )
    )
      return 'Each edge needs two existing endpoints and a color for this game.'
    const g = p as unknown as Extract<Position, { nodes: unknown }>
    if (grounded(g) !== fullMask(g))
      return 'An edge has no path to the ground and would fall at once. Connect it to a grounded node.'
  } else return 'Unknown game. Export a position from one of the four builders.'
  return null
}
export const exportPosition = (p: Position) => JSON.stringify(p)
export function importPosition(text: string, kind?: Kind): Position {
  let p: unknown
  try {
    p = JSON.parse(text)
  } catch {
    throw new Error(
      'The JSON could not be read. Paste the whole exported position.',
    )
  }
  const issue = validate(p, kind)
  if (issue) throw new Error(issue)
  return p as Position
}
