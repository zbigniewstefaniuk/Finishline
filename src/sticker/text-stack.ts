import type { Placeable } from './sticker-drawing'

export const RHYTHM = {
  title: 0.22,
  caption: 0.2,
  footer: 0.26,
} as const

export type StackLine = { item: Placeable; gap: keyof typeof RHYTHM }

function hasInk(line: StackLine) {
  return line.item.width > 0
}

function stacked({ items, gaps }: { items: Placeable[]; gaps: number[] }): Placeable {
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
  const tops = items.map(
    (_item, index) =>
      sum(items.slice(0, index).map((item) => item.height)) + sum(gaps.slice(0, index)),
  )
  const width = Math.max(0, ...items.map((item) => item.width))
  const last = items.length - 1
  return {
    width,
    height: (tops[last] ?? 0) + (items[last]?.height ?? 0),
    place: ({ x, y }) =>
      items.flatMap((item, index) =>
        item.place({ x: x + (width - item.width) / 2, y: y + (tops[index] ?? 0) }),
      ),
  }
}

export function textStack({
  above = [],
  number,
  below = [],
}: {
  above?: StackLine[]
  number: Placeable
  below?: StackLine[]
}): Placeable {
  const shownAbove = above.filter(hasInk)
  const shownBelow = below.filter(hasInk)
  const gapOf = (line: StackLine) => RHYTHM[line.gap] * number.height
  return stacked({
    items: [
      ...shownAbove.map((line) => line.item),
      number,
      ...shownBelow.map((line) => line.item),
    ],
    gaps: [...shownAbove.map(gapOf), ...shownBelow.map(gapOf)],
  })
}

export function centredAt({ item, x, y }: { item: Placeable; x: number; y: number }) {
  return item.place({ x: x - item.width / 2, y: y - item.height / 2 })
}
