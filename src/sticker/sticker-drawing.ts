import type { ActivityType } from '~/domain/activity'
import type { StickerInk, StickerStat } from '~/domain/sticker-data'
import { ACTIVITY_ICONS, ICON_BOX, ICON_SECONDARY_OPACITY } from './activity-icons'
import { SERIF_FONT_FAMILY, STICKER_FONT_FAMILY } from './sticker-fonts'
import { paintedLayer, type Random } from './watercolor'

export const INK_COLORS = {
  light: '#F2EEE5',
  dark: '#151514',
} as const satisfies Record<StickerInk, string>

export const EXPORT_SCALE = 3

export const STICKER_PADDING = 20
export const RULE_THICKNESS = 1

export const OPACITY = {
  full: 1,
  label: 0.7,
  rule: 0.35,
  date: 0.55,
} as const

export const FONT_WEIGHT = {
  regular: 400,
  medium: 500,
  semiBold: 600,
  bold: 700,
  extraBold: 800,
} as const

const THIN_SPACE = ' '

export type TextSpec = {
  size: number
  lineHeight: number
  weight: (typeof FONT_WEIGHT)[keyof typeof FONT_WEIGHT]
  tracking: number
  opacity: number
  family?: 'serif'
  isItalic?: boolean
}

export type Tone = 'ink' | 'accent' | 'paper'

export type Run = { text: string; spec: TextSpec }

type PlacedRun = Run & { x: number }

export type MeasuredText = {
  runs: PlacedRun[]
  width: number
  height: number
  baseline: number
}

export type Block =
  | { kind: 'text'; id: string; text: MeasuredText; x: number; y: number; tone?: Tone }
  | { kind: 'icon'; id: string; x: number; y: number; primary: string; secondary: string }
  | { kind: 'rule'; id: string; x: number; y: number; width: number; height: number }
  | {
      kind: 'frame'
      id: string
      x: number
      y: number
      width: number
      height: number
      radius: number
      lineWidth: number
    }
  | {
      kind: 'shape'
      id: string
      x: number
      y: number
      d: string
      opacity: number
      fill?: Tone
      stroke?: Tone
      lineWidth?: number
      scale?: number
      dash?: readonly number[]
      isEvenOdd?: boolean
    }
  | { kind: 'group'; id: string; x: number; y: number; rotate: number; blocks: Block[] }
  | {
      kind: 'paint'
      id: string
      x: number
      y: number
      width: number
      height: number
      key: string
      seed: number
      paint: (context: CanvasRenderingContext2D, random: Random) => void
    }

export type StickerLayout = {
  width: number
  height: number
  ink: string
  accent?: string
  paper?: string | null
  blocks: Block[]
  loose?: Block[]
}

export type Placeable = {
  width: number
  height: number
  place: (origin: { x: number; y: number }) => Block[]
}

const ICON_TO_TITLE_GAP = 10

export function canvasContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot draw the sticker.')
  return context
}

const MEASURING_CONTEXT = canvasContext(document.createElement('canvas'))

function fontOf(spec: TextSpec) {
  const family = spec.family === 'serif' ? SERIF_FONT_FAMILY : STICKER_FONT_FAMILY
  const style = spec.isItalic ? 'italic ' : ''
  return `${style}${spec.weight} ${spec.size}px "${family}"`
}

function trackingOf(spec: TextSpec) {
  return spec.tracking * spec.size
}

const LOWERCASE = /\p{Ll}/u
const CAP_REFERENCE = 'H'

function characterLefts({
  context,
  run,
}: {
  context: CanvasRenderingContext2D
  run: Run
}) {
  const characters = Array.from(run.text)
  return characters.map(
    (_character, index) =>
      context.measureText(characters.slice(0, index).join('')).width +
      trackingOf(run.spec) * index,
  )
}

function inkOfRun(run: PlacedRun) {
  MEASURING_CONTEXT.font = fontOf(run.spec)
  const lefts = characterLefts({ context: MEASURING_CONTEXT, run })
  const heightReference = LOWERCASE.test(run.text) ? CAP_REFERENCE : run.text
  const glyphs = Array.from(run.text).flatMap((character, index) => {
    if (!character.trim()) return []
    const metrics = MEASURING_CONTEXT.measureText(character)
    const origin = run.x + (lefts[index] ?? 0)
    return [
      {
        left: origin - metrics.actualBoundingBoxLeft,
        right: origin + metrics.actualBoundingBoxRight,
      },
    ]
  })
  const capHeight = MEASURING_CONTEXT.measureText(heightReference).actualBoundingBoxAscent
  return { glyphs, capHeight }
}

export function inkOf(text: MeasuredText) {
  const runs = text.runs.map(inkOfRun)
  const glyphs = runs.flatMap((run) => run.glyphs)
  if (glyphs.length === 0) {
    return { left: 0, right: 0, top: text.baseline, bottom: text.baseline }
  }
  return {
    left: Math.min(...glyphs.map((glyph) => glyph.left)),
    right: Math.max(...glyphs.map((glyph) => glyph.right)),
    top: text.baseline - Math.max(...runs.map((run) => run.capHeight)),
    bottom: text.baseline,
  }
}

function measureRun(run: Run) {
  MEASURING_CONTEXT.font = fontOf(run.spec)
  const metrics = MEASURING_CONTEXT.measureText(run.text)
  const fontHeight = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent
  const halfLeading = (run.spec.lineHeight - fontHeight) / 2
  return {
    advance: metrics.width + trackingOf(run.spec) * Array.from(run.text).length,
    ascent: metrics.fontBoundingBoxAscent + halfLeading,
    descent: metrics.fontBoundingBoxDescent + halfLeading,
  }
}

export function measureText(runs: Run[]): MeasuredText {
  const measured = runs.map(measureRun)
  const lefts = measured.map((_run, index) =>
    measured.slice(0, index).reduce((left, previous) => left + previous.advance, 0),
  )
  const advance = measured.reduce((sum, run) => sum + run.advance, 0)
  const lastSpec = runs.at(-1)?.spec
  const ascent = Math.max(0, ...measured.map((run) => run.ascent))
  const descent = Math.max(0, ...measured.map((run) => run.descent))
  return {
    runs: runs.map((run, index) => ({ ...run, x: lefts[index] ?? 0 })),
    width: advance - (lastSpec ? trackingOf(lastSpec) : 0),
    height: ascent + descent,
    baseline: ascent,
  }
}

export function valueRuns({
  stat,
  valueSpec,
  unitSpec,
}: {
  stat: StickerStat
  valueSpec: TextSpec
  unitSpec: TextSpec
}): Run[] {
  const value = { text: stat.value, spec: valueSpec }
  if (!stat.unit) return [value]
  return [value, { text: THIN_SPACE + stat.unit, spec: unitSpec }]
}

export function textBlock({
  id,
  text,
  x,
  y,
}: {
  id: string
  text: MeasuredText
  x: number
  y: number
}): Block {
  return { kind: 'text', id, text, x, y }
}

export function iconBlock({
  activity,
  x,
  y,
}: {
  activity: ActivityType
  x: number
  y: number
}): Block {
  return { kind: 'icon', id: 'icon', x, y, ...ACTIVITY_ICONS[activity] }
}

export function headerRow({
  activity,
  title,
}: {
  activity: ActivityType
  title: MeasuredText
}): Placeable {
  const height = Math.max(ICON_BOX.height, title.height)
  return {
    width: ICON_BOX.width + ICON_TO_TITLE_GAP + title.width,
    height,
    place: ({ x, y }) => [
      iconBlock({ activity, x, y: y + (height - ICON_BOX.height) / 2 }),
      textBlock({
        id: 'title',
        text: title,
        x: x + ICON_BOX.width + ICON_TO_TITLE_GAP,
        y: y + (height - title.height) / 2,
      }),
    ],
  }
}

function drawRun({
  context,
  run,
  origin,
}: {
  context: CanvasRenderingContext2D
  run: PlacedRun
  origin: { x: number; y: number }
}) {
  context.font = fontOf(run.spec)
  context.globalAlpha = run.spec.opacity
  const lefts = characterLefts({ context, run })
  for (const [index, character] of Array.from(run.text).entries()) {
    context.fillText(character, origin.x + run.x + (lefts[index] ?? 0), origin.y)
  }
}

function colorOf({ layout, tone = 'ink' }: { layout: StickerLayout; tone?: Tone }) {
  if (tone === 'ink') return layout.ink
  if (tone === 'accent') return layout.accent ?? layout.ink
  return layout.paper ?? null
}

function drawShape({
  context,
  layout,
  block,
}: {
  context: CanvasRenderingContext2D
  layout: StickerLayout
  block: Extract<Block, { kind: 'shape' }>
}) {
  const path = new Path2D(block.d)
  const fill = block.fill ? colorOf({ layout, tone: block.fill }) : null
  const stroke = block.stroke ? colorOf({ layout, tone: block.stroke }) : null
  context.save()
  context.translate(block.x, block.y)
  if (block.scale) context.scale(block.scale, block.scale)
  context.globalAlpha = block.opacity
  if (fill) {
    context.fillStyle = fill
    context.fill(path, block.isEvenOdd ? 'evenodd' : 'nonzero')
  }
  if (stroke) {
    context.strokeStyle = stroke
    context.lineWidth = block.lineWidth ?? 1
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.setLineDash(block.dash ?? [])
    context.stroke(path)
  }
  context.restore()
}

export function drawBlocks({
  context,
  layout,
  blocks,
}: {
  context: CanvasRenderingContext2D
  layout: StickerLayout
  blocks: Block[]
}) {
  for (const block of blocks) {
    context.fillStyle = layout.ink
    context.strokeStyle = layout.ink
    switch (block.kind) {
      case 'text': {
        context.fillStyle = colorOf({ layout, tone: block.tone }) ?? layout.ink
        const origin = { x: block.x, y: block.y + block.text.baseline }
        for (const run of block.text.runs) drawRun({ context, run, origin })
        break
      }
      case 'icon': {
        context.save()
        context.translate(block.x, block.y)
        context.lineWidth = ICON_BOX.strokeWidth
        context.lineCap = 'round'
        context.lineJoin = 'round'
        context.globalAlpha = OPACITY.full
        context.stroke(new Path2D(block.primary))
        context.globalAlpha = ICON_SECONDARY_OPACITY
        context.stroke(new Path2D(block.secondary))
        context.restore()
        break
      }
      case 'rule': {
        context.globalAlpha = OPACITY.rule
        context.fillRect(block.x, block.y, block.width, block.height)
        break
      }
      case 'frame': {
        context.globalAlpha = OPACITY.full
        context.lineWidth = block.lineWidth
        context.beginPath()
        context.roundRect(block.x, block.y, block.width, block.height, block.radius)
        context.stroke()
        break
      }
      case 'shape': {
        drawShape({ context, layout, block })
        break
      }
      case 'paint': {
        const layer = paintedLayer({ ...block, scale: EXPORT_SCALE })
        context.globalAlpha = OPACITY.full
        context.drawImage(layer, block.x, block.y, block.width, block.height)
        break
      }
      case 'group': {
        context.save()
        context.translate(block.x, block.y)
        context.rotate((block.rotate * Math.PI) / 180)
        drawBlocks({ context, layout, blocks: block.blocks })
        context.restore()
        break
      }
    }
  }
}

export function drawSticker({
  context,
  layout,
}: {
  context: CanvasRenderingContext2D
  layout: StickerLayout
}) {
  drawBlocks({ context, layout, blocks: [...layout.blocks, ...(layout.loose ?? [])] })
}
