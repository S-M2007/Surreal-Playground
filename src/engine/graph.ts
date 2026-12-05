import {
  add,
  compare,
  dyadic,
  simplestBetween,
  signValue,
  type Dyadic,
} from './dyadic'
import { ground, mex, type Graph, type Move, type Side } from './model'

export function fullMask(g: Graph) {
  return (1 << g.edges.length) - 1
}
type Topology = { roots: number; neighbors: number[] }
const topologies = new WeakMap<Graph, Topology>()
function topology(g: Graph): Topology {
  const cached = topologies.get(g)
  if (cached) return cached
  const incident = g.nodes.map(() => 0)
  let roots = 0
  g.edges.forEach(({ a, b }, i) => {
    const bit = 1 << i
    if (g.nodes[a].y === ground || g.nodes[b].y === ground) roots |= bit
    // Independent summands may touch the same ground node.
    if (g.nodes[a].y !== ground) incident[a] |= bit
    if (g.nodes[b].y !== ground) incident[b] |= bit
  })
  const result = {
    roots,
    neighbors: g.edges.map(({ a, b }) => incident[a] | incident[b]),
  }
  topologies.set(g, result)
  return result
}
function reachable(mask: number, seeds: number, neighbors: number[]) {
  let live = mask & seeds,
    frontier = live
  while (frontier) {
    const bit = frontier & -frontier
    const added = neighbors[31 - Math.clz32(bit)] & mask & ~live
    live |= added
    frontier = (frontier ^ bit) | added
  }
  return live
}
export function grounded(g: Graph, mask = fullMask(g)) {
  const { roots, neighbors } = topology(g)
  return reachable(mask, roots, neighbors)
}
// Subpositions retain original edge indices so all candidate cuts share one value table.
const origins = new WeakMap<Graph, { base: Graph; indices: number[] }>()
const cuts = new WeakMap<Graph, Map<number, Graph>>()
export function cut(g: Graph, i: number): Graph {
  let cache = cuts.get(g)
  if (!cache) {
    cache = new Map()
    cuts.set(g, cache)
  }
  const known = cache.get(i)
  if (known) return known
  const live = grounded(g, fullMask(g) & ~(1 << i))
  const next = { ...g, edges: g.edges.filter((_, j) => live & (1 << j)) }
  if (g.kind === 'blue-red') {
    const origin = origins.get(g)
    const indices = g.edges.flatMap((_, j) =>
      live & (1 << j) ? [origin?.indices[j] ?? j] : [],
    )
    origins.set(next, { base: origin?.base ?? g, indices })
  }
  cache.set(i, next)
  return next
}
export function graphMoves(g: Graph, side: Side): Move[] {
  return g.edges.flatMap((e, i) =>
    e.c === 'G' || e.c === (side ? 'R' : 'B')
      ? [
          {
            id: 'e' + i,
            label:
              'Cut ' +
              { B: 'blue', R: 'red', G: 'green' }[e.c] +
              ' edge ' +
              (i + 1),
            next: cut(g, i),
          },
        ]
      : [],
  )
}
export function stalkSigns(g: Graph, mask = fullMask(g)) {
  const incident = g.nodes.map(() => [] as number[])
  let count = 0
  g.edges.forEach(({ a, b }, i) => {
    if (mask & (1 << i)) {
      incident[a].push(i)
      incident[b].push(i)
      count++
    }
  })
  const roots = g.nodes
    .map((_, i) => i)
    .filter((i) => g.nodes[i].y === ground && incident[i].length)
  if (roots.length !== 1 || incident[roots[0]].length !== 1) return null
  let node = roots[0],
    prev = -1,
    signs = ''
  while (true) {
    const next = incident[node].filter((i) => i !== prev)
    if (!next.length) return signs.length === count ? signs : null
    if (next.length !== 1 || signs.length >= count) return null
    prev = next[0]
    const e = g.edges[prev]
    signs += e.c
    node = e.a === node ? e.b : e.a
  }
}
// Ground is a shared support, not a dependency between separate branches.
function components(neighbors: number[], mask: number) {
  const groups: number[] = []
  let left = mask
  while (left) {
    const part = reachable(left, left & -left, neighbors)
    groups.push(part)
    left &= ~part
  }
  return groups
}
// With 20 edges, many of the million possible masks share the same dyadic.
// Store references to normalized values and share the table with all later cuts.
function createBlueSolver(g: Graph) {
  const memo = new Array<Dyadic | undefined>(1 << g.edges.length)
  const numbers: Map<bigint, Dyadic>[] = []
  const { roots, neighbors } = topology(g)
  const blue = g.edges.reduce(
    (bits, e, i) => (e.c === 'B' ? bits | (1 << i) : bits),
    0,
  )

  function solve(mask: number): Dyadic {
    const known = memo[mask]
    if (known) return known
    const live = reachable(mask, roots, neighbors)
    if (live !== mask) return (memo[mask] = solve(live))

    let value: Dyadic
    if (!(mask & blue) || !(mask & ~blue)) {
      let count = 0
      for (let bits = mask; bits; bits &= bits - 1) count++
      value = dyadic(BigInt(mask & blue ? count : -count))
    } else {
      const bases = mask & roots
      const signs = (bases & (bases - 1)) === 0 ? stalkSigns(g, mask) : null
      const parts = signs ? [] : components(neighbors, mask)
      if (signs) value = signValue(signs)
      else if (parts.length > 1)
        value = parts.reduce((v, part) => add(v, solve(part)), dyadic(0n))
      else {
        let left: Dyadic | null = null,
          right: Dyadic | null = null
        for (let bits = mask; bits; bits &= bits - 1) {
          const edge = bits & -bits
          const option = solve(mask ^ edge)
          if (edge & blue) {
            if (!left || compare(option, left) > 0) left = option
          } else if (!right || compare(option, right) < 0) right = option
        }
        value = simplestBetween(left, right)
      }
    }
    const row = (numbers[value.exp] ??= new Map())
    const shared = row.get(value.num) ?? value
    if (shared === value) row.set(value.num, value)
    memo[mask] = shared
    return shared
  }
  return solve
}
const blueCache = new WeakMap<Graph, (mask: number) => Dyadic>()
export function blueValue(g: Graph, mask = fullMask(g)): Dyadic {
  const origin = origins.get(g)
  if (origin) {
    const originalMask = origin.indices.reduce(
      (bits, id, i) => (mask & (1 << i) ? bits | (1 << id) : bits),
      0,
    )
    return blueValue(origin.base, originalMask)
  }
  let solve = blueCache.get(g)
  if (!solve) {
    solve = createBlueSolver(g)
    blueCache.set(g, solve)
  }
  return solve(mask)
}
export function greenAnalysis(g: Graph) {
  const root = g.nodes.length
  const vertex = (i: number) => (g.nodes[i].y === ground ? root : i)
  const adjacency = Array.from(
    { length: root + 1 },
    () => [] as { to: number; edge: number }[],
  )
  const live = grounded(g)
  g.edges.forEach(({ a, b }, edge) => {
    if (!(live & (1 << edge))) return
    adjacency[vertex(a)].push({ to: vertex(b), edge })
    adjacency[vertex(b)].push({ to: vertex(a), edge })
  })
  const time = adjacency.map(() => 0),
    low = [...time],
    bridges = new Set<number>()
  let clock = 0
  function visit(v: number, parentEdge: number) {
    time[v] = low[v] = ++clock
    for (const { to, edge } of adjacency[v]) {
      if (edge === parentEdge) continue
      if (!time[to]) {
        visit(to, edge)
        low[v] = Math.min(low[v], low[to])
        if (low[to] > time[v]) bridges.add(edge)
      } else low[v] = Math.min(low[v], time[to])
    }
  }
  visit(root, -1)
  const component = adjacency.map(() => -1)
  function fuse(v: number, id: number) {
    component[v] = id
    for (const { to, edge } of adjacency[v])
      if (!bridges.has(edge) && component[to] === -1) fuse(to, id)
  }
  adjacency.forEach((_, i) => {
    if (time[i] && component[i] === -1) fuse(i, i)
  })
  const tree = adjacency.map(() => [] as { to: number; edge: number }[])
  g.edges.forEach(({ a, b }, edge) => {
    if (!(live & (1 << edge))) return
    const u = component[vertex(a)],
      v = component[vertex(b)]
    tree[u].push({ to: v, edge })
    if (u !== v) tree[v].push({ to: u, edge })
  })
  const supports = g.edges.map(() => -2)
  const stresses = g.edges.map(() => 0),
    groundEdges: number[] = []
  function stress(v: number, parentEdge: number): number {
    let sum = 0
    for (const { to, edge } of tree[v]) {
      if (edge === parentEdge) continue
      supports[edge] = parentEdge
      stresses[edge] = to === v ? 1 : 1 + stress(to, edge)
      if (v === component[root]) groundEdges.push(edge)
      sum ^= stresses[edge]
    }
    return sum
  }
  return {
    value: stress(component[root], -1),
    stresses,
    groundEdges,
    bridges,
    supports,
  }
}
// Each fused loop becomes its own leaf. Keep the source edge order for stress labels.
export function fusedPicture(
  g: Graph,
  supports = greenAnalysis(g).supports,
): Graph {
  const children = Array.from(
    { length: g.edges.length + 1 },
    () => [] as number[],
  )
  const picture: Graph = {
    kind: 'green',
    nodes: children.map(() => ({ x: 320, y: ground })),
    edges: [],
  }
  supports.forEach((parent, i) => {
    if (parent < -1) return
    children[parent + 1].push(i + 1)
    picture.edges.push({ a: parent + 1, b: i + 1, c: 'G' })
  })
  let leaves = 0,
    height = 0
  function place(node: number, depth: number) {
    height = Math.max(height, depth)
    const row = children[node]
    row.forEach((child) => place(child, depth + 1))
    const x = row.length
      ? (picture.nodes[row[0]].x + picture.nodes[row[row.length - 1]].x) / 2
      : leaves++
    picture.nodes[node] = { x, y: depth }
  }
  place(0, 0)
  picture.nodes = picture.nodes.map(({ x, y }) => ({
    x: leaves > 1 ? 45 + (x * 550) / (leaves - 1) : 320,
    y: ground - y * Math.min(58, 215 / Math.max(1, height)),
  }))
  return picture
}
export function greenBrute(g: Graph) {
  const memo = new Map<number, number>([[0, 0]])
  function solve(mask: number): number {
    const known = memo.get(mask)
    if (known !== undefined) return known
    const v = mex(
      g.edges.flatMap((_, i) =>
        mask & (1 << i) ? [solve(grounded(g, mask & ~(1 << i)))] : [],
      ),
    )
    memo.set(mask, v)
    return v
  }
  return solve(grounded(g))
}
