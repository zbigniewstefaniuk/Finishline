import type { AdventStickerData } from '~/domain/sticker-data'
import { captionText, framed, inkLine, kickerText, numberText } from './advent-drawing'
import { PAINTED_COLORS, paintAt, paintedArt } from './advent-painting'
import type { Block, StickerLayout } from './sticker-drawing'
import { centredAt, textStack } from './text-stack'
import { dabs, ellipse, wash, type Point } from './watercolor'
import { WATERCOLOR_COLORS, type PaintedMotif } from './watercolor-motifs'

const LABEL = {
  bounds: { x: 0, y: 0, width: 260, height: 345 },
  centerX: 130,
  sheet: { x: 10, y: 40, width: 240, height: 280 },
  scallops: 26,
  scallopDepth: 0.045,
  border: { rx: 116, ry: 136 },
  inner: { rx: 103, ry: 123 },
  dots: { rx: 95, ry: 115, count: 44, radius: 1.6 },
  bow: { cy: 50, size: 110 },
  holly: { cy: 312, size: 80 },
  number: { size: 100, maxWidth: 160 },
  textCenterY: 188,
} as const

const BORDERS = [
  [WATERCOLOR_COLORS.red, WATERCOLOR_COLORS.redDeep],
  [WATERCOLOR_COLORS.holly, WATERCOLOR_COLORS.spruce],
  [WATERCOLOR_COLORS.pink, WATERCOLOR_COLORS.pinkDeep],
] as const

const CROWNS = ['bow', 'mistletoe'] as const satisfies readonly PaintedMotif[]

const POINTS_PER_SCALLOP = 6

function scallopedOval(center: Point): Point[] {
  const { rx, ry } = LABEL.border
  const count = LABEL.scallops * POINTS_PER_SCALLOP
  return Array.from({ length: count }, (_point, index) => {
    const angle = (index / count) * Math.PI * 2
    const bump = 1 + LABEL.scallopDepth * Math.abs(Math.sin((angle * LABEL.scallops) / 2))
    return {
      x: center.x + Math.cos(angle) * rx * bump,
      y: center.y + Math.sin(angle) * ry * bump,
    }
  })
}

function sheetBlock(seed: number): Block {
  const { width, height } = LABEL.sheet
  const center = { x: width / 2, y: height / 2 }
  const border = BORDERS[seed % BORDERS.length] ?? BORDERS[0]
  return {
    kind: 'paint',
    id: 'sheet',
    ...LABEL.sheet,
    key: `label-sheet:${seed}`,
    seed,
    paint: (context, random) => {
      wash({ context, shape: scallopedOval(center), colors: border, random })
      wash({
        context,
        shape: ellipse({ cx: center.x, cy: center.y, ...LABEL.inner, count: 32 }),
        colors: [WATERCOLOR_COLORS.ivory, WATERCOLOR_COLORS.cream],
        random,
        layers: 34,
        alpha: 0.09,
      })
      const ring = ellipse({ cx: center.x, cy: center.y, ...LABEL.dots })
      dabs({
        context,
        points: ring.filter((_point, index) => index % 2 === 0),
        radius: LABEL.dots.radius,
        color: WATERCOLOR_COLORS.red,
        alpha: 0.8,
      })
      dabs({
        context,
        points: ring.filter((_point, index) => index % 2 === 1),
        radius: LABEL.dots.radius,
        color: WATERCOLOR_COLORS.holly,
        alpha: 0.8,
      })
    },
  }
}

export function layoutAdventLabelSticker(data: AdventStickerData): StickerLayout {
  const { typeface, seed } = data.look
  const { centerX } = LABEL
  return framed({
    bounds: LABEL.bounds,
    colors: PAINTED_COLORS,
    blocks: [
      sheetBlock(seed),
      paintAt({
        id: 'holly',
        art: paintedArt('holly'),
        seed,
        cx: centerX,
        cy: LABEL.holly.cy,
        size: LABEL.holly.size,
      }),
      paintAt({
        id: 'crown',
        art: paintedArt(CROWNS[seed % CROWNS.length] ?? 'bow'),
        seed,
        cx: centerX,
        cy: LABEL.bow.cy,
        size: LABEL.bow.size,
      }),
      ...centredAt({
        item: textStack({
          above: [
            {
              gap: 'title',
              item: inkLine({
                id: 'kicker',
                text: kickerText(data.copy.kicker),
                tone: 'accent',
              }),
            },
          ],
          number: inkLine({
            id: 'number',
            text: numberText({ text: data.copy.number, typeface, ...LABEL.number }),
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
        x: centerX,
        y: LABEL.textCenterY,
      }),
    ],
  })
}
