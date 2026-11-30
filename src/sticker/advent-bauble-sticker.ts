import type { AdventStickerData } from '~/domain/sticker-data'
import {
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
} from './advent-drawing'
import type { StickerLayout } from './sticker-drawing'

const BAUBLE = {
  bounds: { x: 75, y: 30, width: 210, height: 280 },
  centerX: 180,
  ball: { cy: 204, r: 104 },
  cap: { x: 163, y: 88, width: 34, height: 14, radius: 3 },
  loop: { cy: 80, r: 6 },
  string: 'M180 74V48',
  bow: { cy: 46, scale: 1.5 },
  bands: 'M93 150Q180 186 267 150M86 162Q180 198 274 162',
  lineWidth: 1.75,
  bandWidth: 1.5,
  kickerBaseline: 140,
  number: { size: 96, maxWidth: 170, baseline: 268 },
  captionBaseline: 290,
} as const

export function layoutAdventBaubleSticker(data: AdventStickerData): StickerLayout {
  const colors = paletteColors({ palette: data.look.palette, ink: data.ink })
  const { typeface } = data.look
  const { centerX, lineWidth } = BAUBLE
  return framed({
    bounds: BAUBLE.bounds,
    colors,
    blocks: [
      shape({
        id: 'string',
        d: BAUBLE.string,
        stroke: 'accent',
        lineWidth,
        opacity: colors.accentOpacity,
      }),
      ...ornamentBlocks({
        id: 'bow',
        ornament: 'bow',
        cx: centerX,
        cy: BAUBLE.bow.cy,
        scale: BAUBLE.bow.scale,
        colors,
      }),
      shape({
        id: 'ball',
        d: circlePath({ cx: centerX, ...BAUBLE.ball }),
        fill: 'paper',
        stroke: 'ink',
        lineWidth,
      }),
      shape({
        id: 'cap',
        d: roundedRectPath(BAUBLE.cap),
        fill: 'paper',
        stroke: 'ink',
        lineWidth,
      }),
      shape({
        id: 'loop',
        d: circlePath({ cx: centerX, ...BAUBLE.loop }),
        stroke: 'ink',
        lineWidth,
      }),
      shape({
        id: 'bands',
        d: BAUBLE.bands,
        stroke: 'accent',
        lineWidth: BAUBLE.bandWidth,
        opacity: colors.accentOpacity,
      }),
      textAt({
        id: 'kicker',
        text: kickerText(data.copy.kicker),
        x: centerX,
        baseline: BAUBLE.kickerBaseline,
      }),
      textAt({
        id: 'number',
        text: numberText({ text: data.copy.number, typeface, ...BAUBLE.number }),
        x: centerX,
        baseline: BAUBLE.number.baseline,
      }),
      textAt({
        id: 'caption',
        text: captionText({ text: data.copy.caption, typeface }),
        x: centerX,
        baseline: BAUBLE.captionBaseline + captionDrop(typeface),
      }),
    ],
  })
}
