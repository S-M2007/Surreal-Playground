import { blueValue, graphMoves, greenAnalysis } from './graph'
import { compare, printDyadic } from './dyadic'
import { nimMoves, nimValue } from './nim'
import { pairing, silverMoves } from './silver'
import type { Position, Side, Move, Graph } from './model'
export function legalMoves(p: Position, side: Side) {
  if (p.kind === 'nim') return nimMoves(p)
  if (p.kind === 'silver') return silverMoves(p)
  return graphMoves(p, side)
}
export function valueText(p: Position) {
  if (p.kind === 'blue-red') return printDyadic(blueValue(p))
  const v =
    p.kind === 'nim'
      ? nimValue(p)
      : p.kind === 'silver'
        ? pairing(p).value
        : greenAnalysis(p).value
  if (v === null) return 'Immediate win'
  return v ? '*' + v : '0'
}
export function nextWins(p: Position, side: Side): boolean {
  if (p.kind === 'blue-red')
    return side === 0 ? blueValue(p).num > 0n : blueValue(p).num < 0n
  return valueText(p) !== '0'
}
export const other = (s: Side): Side => (s === 0 ? 1 : 0)
export function moveWins(m: Move, side: Side) {
  return m.terminal ? m.terminal === 'win' : !nextWins(m.next, other(side))
}
export type Difficulty = 'Perfect' | 'Medium' | 'Easy'
export function chooseMove(
  p: Position,
  side: Side,
  level: Difficulty = 'Perfect',
  random = Math.random,
): Move | undefined {
  let moves = legalMoves(p, side)
  if (!moves.length) return
  if (moves.some((m) => m.terminal !== 'lose'))
    moves = moves.filter((m) => m.terminal !== 'lose')
  const pick = (list: Move[]) => list[Math.floor(random() * list.length)]
  if (level === 'Easy' || (level === 'Medium' && random() >= 0.6))
    return pick(moves)
  const pocket = moves.find((m) => m.terminal === 'win')
  if (pocket) return pocket
  const winners = moves.filter((m) => moveWins(m, side))
  if (winners.length) return pick(winners)
  if (p.kind === 'blue-red')
    return moves.reduce((a, b) =>
      compare(blueValue(a.next as Graph), blueValue(b.next as Graph)) *
        (side ? -1 : 1) >=
      0
        ? a
        : b,
    )
  // Practical resistance: minimize the opponent's proportion of winning replies.
  let best = moves[0],
    bestWins = Infinity,
    bestTotal = 1
  for (const m of moves) {
    const replies = legalMoves(m.next, other(side))
    const wins = replies.filter((r) => moveWins(r, other(side))).length
    const total = Math.max(1, replies.length)
    if (wins * bestTotal < bestWins * total) {
      best = m
      bestWins = wins
      bestTotal = total
    }
  }
  return best
}
