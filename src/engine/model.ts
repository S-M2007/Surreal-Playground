export type Kind = 'blue-red' | 'green' | 'nim' | 'silver'
export type Side = 0 | 1
export type Color = 'B' | 'R' | 'G'
export type Vertex = { x: number; y: number }
export type Edge = { a: number; b: number; c: Color }
export type Graph = {
  kind: 'blue-red' | 'green'
  nodes: Vertex[]
  edges: Edge[]
}
export type Nim = { kind: 'nim'; heaps: number[]; take?: number }
export type Silver = {
  kind: 'silver'
  length: number
  rule: 'pennies' | 'standard' | 'pocket'
  coins: number[]
  dollar: number | null
  bag: number
}
export type Position = Graph | Nim | Silver
export type Move = {
  id: string
  label: string
  next: Position
  terminal?: 'win' | 'lose'
}
export const xor = (values: number[]) => values.reduce((x, v) => x ^ v, 0)
export function mex(values: Iterable<number>) {
  const set = new Set(values)
  let n = 0
  while (set.has(n)) n++
  return n
}
export const ground = 260
export const emptyGraph = (kind: Graph['kind']): Graph => ({
  kind,
  nodes: [],
  edges: [],
})
