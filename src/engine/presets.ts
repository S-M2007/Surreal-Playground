import {
  emptyGraph,
  ground,
  type Graph,
  type Color,
  type Kind,
  type Position,
  type Silver,
} from './model'
export function addStalk(g: Graph, colors: string, x: number): Graph {
  const nodes = [...g.nodes],
    edges = [...g.edges],
    first = nodes.length
  for (let i = 0; i <= colors.length; i++) {
    nodes.push({ x, y: ground - i * Math.min(55, 220 / colors.length) })
    if (i)
      edges.push({ a: first + i - 1, b: first + i, c: colors[i - 1] as Color })
  }
  return { ...g, nodes, edges }
}
export function addArch(g: Graph, n: number, x = 320): Graph {
  const nodes = [...g.nodes],
    edges = [...g.edges],
    first = nodes.length
  for (let i = 0; i <= n; i++) {
    const angle = (Math.PI * i) / n
    nodes.push({
      x: x - 76 * Math.cos(angle),
      y: i === 0 || i === n ? ground : ground - 115 * Math.sin(angle),
    })
    if (i) edges.push({ a: first + i - 1, b: first + i, c: 'G' })
  }
  return { ...g, nodes, edges }
}
function stalks(kind: Graph['kind'], strings: string[]) {
  return strings.reduce(
    (g, s, i) => addStalk(g, s, (640 * (i + 1)) / (strings.length + 1)),
    emptyGraph(kind),
  )
}
function fork(kind: Graph['kind']) {
  const g = stalks(kind, [kind === 'green' ? 'GG' : 'B'])
  const a = g.nodes.length - 1
  for (const dir of [-1, 1]) {
    const b = g.nodes.push({ x: 320 + dir * 70, y: g.nodes[a].y - 58 }) - 1
    g.edges.push({ a, b, c: kind === 'green' ? 'G' : dir === -1 ? 'B' : 'R' })
  }
  return g
}
const house: Graph = {
  kind: 'green',
  nodes: [
    [250, 260],
    [390, 260],
    [390, 160],
    [250, 160],
    [320, 100],
  ].map(([x, y]) => ({ x, y })),
  edges: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [3, 4],
    [4, 2],
  ].map(([a, b]) => ({ a, b, c: 'G' })),
}
export function silver(
  coins: number[],
  dollar: number | null = null,
  rule: Silver['rule'] = dollar === null ? 'pennies' : 'standard',
): Silver {
  return { kind: 'silver', length: 12, coins, dollar, bag: 0, rule }
}
export type Preset = { name: string; position: Position; value: string }
export const presets: Record<Kind, Preset[]> = {
  'blue-red': [
    { name: 'One blue edge', position: stalks('blue-red', ['B']), value: '1' },
    {
      name: 'Blue-red stalk',
      position: stalks('blue-red', ['BR']),
      value: '1/2',
    },
    {
      name: '½ + ½ − 1',
      position: stalks('blue-red', ['BR', 'BR', 'R']),
      value: '0',
    },
    { name: 'A branching tree', position: fork('blue-red'), value: '1' },
  ],
  green: [
    {
      name: 'Three stalks',
      position: stalks('green', ['GGG', 'GG', 'G']),
      value: '0',
    },
    {
      name: 'Three-edge arch',
      position: addArch(emptyGraph('green'), 3),
      value: '*1',
    },
    { name: 'Twin twigs', position: fork('green'), value: '*2' },
    { name: 'Little house', position: house, value: '0' },
  ],
  nim: [
    [3, 2, 1],
    [4, 2, 1],
    [5, 5],
    [7, 5, 3],
  ].map((heaps, i) => ({
    name: heaps.join(', '),
    position: { kind: 'nim', heaps },
    value: ['0', '*7', '0', '*1'][i],
  })),
  silver: [
    { name: 'Two pennies', position: silver([3, 6]), value: '*2' },
    { name: 'Two matched pairs', position: silver([0, 2, 3, 5]), value: '0' },
    {
      name: 'Dollar in the middle',
      position: silver([2, 5, 7], 5),
      value: '*3',
    },
    { name: 'Balanced strip', position: silver([1, 4, 6, 9], 4), value: '0' },
    { name: 'Dollar leads', position: silver([3, 6], 3), value: '*2' },
  ],
}
export function randomPosition(kind: Kind): Position {
  const n = (max: number) => Math.floor(Math.random() * max)
  if (kind === 'nim')
    return { kind, heaps: Array.from({ length: 2 + n(4) }, () => 1 + n(12)) }
  if (kind === 'silver') {
    const coins = Array.from({ length: 11 }, (_, i) => i + 1).filter(
      () => n(3) === 0,
    )
    if (!coins.length) coins.push(1 + n(11))
    return silver(coins, n(2) ? coins[n(coins.length)] : null)
  }
  return stalks(
    kind,
    Array.from({ length: 2 + n(3) }, () =>
      Array.from({ length: 1 + n(5) }, () =>
        kind === 'green' ? 'G' : n(2) ? 'B' : 'R',
      ).join(''),
    ),
  )
}
