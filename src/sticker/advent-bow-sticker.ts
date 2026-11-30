import type { AdventStickerData } from '~/domain/sticker-data'
import {
  SPECIAL_ORNAMENTS,
  paletteColors,
  captionDrop,
  captionText,
  circlePath,
  framed,
  kickerText,
  numberText,
  ornamentBlocks,
  roundedRectPath,
  shape,
  textAt,
  type AdventColors,
} from './advent-drawing'
import type { Block, StickerLayout } from './sticker-drawing'

const BAUBLE_ZERO_NUMBER = /^[1-9]0$/

const BOW = {
  bounds: { x: 36, y: 30, width: 290, height: 316 },
  centerX: 180,
  kickerBaseline: 44,
  crown: { cy: 108, scale: 2.8 },
  number: { size: 200, maxWidth: 280, baseline: 300 },
  captionBaseline: 332,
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
    gap: 4,
    ball: { cy: 236, r: 62 },
    cap: { y: 164, width: 26, height: 12, radius: 3 },
    loop: { cy: 158, r: 6, lineWidth: 2.5 },
    stripes: [
      { y: 222, halfWidth: 57 },
      { y: 242, halfWidth: 60 },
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

function baubleZeroBlocks({
  lead,
  colors,
}: {
  lead: ReturnType<typeof numberText>
  colors: AdventColors
}): Block[] {
  const { gap, ball, cap, loop, stripes, stripeSag, stripeWidth } = BOW.zero
  const total = lead.width + gap + ball.r * 2
  const left = BOW.centerX - total / 2
  const cx = left + lead.width + gap + ball.r
  const stripePath = stripes
    .map(
      ({ y, halfWidth }) =>
        `M${cx - halfWidth} ${y}Q${cx} ${y + stripeSag} ${cx + halfWidth} ${y}`,
    )
    .join('')
  const ballBlocks = [
    shape({
      id: 'zero-loop',
      d: circlePath({ cx, ...loop }),
      stroke: 'ink',
      lineWidth: loop.lineWidth,
    }),
    shape({
      id: 'zero-cap',
      d: roundedRectPath({ ...cap, x: cx - cap.width / 2 }),
      fill: 'ink',
    }),
    shape({ id: 'zero-ball', d: circlePath({ cx, ...ball }), fill: 'ink' }),
  ]
  const hasStripes = colors.paper !== null
  return [
    textAt({
      id: 'lead',
      text: lead,
      x: left,
      baseline: BOW.number.baseline,
      align: 'start',
    }),
    ...ballBlocks,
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
}

export function layoutAdventBowSticker(data: AdventStickerData): StickerLayout {
  const colors = paletteColors({ palette: data.look.palette, ink: data.ink })
  const { typeface } = data.look
  const { number, special } = data.copy
  const { centerX } = BOW
  const hasBaubleZero = BAUBLE_ZERO_NUMBER.test(number)
  const numberBlocks = hasBaubleZero
    ? baubleZeroBlocks({
        lead: numberText({ text: number.slice(0, 1), typeface, ...BOW.number }),
        colors,
      })
    : [
        textAt({
          id: 'number',
          text: numberText({ text: number, typeface, ...BOW.number }),
          x: centerX,
          baseline: BOW.number.baseline,
        }),
      ]
  return framed({
    bounds: BOW.bounds,
    colors,
    blocks: [
      textAt({
        id: 'kicker',
        text: kickerText(data.copy.kicker),
        x: centerX,
        baseline: BOW.kickerBaseline,
      }),
      ...ornamentBlocks({
        id: 'crown',
        ornament: special ? SPECIAL_ORNAMENTS[special] : 'bow',
        cx: centerX,
        cy: BOW.crown.cy,
        scale: BOW.crown.scale,
        colors,
      }),
      ...numberBlocks,
      textAt({
        id: 'caption',
        text: captionText({ text: data.copy.caption, typeface, scale: BOW.captionScale }),
        x: centerX,
        baseline: BOW.captionBaseline + captionDrop(typeface),
      }),
    ],
    loose: sparkleBlocks(colors),
  })
}
