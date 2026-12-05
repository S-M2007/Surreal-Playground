import type { Kind } from '../engine/model'
export const catalog: Record<
  Kind,
  { name: string; family: string; description: string; rules: string }
> = {
  'blue-red': {
    name: 'Blue-Red Hackenbush',
    family: 'Partizan',
    description: 'Cut your color. Let gravity decide what stays.',
    rules:
      'Blue cuts a blue edge and Red cuts a red edge. Every edge that loses its connection to the ground falls away.',
  },
  green: {
    name: 'Green Hackenbush',
    family: 'Impartial',
    description: 'Cut a shared tree, one green edge at a time.',
    rules:
      'Either player may cut any green edge. After a cut, everything disconnected from the ground falls.',
  },
  nim: {
    name: 'Nim',
    family: 'Impartial',
    description: 'Take from one heap and uncover the power of XOR.',
    rules:
      'Remove one or more counters from a single heap. You can empty the heap in one move.',
  },
  silver: {
    name: 'The Silver Dollar Game',
    family: 'Impartial',
    description: 'Slide coins left along a strip without jumping.',
    rules:
      'Move one coin left to an empty square. Coins keep their order. In the dollar variant the leftmost coin can enter the bag.',
  },
}
export const kinds = Object.keys(catalog) as Kind[]
