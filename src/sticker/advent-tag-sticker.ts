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
  shape,
} from './advent-drawing'
import type { StickerLayout } from './sticker-drawing'
import { centredAt, textStack } from './text-stack'

const TAG = {
  bounds: { x: 32, y: 64, width: 286, height: 222 },
  pivot: { x: 180, y: 190 },
  tilt: -7,
  outline:
    'M92 112H292Q304 112 304 124V256Q304 268 292 268H92L58 234V146ZM73 190a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',
  stitches: 'M96 120H288Q296 120 296 128V252Q296 260 288 260H96L66 230V150Z',
  stitchDash: [3, 5],
  ring: { cx: 80, cy: 190, r: 11 },
  strings: 'M80 190C64 176 40 150 46 112C50 86 74 76 92 86M80 183C77 168 82 150 92 140',
  lineWidth: 1.75,
  fineLineWidth: 1.25,
  textCenter: { x: 198, y: 190 },
  number: { size: 80, maxWidth: 180 },
  ornament: { cx: 288, cy: 104, scale: 1.7, specialScale: 1.5 },
} as const

export function layoutAdventTagSticker(data: AdventStickerData): StickerLayout {
  const colors = paletteColors({ palette: data.look.palette, ink: data.ink })
  const { typeface } = data.look
  const { special } = data.copy
  const { lineWidth, fineLineWidth } = TAG
  const tag = [
    shape({
      id: 'strings',
      d: TAG.strings,
      stroke: 'accent',
      lineWidth,
      opacity: colors.accentOpacity,
    }),
    shape({
      id: 'tag',
      d: TAG.outline,
      fill: 'paper',
      stroke: 'ink',
      lineWidth,
      isEvenOdd: true,
    }),
    shape({
      id: 'stitches',
      d: TAG.stitches,
      stroke: 'accent',
      lineWidth: fineLineWidth,
      dash: TAG.stitchDash,
      opacity: colors.accentOpacity,
    }),
    shape({
      id: 'ring',
      d: circlePath(TAG.ring),
      stroke: 'accent',
      lineWidth: fineLineWidth,
      opacity: colors.accentOpacity,
    }),
    ...centredAt({
      item: textStack({
        above: [
          {
            gap: 'title',
            item: inkLine({ id: 'label', text: kickerText(data.copy.dayLabel) }),
          },
        ],
        number: inkLine({
          id: 'number',
          text: numberText({ text: data.copy.number, typeface, ...TAG.number }),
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
      ...TAG.textCenter,
    }),
    ...ornamentBlocks({
      id: 'ornament',
      ornament: special ? SPECIAL_ORNAMENTS[special] : 'branch',
      cx: TAG.ornament.cx,
      cy: TAG.ornament.cy,
      scale: special ? TAG.ornament.specialScale : TAG.ornament.scale,
      colors,
    }),
  ]
  return framed({
    bounds: TAG.bounds,
    colors,
    blocks: [
      {
        kind: 'group',
        id: 'tilt',
        x: TAG.pivot.x,
        y: TAG.pivot.y,
        rotate: TAG.tilt,
        blocks: [
          {
            kind: 'group',
            id: 'tag',
            x: -TAG.pivot.x,
            y: -TAG.pivot.y,
            rotate: 0,
            blocks: tag,
          },
        ],
      },
    ],
  })
}
