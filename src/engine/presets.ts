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
// Each link uses node indices. Listing the colors alongside the links keeps the
// same structure available as either a green or a partizan puzzle.
function diagram(
  points: [number, number][],
  links: [number, number][],
  colors?: string,
): Graph {
  return {
    kind: colors ? 'blue-red' : 'green',
    nodes: points.map(([x, y]) => ({ x, y })),
    edges: links.map(([a, b], i) => ({
      a,
      b,
      c: (colors?.[i] ?? 'G') as Color,
    })),
  }
}

function doubleRootedCanopy(colors?: string) {
  return diagram(
    [
      [128, 260],
      [176, 179],
      [304, 143],
      [451, 188],
      [510, 260],
      [134, 126],
      [100, 78],
      [285, 102],
      [324, 65],
      [303, 24],
      [493, 148],
      [469, 110],
      [509, 72],
      [487, 35],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [1, 5],
      [5, 6],
      [2, 7],
      [7, 8],
      [8, 9],
      [3, 10],
      [10, 11],
      [11, 12],
      [12, 13],
    ],
    colors,
  )
}
function threePierBridge() {
  return diagram(
    [
      [75, 260],
      [118, 176],
      [222, 123],
      [318, 174],
      [318, 260],
      [425, 122],
      [520, 176],
      [557, 260],
      [131, 95],
      [237, 61],
      [392, 84],
      [408, 39],
      [550, 122],
      [572, 68],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [3, 5],
      [5, 6],
      [6, 7],
      [1, 8],
      [8, 2],
      [2, 9],
      [5, 10],
      [10, 11],
      [6, 12],
      [12, 13],
    ],
    'RRRBBRBRRBBRBB',
  )
}
function lantern() {
  return diagram(
    [
      [192, 260],
      [192, 202],
      [125, 141],
      [255, 141],
      [255, 91],
      [255, 41],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 1],
      [3, 4],
      [4, 5],
    ],
  )
}
function trestle(colors?: string) {
  return diagram(
    [
      [131, 260],
      [131, 178],
      [210, 115],
      [287, 178],
      [287, 260],
      [354, 123],
      [423, 175],
      [490, 119],
      [423, 62],
      [510, 56],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [1, 3],
      [3, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 5],
      [7, 9],
    ],
    colors,
  )
}

export type Preset = {
  name: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  position: Position
  value: string
}
function nimPreset(
  heaps: number[],
  difficulty: Preset['difficulty'],
  value: string,
  take?: number,
): Preset {
  return {
    name: heaps.join(', ') + (take === undefined ? '' : ' + Take 1 or 2'),
    position:
      take === undefined
        ? { kind: 'nim', heaps }
        : { kind: 'nim', heaps, take },
    difficulty,
    value,
  }
}

export const presets: Record<Kind, Preset[]> = {
  'blue-red': [
    {
      name: 'One blue edge',
      difficulty: 'Easy',
      position: stalks('blue-red', ['B']),
      value: '1',
    },
    {
      name: 'Blue-red stalk',
      difficulty: 'Easy',
      position: stalks('blue-red', ['BR']),
      value: '1/2',
    },
    {
      name: 'A branching tree',
      difficulty: 'Easy',
      position: fork('blue-red'),
      value: '1',
    },
    {
      name: 'Three ridgelines',
      difficulty: 'Medium',
      position: stalks('blue-red', ['BRR', 'RBR', 'BRBR']),
      value: '1/8',
    },
    {
      name: '½ + ½ − 1',
      difficulty: 'Medium',
      position: stalks('blue-red', ['BR', 'BR', 'R']),
      value: '0',
    },
    {
      name: 'Double-rooted canopy',
      difficulty: 'Medium',
      position: doubleRootedCanopy('RBBBBRBRRRRRB'),
      value: '1/4',
    },
    {
      name: 'Two footholds',
      difficulty: 'Medium',
      position: addStalk(
        diagram(
          [
            [132, 260],
            [144, 176],
            [220, 119],
            [294, 170],
            [311, 260],
          ],
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4],
          ],
          'BRRB',
        ),
        'RBR',
        470,
      ),
      value: '1/4',
    },
    {
      name: 'Narrow ledge',
      difficulty: 'Hard',
      position: stalks('blue-red', ['BRBRR', 'RBBR', 'BRRB', 'RBRB']),
      value: '-1/16',
    },
    {
      name: 'Three-pier bridge',
      difficulty: 'Hard',
      position: threePierBridge(),
      value: '1/2',
    },
    {
      name: 'Two-span trestle',
      difficulty: 'Hard',
      position: addStalk(trestle('BRRBRBBRRBR'), 'RBRB', 585),
      value: '1/8',
    },
  ],
  green: [
    {
      name: 'Three stalks',
      difficulty: 'Easy',
      position: stalks('green', ['GGG', 'GG', 'G']),
      value: '0',
    },
    {
      name: 'Three-edge arch',
      difficulty: 'Easy',
      position: addArch(emptyGraph('green'), 3),
      value: '*1',
    },
    {
      name: 'Twin twigs',
      difficulty: 'Easy',
      position: fork('green'),
      value: '*2',
    },
    {
      name: 'Lantern and stalk',
      difficulty: 'Medium',
      position: addStalk(lantern(), 'GGG', 446),
      value: '*7',
    },
    { name: 'Little house', difficulty: 'Medium', position: house, value: '0' },
    {
      name: 'The orchard',
      difficulty: 'Medium',
      position: addStalk(fork('green'), 'GGG', 492),
      value: '*1',
    },
    {
      name: 'Canopy arch',
      difficulty: 'Medium',
      position: doubleRootedCanopy(),
      value: '*5',
    },
    {
      name: 'Trestle and reed',
      difficulty: 'Hard',
      position: addStalk(trestle(), 'GGGG', 573),
      value: '*7',
    },
    {
      name: 'Lantern grove',
      difficulty: 'Hard',
      position: addStalk(addStalk(lantern(), 'GGGGG', 392), 'GGG', 532),
      value: '*2',
    },
    {
      name: 'Upper and lower rings',
      difficulty: 'Hard',
      position: addStalk(
        diagram(
          [
            [195, 260],
            [195, 212],
            [130, 167],
            [257, 167],
            [267, 118],
            [216, 76],
            [318, 76],
            [344, 34],
            [117, 117],
          ],
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 1],
            [3, 4],
            [4, 5],
            [5, 6],
            [6, 4],
            [6, 7],
            [2, 8],
          ],
        ),
        'GGGGG',
        480,
      ),
      value: '*7',
    },
  ],
  nim: [
    nimPreset([3, 2, 1], 'Easy', '0'),
    nimPreset([4, 2, 1], 'Easy', '*7'),
    nimPreset([5, 5], 'Easy', '0'),
    nimPreset([1, 6, 9, 10], 'Medium', '*4'),
    nimPreset([7, 5, 3], 'Medium', '*1'),
    nimPreset([3, 6, 9, 12], 'Medium', '0'),
    nimPreset([2, 5, 7, 11, 13], 'Medium', '*6'),
    nimPreset([4, 9, 14, 18, 23, 27], 'Hard', '*29'),
    nimPreset([3, 5, 7, 11, 13, 18, 23, 27], 'Hard', '*25'),
    nimPreset([4, 8, 9, 16, 20], 'Hard', '*3', 8),
  ],
  silver: [
    {
      name: 'Two pennies',
      difficulty: 'Easy',
      position: silver([3, 6]),
      value: '*2',
    },
    {
      name: 'Two matched pairs',
      difficulty: 'Easy',
      position: silver([0, 2, 3, 5]),
      value: '0',
    },
    {
      name: 'Dollar leads',
      difficulty: 'Easy',
      position: silver([3, 6], 3),
      value: '*2',
    },
    {
      name: 'Penny escort',
      difficulty: 'Medium',
      position: { ...silver([3, 6, 12, 14, 18], 6, 'pocket'), length: 19 },
      value: '*4',
    },
    {
      name: 'Dollar in the middle',
      difficulty: 'Medium',
      position: silver([2, 5, 7], 5),
      value: '*3',
    },
    {
      name: 'Balanced strip',
      difficulty: 'Medium',
      position: silver([1, 4, 6, 9], 4),
      value: '0',
    },
    {
      name: 'Three spaced pairs',
      difficulty: 'Medium',
      position: { ...silver([1, 4, 6, 10, 12, 17]), length: 18 },
      value: '*5',
    },
    {
      name: 'At the moneybag',
      difficulty: 'Hard',
      position: { ...silver([2, 5, 8, 12, 16], 2), length: 17 },
      value: '0',
    },
    {
      name: 'Two escorts',
      difficulty: 'Hard',
      position: { ...silver([2, 5, 8, 10, 14, 17], 8, 'pocket'), length: 18 },
      value: '*1',
    },
    {
      name: 'Seven on the strip',
      difficulty: 'Hard',
      position: { ...silver([2, 5, 7, 9, 15, 17, 19], 9), length: 20 },
      value: '*7',
    },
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
