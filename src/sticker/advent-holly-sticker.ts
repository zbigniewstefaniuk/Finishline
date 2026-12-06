import type { AdventStickerData } from '~/domain/sticker-data'
import { captionText, framed, inkLine, kickerText, numberText } from './advent-drawing'
import { PAINTED_COLORS, paintAt, paintedArt, tiltOf } from './advent-painting'
import type { StickerLayout } from './sticker-drawing'
import { centredAt, textStack } from './text-stack'

const HOLLY = {
  bounds: { x: 0, y: 0, width: 300, height: 300 },
  centerX: 150,
  bow: { cy: 52, size: 100 },
  sprig: { inset: 58, size: 110, tilt: 28 },
  number: { size: 116, maxWidth: 170 },
  textCenterY: 200,
} as const

export function layoutAdventHollySticker(data: AdventStickerData): StickerLayout {
  const { typeface, seed } = data.look
  const { centerX, sprig } = HOLLY
  const special = data.copy.special
  const crown = special === 'christmas-eve' ? paintedArt('star') : paintedArt('bow')
  const number = inkLine({
    id: 'number',
    text: numberText({ text: data.copy.number, typeface, ...HOLLY.number }),
  })
  const stack = textStack({
    number,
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
          id: 'kicker',
          text: kickerText(data.copy.kicker),
          tone: 'accent',
        }),
      },
    ],
  })
  const numberCenterY = HOLLY.textCenterY - stack.height / 2 + number.height / 2
  return framed({
    bounds: HOLLY.bounds,
    colors: PAINTED_COLORS,
    blocks: [
      paintAt({
        id: 'sprig-left',
        art: paintedArt('holly'),
        seed,
        cx: sprig.inset,
        cy: numberCenterY,
        size: sprig.size,
        rotate: -sprig.tilt + tiltOf(seed),
      }),
      paintAt({
        id: 'sprig-right',
        art: paintedArt('holly'),
        seed: seed + 1,
        cx: HOLLY.bounds.width - sprig.inset,
        cy: numberCenterY,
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
      ...centredAt({ item: stack, x: centerX, y: HOLLY.textCenterY }),
    ],
  })
}
