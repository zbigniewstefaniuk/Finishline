import type { AdventStickerData } from '~/domain/sticker-data'
import { captionText, framed, inkLine, kickerText, numberText } from './advent-drawing'
import { PAINTED_COLORS, featuredArt, paintAt, tiltOf } from './advent-painting'
import type { StickerLayout } from './sticker-drawing'
import { centredAt, textStack } from './text-stack'

const MOTIF = {
  bounds: { x: 0, y: 0, width: 240, height: 340 },
  centerX: 120,
  art: { cy: 110, size: 190 },
  number: { size: 80, maxWidth: 200 },
  textCenterY: 272,
} as const

export function layoutAdventMotifSticker(data: AdventStickerData): StickerLayout {
  const { typeface, seed } = data.look
  const { centerX } = MOTIF
  return framed({
    bounds: MOTIF.bounds,
    colors: PAINTED_COLORS,
    blocks: [
      paintAt({
        id: 'art',
        art: featuredArt({ day: data.day, seed, special: data.copy.special }),
        seed,
        cx: centerX,
        cy: MOTIF.art.cy,
        size: MOTIF.art.size,
        rotate: tiltOf(seed),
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
            text: numberText({ text: data.copy.number, typeface, ...MOTIF.number }),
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
        y: MOTIF.textCenterY,
      }),
    ],
  })
}
