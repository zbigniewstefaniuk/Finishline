import type { AdventStickerData } from '~/domain/sticker-data'
import {
  paletteColors,
  captionText,
  kickerText,
  numberText,
  roundedRectPath,
  shape,
} from './advent-drawing'
import { SNOW_MARGIN, snowBlocks, snowCapPath } from './snow'
import {
  OPACITY,
  STICKER_PADDING,
  textBlock,
  type Block,
  type MeasuredText,
  type StickerLayout,
} from './sticker-drawing'

const DOOR = {
  width: 192,
  height: 224,
  radius: 20,
  lineWidth: 1.75,
  paddingY: 24,
  numberSize: 120,
  numberInset: 16,
  snowInset: 7,
  snowDepth: 1.35,
} as const

export function layoutAdventDoorSticker(data: AdventStickerData): StickerLayout {
  const colors = paletteColors({ palette: data.look.palette, ink: data.ink })
  const { typeface } = data.look
  const top = kickerText(data.copy.kicker)
  const number = numberText({
    text: data.copy.number,
    typeface,
    size: DOOR.numberSize,
    maxWidth: DOOR.width - DOOR.numberInset * 2,
  })
  const bottom = captionText({ text: data.copy.caption, typeface })

  const doorX = SNOW_MARGIN.side + STICKER_PADDING
  const doorY = SNOW_MARGIN.top
  const width = DOOR.width + doorX * 2
  const height = doorY + DOOR.height + STICKER_PADDING
  const centerX = width / 2
  const centered = (text: MeasuredText) => centerX - text.width / 2
  const strokeInset = DOOR.lineWidth / 2

  const blocks: Block[] = [
    shape({
      id: 'door',
      d: roundedRectPath({
        x: doorX + strokeInset,
        y: doorY + strokeInset,
        width: DOOR.width - DOOR.lineWidth,
        height: DOOR.height - DOOR.lineWidth,
        radius: DOOR.radius,
      }),
      fill: 'paper',
      stroke: 'ink',
      lineWidth: DOOR.lineWidth,
    }),
    {
      kind: 'shape',
      id: 'door-snow',
      x: doorX + DOOR.snowInset,
      y: doorY + strokeInset,
      d: snowCapPath({ width: DOOR.width - DOOR.snowInset * 2, depth: DOOR.snowDepth }),
      opacity: OPACITY.full,
      fill: 'ink',
    },
    textBlock({ id: 'door-top', text: top, x: centered(top), y: doorY + DOOR.paddingY }),
    textBlock({
      id: 'door-number',
      text: number,
      x: centered(number),
      y: doorY + (DOOR.height - number.height) / 2,
    }),
    textBlock({
      id: 'door-bottom',
      text: bottom,
      x: centered(bottom),
      y: doorY + DOOR.height - DOOR.paddingY - bottom.height,
    }),
  ]

  return {
    width,
    height,
    ink: colors.ink,
    accent: colors.accent,
    paper: colors.paper,
    blocks,
    loose: snowBlocks({ width, height, tone: 'accent' }),
  }
}
