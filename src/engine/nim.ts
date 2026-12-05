import { mex, xor, type Nim, type Move } from './model'
export function takeTable(size: number) {
  const values = [0]
  for (let i = 1; i <= size; i++)
    values.push(mex(values.slice(Math.max(0, i - 2), i)))
  return values
}
export const nimValue = (p: Nim) => xor(p.heaps) ^ ((p.take ?? 0) % 3)
export function nimMoves(p: Nim): Move[] {
  const moves: Move[] = []
  p.heaps.forEach((h, i) => {
    for (let n = 0; n < h; n++)
      moves.push({
        id: 'h' + i + '-' + n,
        label: 'Heap ' + (i + 1) + ': ' + h + ' → ' + n,
        next: { ...p, heaps: p.heaps.map((old, j) => (i === j ? n : old)) },
      })
  })
  for (let k = 1; k <= Math.min(2, p.take ?? 0); k++)
    moves.push({
      id: 'take' + k,
      label: 'Take ' + k + ' from the restricted pile',
      next: { ...p, take: p.take! - k },
    })
  return moves
}
