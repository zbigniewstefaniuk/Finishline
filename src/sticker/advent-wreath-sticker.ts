import type { AdventStickerData } from '~/domain/sticker-data'
import {
  paletteColors,
  captionText,
  circlePath,
  framed,
  inkLine,
  kickerText,
  numberText,
  ornamentBlocks,
  shape,
} from './advent-drawing'
import type { StickerLayout } from './sticker-drawing'
import { centredAt, textStack } from './text-stack'

const WREATH = {
  bounds: { x: 44, y: 44, width: 272, height: 272 },
  center: 180,
  discRadius: 136,
  vineRadius: 112,
  sprigEvery: 6,
  sprigLean: 6,
  sprigSpread: 10,
  bowGap: 16,
  bottom: 90,
  lineWidth: 1.5,
  berryClusters: [205, 250, 335, 25, 120, 160],
  berryOffsets: [
    [0, 0],
    [7, 3],
    [2, 8],
  ],
  berryShift: 3,
  berryRadius: 4.2,
  bow: { cy: 292, scale: 2 },
  number: { size: 88, maxWidth: 150 },
} as const

const DEGREES_IN_CIRCLE = 360

function pointAt({ degrees, radius }: { degrees: number; radius: number }) {
  const angle = (degrees / DEGREES_IN_CIRCLE) * Math.PI * 2
  return {
    x: WREATH.center + Math.cos(angle) * radius,
    y: WREATH.center + Math.sin(angle) * radius,
  }
}

function garlandPath() {
  const { vineRadius, sprigEvery, sprigLean, sprigSpread, bowGap, bottom } = WREATH
  const sprigs = Array.from(
    { length: DEGREES_IN_CIRCLE / sprigEvery },
    (_sprig, index) => index * sprigEvery,
  )
    .filter((degrees) => Math.abs(degrees - bottom) > bowGap)
    .map((degrees) => {
      const base = pointAt({ degrees, radius: vineRadius })
      const inner = pointAt({
        degrees: degrees + sprigLean,
        radius: vineRadius - sprigSpread,
      })
      const outer = pointAt({
        degrees: degrees + sprigLean,
        radius: vineRadius + sprigSpread,
      })
      return `M${inner.x} ${inner.y}L${base.x} ${base.y}L${outer.x} ${outer.y}`
    })
  const start = pointAt({ degrees: bottom + bowGap, radius: vineRadius })
  const end = pointAt({ degrees: bottom - bowGap, radius: vineRadius })
  const vine = `M${start.x} ${start.y}A${vineRadius} ${vineRadius} 0 1 1 ${end.x} ${end.y}`
  return vine + sprigs.join('')
}

function berriesPath() {
  return WREATH.berryClusters
    .flatMap((degrees) => {
      const cluster = pointAt({ degrees, radius: WREATH.vineRadius })
      return WREATH.berryOffsets.map(([dx, dy]) =>
        circlePath({
          cx: cluster.x + dx - WREATH.berryShift,
          cy: cluster.y + dy - WREATH.berryShift,
          r: WREATH.berryRadius,
        }),
      )
    })
    .join('')
}

export function layoutAdventWreathSticker(data: AdventStickerData): StickerLayout {
  const colors = paletteColors({ palette: data.look.palette, ink: data.ink })
  const { typeface } = data.look
  const { center } = WREATH
  return framed({
    bounds: WREATH.bounds,
    colors,
    blocks: [
      shape({
        id: 'disc',
        d: circlePath({ cx: center, cy: center, r: WREATH.discRadius }),
        fill: 'paper',
      }),
      shape({
        id: 'garland',
        d: garlandPath(),
        stroke: 'ink',
        lineWidth: WREATH.lineWidth,
      }),
      shape({
        id: 'berries',
        d: berriesPath(),
        fill: 'accent',
        opacity: colors.accentOpacity,
      }),
      ...ornamentBlocks({
        id: 'bow',
        ornament: 'bow',
        cx: center,
        cy: WREATH.bow.cy,
        scale: WREATH.bow.scale,
        colors,
      }),
      ...centredAt({
        item: textStack({
          above: [
            {
              gap: 'title',
              item: inkLine({ id: 'kicker', text: kickerText(data.copy.kicker) }),
            },
          ],
          number: inkLine({
            id: 'number',
            text: numberText({ text: data.copy.number, typeface, ...WREATH.number }),
          }),
          below: [
            {
              gap: 'caption',
              item: inkLine({
                id: 'caption',
                text: captionText({ text: data.copy.caption, typeface }),
              }),
            },
          ],
        }),
        x: center,
        y: center,
      }),
    ],
  })
}
