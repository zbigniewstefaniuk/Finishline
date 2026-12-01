import type { AdventStickerData } from '~/domain/sticker-data'
import {
  captionDrop,
  captionText,
  framed,
  kickerText,
  numberText,
  textAt,
} from './advent-drawing'
import { PAINTED_COLORS, paintAt, paintedArt, tiltOf } from './advent-painting'
import type { StickerLayout } from './sticker-drawing'

const HOLLY = {
  bounds: { x: 0, y: 0, width: 300, height: 300 },
  centerX: 150,
  bow: { cy: 52, size: 100 },
  sprig: { inset: 58, cy: 168, size: 110, tilt: 28 },
  number: { size: 116, maxWidth: 170, baseline: 214 },
  captionBaseline: 250,
  kickerBaseline: 282,
} as const

export function layoutAdventHollySticker(data: AdventStickerData): StickerLayout {
  const { typeface, seed } = data.look
  const { centerX, sprig } = HOLLY
  const special = data.copy.special
  const crown = special === 'christmas-eve' ? paintedArt('star') : paintedArt('bow')
  return framed({
    bounds: HOLLY.bounds,
    colors: PAINTED_COLORS,
    blocks: [
      paintAt({
        id: 'sprig-left',
        art: paintedArt('holly'),
        seed,
        cx: sprig.inset,
        cy: sprig.cy,
        size: sprig.size,
        rotate: -sprig.tilt + tiltOf(seed),
      }),
      paintAt({
        id: 'sprig-right',
        art: paintedArt('holly'),
        seed: seed + 1,
        cx: HOLLY.bounds.width - sprig.inset,
        cy: sprig.cy,
        size: sprig.size,
        rotate: sprig.tilt - tiltOf(seed),
        isMirrored: true,
      }),
      paintAt({
        id: 'crown',
        art: crown,
        seed,
        cx: centerX,
        cy: HOLLY.bow.cy,
        size: HOLLY.bow.size,
      }),
      textAt({
        id: 'number',
        text: numberText({ text: data.copy.number, typeface, ...HOLLY.number }),
        x: centerX,
        baseline: HOLLY.number.baseline,
      }),
      textAt({
        id: 'caption',
        text: captionText({ text: data.copy.caption, typeface }),
        x: centerX,
        baseline: HOLLY.captionBaseline + captionDrop(typeface),
      }),
      textAt({
        id: 'kicker',
        text: kickerText(data.copy.kicker),
        x: centerX,
        baseline: HOLLY.kickerBaseline,
        tone: 'accent',
      }),
    ],
  })
}
