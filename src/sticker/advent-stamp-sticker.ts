import type { AdventSpecialDay } from '~/domain/advent'
import type { AdventStickerData } from '~/domain/sticker-data'
import {
  SPECIAL_ORNAMENTS,
  paletteColors,
  captionText,
  framed,
  inkLine,
  numberText,
  ornamentBlocks,
  roundedRectPath,
  shape,
  smallCapsText,
} from './advent-drawing'
import type { Ornament } from './advent-ornaments'
import type { StickerLayout } from './sticker-drawing'
import { centredAt, textStack } from './text-stack'

const STAMP = {
  bounds: { x: 75, y: 43, width: 210, height: 274 },
  sheet: { x: 76, y: 44, width: 208, height: 272 },
  perforation: { pitch: 16, bite: 5.5 },
  frame: { x: 92, y: 60, width: 176, height: 240, radius: 2 },
  centerX: 180,
  lineWidth: 1.75,
  frameLineWidth: 1.25,
  ornament: { cy: 124, scale: 2.6 },
  number: { size: 68, maxWidth: 150 },
  footerSize: 8.5,
  textCenterY: 234,
} as const

const DAILY_MOTIFS: Ornament[] = [
  'tree',
  'gingerbread',
  'candy-cane',
  'bell',
  'bauble',
  'candle',
  'snowflake',
  'branch',
]

type Point = { x: number; y: number }

function along({ from, direction, by }: { from: Point; direction: Point; by: number }) {
  return { x: from.x + direction.x * by, y: from.y + direction.y * by }
}

function perforatedPath({
  x,
  y,
  width,
  height,
  pitch,
  bite,
}: {
  x: number
  y: number
  width: number
  height: number
  pitch: number
  bite: number
}) {
  const edges = [
    { from: { x, y }, direction: { x: 1, y: 0 }, length: width },
    { from: { x: x + width, y }, direction: { x: 0, y: 1 }, length: height },
    { from: { x: x + width, y: y + height }, direction: { x: -1, y: 0 }, length: width },
    { from: { x, y: y + height }, direction: { x: 0, y: -1 }, length: height },
  ]
  const biteTo = (point: Point) => `A${bite} ${bite} 0 0 0 ${point.x} ${point.y}`
  const sides = edges.map((edge, index) => {
    const { from, direction, length } = edge
    const nextDirection = (edges[(index + 1) % edges.length] ?? edge).direction
    const bites = Array.from(
      { length: Math.round(length / pitch) - 1 },
      (_bite, step) => {
        const center = along({ from, direction, by: (step + 1) * pitch })
        const before = along({ from: center, direction, by: -bite })
        const after = along({ from: center, direction, by: bite })
        return `L${before.x} ${before.y}${biteTo(after)}`
      },
    ).join('')
    const corner = along({ from, direction, by: length })
    const cornerStart = along({ from: corner, direction, by: -bite })
    const cornerEnd = along({ from: corner, direction: nextDirection, by: bite })
    return `${bites}L${cornerStart.x} ${cornerStart.y}${biteTo(cornerEnd)}`
  })
  return `M${x + bite} ${y}${sides.join('')}Z`
}

function motifOf({ day, special }: { day: number; special: AdventSpecialDay | null }) {
  if (special) return SPECIAL_ORNAMENTS[special]
  return DAILY_MOTIFS[(day - 1) % DAILY_MOTIFS.length] ?? 'tree'
}

export function layoutAdventStampSticker(data: AdventStickerData): StickerLayout {
  const colors = paletteColors({ palette: data.look.palette, ink: data.ink })
  const { typeface } = data.look
  const { centerX } = STAMP
  const hasPaper = colors.paper !== null
  return framed({
    bounds: STAMP.bounds,
    colors,
    blocks: [
      shape({
        id: 'sheet',
        d: perforatedPath({ ...STAMP.sheet, ...STAMP.perforation }),
        fill: 'paper',
        stroke: hasPaper ? undefined : 'ink',
        lineWidth: STAMP.lineWidth,
      }),
      shape({
        id: 'frame',
        d: roundedRectPath(STAMP.frame),
        stroke: 'ink',
        lineWidth: STAMP.frameLineWidth,
      }),
      ...ornamentBlocks({
        id: 'motif',
        ornament: motifOf({ day: data.day, special: data.copy.special }),
        cx: centerX,
        cy: STAMP.ornament.cy,
        scale: STAMP.ornament.scale,
        colors,
      }),
      ...centredAt({
        item: textStack({
          number: inkLine({
            id: 'number',
            text: numberText({ text: data.copy.number, typeface, ...STAMP.number }),
          }),
          below: [
            {
              gap: 'caption',
              item: inkLine({
                id: 'caption',
                text: captionText({ text: data.copy.caption, typeface }),
              }),
            },
            {
              gap: 'footer',
              item: inkLine({
                id: 'footer',
                text: smallCapsText({ text: data.copy.footer, size: STAMP.footerSize }),
              }),
            },
          ],
        }),
        x: centerX,
        y: STAMP.textCenterY,
      }),
    ],
  })
}
