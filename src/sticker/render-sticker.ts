import type { AdventLayout } from '~/domain/advent-look'
import type {
  AdventStickerData,
  StickerData,
  StickerSource,
  StickerStyle,
} from '~/domain/sticker-data'
import { layoutAdventBaubleSticker } from './advent-bauble-sticker'
import { layoutAdventBowSticker } from './advent-bow-sticker'
import { layoutAdventDoorSticker } from './advent-door-sticker'
import { layoutAdventHollySticker } from './advent-holly-sticker'
import { layoutAdventLabelSticker } from './advent-label-sticker'
import { layoutAdventMotifSticker } from './advent-motif-sticker'
import { layoutAdventStampSticker } from './advent-stamp-sticker'
import { layoutAdventTagSticker } from './advent-tag-sticker'
import { layoutAdventWreathSticker } from './advent-wreath-sticker'
import { layoutBibSticker } from './bib-sticker'
import { layoutCaptionSticker } from './caption-sticker'
import { layoutEditorialSticker } from './editorial-sticker'
import { layoutGridSticker } from './grid-sticker'
import { loadIllustrations } from './illustrations'
import { layoutMinimalSticker } from './minimal-sticker'
import { withSeasonBadge, type BadgeAlign } from './season-badge'
import {
  canvasContext,
  EXPORT_SCALE,
  drawBlocks,
  drawSticker,
  type StickerLayout,
} from './sticker-drawing'
import { layoutStackSticker } from './stack-sticker'
import { STICKER_FONTS_READY, loadSerifFonts } from './sticker-fonts'
import { layoutStripSticker } from './strip-sticker'

const STICKER_LAYOUTS = {
  minimal: { layout: layoutMinimalSticker, badgeAlign: 'center' },
  strip: { layout: layoutStripSticker, badgeAlign: 'start' },
  editorial: { layout: layoutEditorialSticker, badgeAlign: 'start' },
  grid: { layout: layoutGridSticker, badgeAlign: 'start' },
  stack: { layout: layoutStackSticker, badgeAlign: 'start' },
  caption: { layout: layoutCaptionSticker, badgeAlign: 'start' },
  bib: { layout: layoutBibSticker, badgeAlign: 'center' },
} as const satisfies Record<
  StickerStyle,
  { layout: (data: StickerData) => StickerLayout; badgeAlign: BadgeAlign }
>

const ADVENT_STICKER_LAYOUTS = {
  door: { layout: layoutAdventDoorSticker, edge: 'white' },
  bauble: { layout: layoutAdventBaubleSticker, edge: 'white' },
  tag: { layout: layoutAdventTagSticker, edge: 'white' },
  wreath: { layout: layoutAdventWreathSticker, edge: 'white' },
  stamp: { layout: layoutAdventStampSticker, edge: 'white' },
  bow: { layout: layoutAdventBowSticker, edge: 'paper' },
  motif: { layout: layoutAdventMotifSticker, edge: 'paper' },
  holly: { layout: layoutAdventHollySticker, edge: 'paper' },
  label: { layout: layoutAdventLabelSticker, edge: 'paper' },
} as const satisfies Record<
  AdventLayout,
  { layout: (data: AdventStickerData) => StickerLayout; edge: 'white' | 'paper' }
>

const CUT_OUT = {
  white: '#FFFFFF',
  radius: 7,
  rings: [1, 0.5],
  steps: 24,
  margin: 18,
  shadow: { color: 'rgba(0, 0, 0, 0.24)', blur: 8, offsetY: 2.5 },
} as const

export type StickerImage = { url: string; width: number; height: number }

function scaledCanvas({ width, height }: { width: number; height: number }) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * EXPORT_SCALE)
  canvas.height = Math.ceil(height * EXPORT_SCALE)
  return canvas
}

function renderPlain(layout: StickerLayout): StickerImage {
  const canvas = scaledCanvas(layout)
  const context = canvasContext(canvas)
  context.scale(EXPORT_SCALE, EXPORT_SCALE)
  drawSticker({ context, layout })
  return {
    url: canvas.toDataURL('image/png'),
    width: layout.width,
    height: layout.height,
  }
}

function renderCutOut({
  layout,
  edge,
}: {
  layout: StickerLayout
  edge: string
}): StickerImage {
  const { margin, radius, rings, steps, shadow } = CUT_OUT
  const size = { width: layout.width + margin * 2, height: layout.height + margin * 2 }
  const atScale = (context: CanvasRenderingContext2D) => {
    context.scale(EXPORT_SCALE, EXPORT_SCALE)
    context.translate(margin, margin)
  }

  const body = scaledCanvas(size)
  const bodyContext = canvasContext(body)
  atScale(bodyContext)
  drawBlocks({ context: bodyContext, layout, blocks: layout.blocks })

  const silhouette = scaledCanvas(size)
  const silhouetteContext = canvasContext(silhouette)
  silhouetteContext.drawImage(body, 0, 0)
  for (const ring of rings) {
    for (let step = 0; step < steps; step += 1) {
      const angle = (step / steps) * Math.PI * 2
      const reach = radius * ring * EXPORT_SCALE
      silhouetteContext.drawImage(body, Math.cos(angle) * reach, Math.sin(angle) * reach)
    }
  }
  silhouetteContext.globalCompositeOperation = 'source-in'
  silhouetteContext.fillStyle = edge
  silhouetteContext.fillRect(0, 0, silhouette.width, silhouette.height)

  const output = scaledCanvas(size)
  const context = canvasContext(output)
  context.save()
  context.shadowColor = shadow.color
  context.shadowBlur = shadow.blur * EXPORT_SCALE
  context.shadowOffsetY = shadow.offsetY * EXPORT_SCALE
  context.drawImage(silhouette, 0, 0)
  context.restore()
  context.drawImage(body, 0, 0)
  atScale(context)
  drawBlocks({ context, layout, blocks: layout.loose ?? [] })
  return { url: output.toDataURL('image/png'), ...size }
}

function renderAdventSticker(data: AdventStickerData) {
  const { layout: layoutSticker, edge } = ADVENT_STICKER_LAYOUTS[data.look.layout]
  const layout = layoutSticker(data)
  const { paper } = layout
  const isCutOut = data.look.hasOutline && paper
  if (!isCutOut) return renderPlain(layout)
  return renderCutOut({ layout, edge: edge === 'paper' ? paper : CUT_OUT.white })
}

function layoutWorkoutSticker(data: StickerData) {
  const { layout: layoutSticker, badgeAlign } = STICKER_LAYOUTS[data.style]
  const plain = layoutSticker(data)
  if (data.badge === null) return plain
  return withSeasonBadge({ layout: plain, label: data.badge, align: badgeAlign })
}

export function stickerAssets(source: StickerSource | null) {
  if (source?.kind !== 'advent') return [STICKER_FONTS_READY]
  const { typeface, layout } = source.data.look
  return [
    STICKER_FONTS_READY,
    ...(typeface === 'serif' ? [loadSerifFonts()] : []),
    ...(layout === 'motif' ? [loadIllustrations()] : []),
  ]
}

export function renderSticker(source: StickerSource): StickerImage {
  if (source.kind === 'advent') return renderAdventSticker(source.data)
  return renderPlain(layoutWorkoutSticker(source.data))
}
