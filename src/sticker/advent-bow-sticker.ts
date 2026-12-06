import type { AdventStickerData } from '~/domain/sticker-data'
import {
  SPECIAL_ORNAMENTS,
  paletteColors,
  captionText,
  circlePath,
  framed,
  inkLine,
  kickerText,
  numberText,
  ornamentBlocks,
  roundedRectPath,
  shape,
  type AdventColors,
} from './advent-drawing'
import { ORNAMENT_BOX } from './advent-ornaments'
import type { Block, Placeable, StickerLayout } from './sticker-drawing'
import { centredAt, textStack } from './text-stack'

const BAUBLE_ZERO_NUMBER = /^[1-9]0$/

const BOW = {
  bounds: { x: 35, y: 30, width: 290, height: 316 },
  centerX: 180,
  kickerCenterY: 40,
  crown: { cy: 108, scale: 2.8 },
  number: { size: 200, maxWidth: 280 },
  numberCenterY: 250,
  captionScale: 1.2,
  sparkles: [
    { x: 64, y: 128, r: 5 },
    { x: 300, y: 150, r: 4 },
    { x: 58, y: 262, r: 3.5 },
    { x: 306, y: 262, r: 5 },
  ],
  sparkleDots: [
    { cx: 96, cy: 84, r: 2 },
    { cx: 272, cy: 92, r: 2.2 },
    { cx: 40, cy: 200, r: 1.6 },
    { cx: 322, cy: 206, r: 1.8 },
  ],
  sparkleWidth: 1.75,
  zero: {
    gap: 6,
    ball: { rise: 60, r: 62 },
    cap: { rise: 132, width: 26, height: 12, radius: 3 },
    loop: { rise: 138, r: 6, lineWidth: 2.5 },
    stripes: [
      { rise: 74, halfWidth: 57 },
      { rise: 54, halfWidth: 60 },
    ],
    stripeSag: 26,
    stripeWidth: 5,
  },
} as const

function sparkleBlocks(colors: AdventColors): Block[] {
  const crosses = BOW.sparkles
    .map(({ x, y, r }) => `M${x} ${y - r}V${y + r}M${x - r} ${y}H${x + r}`)
    .join('')
  return [
    shape({
      id: 'sparkles',
      d: crosses,
      stroke: 'accent',
      lineWidth: BOW.sparkleWidth,
      opacity: colors.looseOpacity,
    }),
    shape({
      id: 'sparkle-dots',
      d: BOW.sparkleDots.map(circlePath).join(''),
      fill: 'accent',
      opacity: colors.looseOpacity,
    }),
  ]
}

function baubleZero({
  lead,
  colors,
}: {
  lead: Placeable
  colors: AdventColors
}): Placeable {
  const { gap, ball, cap, loop, stripes, stripeSag, stripeWidth } = BOW.zero
  const hasStripes = colors.paper !== null
  return {
    width: lead.width + gap + ball.r * 2,
    height: lead.height,
    place: ({ x, y }) => {
      const baseline = y + lead.height
      const cx = x + lead.width + gap + ball.r
      const stripePath = stripes
        .map(({ rise, halfWidth }) => {
          const stripeY = baseline - rise
          return `M${cx - halfWidth} ${stripeY}Q${cx} ${stripeY + stripeSag} ${cx + halfWidth} ${stripeY}`
        })
        .join('')
      return [
        ...lead.place({ x, y }),
        shape({
          id: 'zero-loop',
          d: circlePath({ cx, cy: baseline - loop.rise, r: loop.r }),
          stroke: 'ink',
          lineWidth: loop.lineWidth,
        }),
        shape({
          id: 'zero-cap',
          d: roundedRectPath({ ...cap, x: cx - cap.width / 2, y: baseline - cap.rise }),
          fill: 'ink',
        }),
        shape({
          id: 'zero-ball',
          d: circlePath({ cx, cy: baseline - ball.rise, r: ball.r }),
          fill: 'ink',
        }),
        ...(hasStripes
          ? [
              shape({
                id: 'zero-stripes',
                d: stripePath,
                stroke: 'accent',
                lineWidth: stripeWidth,
              }),
            ]
          : []),
      ]
    },
  }
}

function boundsOf(hasKicker: boolean) {
  if (hasKicker) return BOW.bounds
  const { bounds, crown } = BOW
  const top = crown.cy - (ORNAMENT_BOX.size / 2) * crown.scale
  return { ...bounds, y: top, height: bounds.y + bounds.height - top }
}

export function layoutAdventBowSticker(data: AdventStickerData): StickerLayout {
  const colors = paletteColors({ palette: data.look.palette, ink: data.ink })
  const { typeface } = data.look
  const { number, special } = data.copy
  const { centerX } = BOW
  const hasBaubleZero = BAUBLE_ZERO_NUMBER.test(number)
  const numberItem = hasBaubleZero
    ? baubleZero({
        lead: inkLine({
          id: 'lead',
          text: numberText({ text: number.slice(0, 1), typeface, ...BOW.number }),
        }),
        colors,
      })
    : inkLine({
        id: 'number',
        text: numberText({ text: number, typeface, ...BOW.number }),
      })
  const kicker = inkLine({ id: 'kicker', text: kickerText(data.copy.kicker) })
  return framed({
    bounds: boundsOf(kicker.width > 0),
    colors,
    blocks: [
      ...centredAt({ item: kicker, x: centerX, y: BOW.kickerCenterY }),
      ...ornamentBlocks({
        id: 'crown',
        ornament: special ? SPECIAL_ORNAMENTS[special] : 'bow',
        cx: centerX,
        cy: BOW.crown.cy,
        scale: BOW.crown.scale,
        colors,
      }),
      ...centredAt({
        item: textStack({
          number: numberItem,
          below: [
            {
              gap: 'caption',
              item: inkLine({
                id: 'caption',
                text: captionText({
                  text: data.copy.caption,
                  typeface,
                  scale: BOW.captionScale,
                }),
              }),
            },
          ],
        }),
        x: centerX,
        y: BOW.numberCenterY,
      }),
    ],
    loose: sparkleBlocks(colors),
  })
}
