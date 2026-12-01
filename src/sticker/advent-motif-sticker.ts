import type { AdventStickerData } from '~/domain/sticker-data'
import {
  captionDrop,
  captionText,
  framed,
  kickerText,
  numberText,
  textAt,
} from './advent-drawing'
import { PAINTED_COLORS, featuredArt, paintAt, tiltOf } from './advent-painting'
import type { StickerLayout } from './sticker-drawing'

const MOTIF = {
  bounds: { x: 0, y: 0, width: 240, height: 340 },
  centerX: 120,
  art: { cy: 110, size: 190 },
  kickerBaseline: 228,
  number: { size: 80, maxWidth: 200, baseline: 300 },
  captionBaseline: 322,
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
      textAt({
        id: 'kicker',
        text: kickerText(data.copy.kicker),
        x: centerX,
        baseline: MOTIF.kickerBaseline,
        tone: 'accent',
      }),
      textAt({
        id: 'number',
        text: numberText({ text: data.copy.number, typeface, ...MOTIF.number }),
        x: centerX,
        baseline: MOTIF.number.baseline,
      }),
      textAt({
        id: 'caption',
        text: captionText({ text: data.copy.caption, typeface }),
        x: centerX,
        baseline: MOTIF.captionBaseline + captionDrop(typeface),
      }),
    ],
  })
}
