import { describe, expect, it } from 'vitest'
import type { Block, Placeable } from './sticker-drawing'
import { RHYTHM, centredAt, textStack } from './text-stack'

function box({
  id,
  width,
  height,
}: {
  id: string
  width: number
  height: number
}): Placeable {
  return {
    width,
    height,
    place: ({ x, y }) => [{ kind: 'rule', id, x, y, width, height }],
  }
}

function placed(blocks: Block[]) {
  return Object.fromEntries(blocks.map((block) => [block.id, { x: block.x, y: block.y }]))
}

const NUMBER_HEIGHT = 100

describe('textStack', () => {
  const title = box({ id: 'title', width: 60, height: 8 })
  const number = box({ id: 'number', width: 120, height: NUMBER_HEIGHT })
  const caption = box({ id: 'caption', width: 80, height: 10 })

  it('stacks lines with gaps scaled to the number and centres each line', () => {
    const stack = textStack({
      above: [{ gap: 'title', item: title }],
      number,
      below: [{ gap: 'caption', item: caption }],
    })
    const titleGap = RHYTHM.title * NUMBER_HEIGHT
    const captionGap = RHYTHM.caption * NUMBER_HEIGHT

    expect(stack.width).toBe(120)
    expect(stack.height).toBe(8 + titleGap + NUMBER_HEIGHT + captionGap + 10)
    expect(placed(stack.place({ x: 0, y: 0 }))).toEqual({
      title: { x: 30, y: 0 },
      number: { x: 0, y: 8 + titleGap },
      caption: { x: 20, y: 8 + titleGap + NUMBER_HEIGHT + captionGap },
    })
  })

  it('drops a line without ink together with its gap', () => {
    const stack = textStack({
      above: [{ gap: 'title', item: box({ id: 'title', width: 0, height: 0 }) }],
      number,
      below: [{ gap: 'caption', item: caption }],
    })

    expect(stack.height).toBe(NUMBER_HEIGHT + RHYTHM.caption * NUMBER_HEIGHT + 10)
    expect(Object.keys(placed(stack.place({ x: 0, y: 0 })))).toEqual([
      'number',
      'caption',
    ])
  })

  it('keeps the gap of each line below the number in order', () => {
    const footer = box({ id: 'footer', width: 40, height: 6 })
    const stack = textStack({
      number,
      below: [
        { gap: 'caption', item: caption },
        { gap: 'footer', item: footer },
      ],
    })
    const footerTop =
      NUMBER_HEIGHT + RHYTHM.caption * NUMBER_HEIGHT + 10 + RHYTHM.footer * NUMBER_HEIGHT

    expect(placed(stack.place({ x: 0, y: 0 })).footer).toEqual({ x: 40, y: footerTop })
  })
})

describe('centredAt', () => {
  it('puts the middle of the item on the point', () => {
    const blocks = centredAt({
      item: box({ id: 'line', width: 40, height: 10 }),
      x: 100,
      y: 50,
    })

    expect(placed(blocks)).toEqual({ line: { x: 80, y: 45 } })
  })
})
