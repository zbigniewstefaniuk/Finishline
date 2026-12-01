import type { AdventPalette, AdventTypeface } from '~/domain/advent-look'
import type { AdventStickerData } from '~/domain/sticker-data'
import { ICON_SECONDARY_OPACITY } from './activity-icons'
import { ORNAMENT_BOX, ORNAMENTS, type Ornament } from './advent-ornaments'
import {
  FONT_WEIGHT,
  INK_COLORS,
  OPACITY,
  STICKER_PADDING,
  measureText,
  type Block,
  type MeasuredText,
  type StickerLayout,
  type TextSpec,
  type Tone,
} from './sticker-drawing'

type Bounds = { x: number; y: number; width: number; height: number }

const PALETTE_COLORS = {
  fir: { ink: '#2F4B3B', accent: '#B4473A', paper: '#F3ECDF' },
  burgundy: { ink: '#E2C07A', accent: '#F3E7D3', paper: '#5B1E29' },
  frost: { ink: '#3D5F80', accent: '#9CBBD4', paper: '#F7FAFC' },
  berry: { ink: '#A0302B', accent: '#6E4B39', paper: '#ECDDCA' },
} as const satisfies Record<
  Exclude<AdventPalette, 'snow'>,
  { ink: string; accent: string; paper: string }
>

const LOOSE_OPACITY = { snow: 0.75, colour: 0.9 } as const

const KICKER: TextSpec = {
  size: 11,
  lineHeight: 13,
  weight: FONT_WEIGHT.semiBold,
  tracking: 0.28,
  opacity: OPACITY.full,
}

const NUMBER_LINE_HEIGHT = 100 / 120

const NUMBER = {
  sans: { weight: FONT_WEIGHT.extraBold, tracking: -0.05 },
  serif: { weight: FONT_WEIGHT.medium, tracking: -0.03, family: 'serif' },
} as const satisfies Record<
  AdventTypeface,
  Pick<TextSpec, 'weight' | 'tracking' | 'family'>
>

const CAPTION = {
  sans: {
    size: 11,
    lineHeight: 13,
    weight: FONT_WEIGHT.semiBold,
    tracking: 0.24,
    opacity: OPACITY.label,
  },
  serif: {
    size: 21,
    lineHeight: 24,
    weight: FONT_WEIGHT.regular,
    tracking: 0,
    opacity: OPACITY.full,
    family: 'serif',
    isItalic: true,
  },
} as const satisfies Record<AdventTypeface, TextSpec>

const SERIF_CAPTION_DROP = 4

export type AdventColors = {
  ink: string
  accent: string
  paper: string | null
  accentOpacity: number
  looseOpacity: number
}

export function paletteColors({
  palette,
  ink,
}: {
  palette: AdventPalette
  ink: AdventStickerData['ink']
}): AdventColors {
  if (palette === 'snow') {
    const color = INK_COLORS[ink]
    return {
      ink: color,
      accent: color,
      paper: null,
      accentOpacity: ICON_SECONDARY_OPACITY,
      looseOpacity: LOOSE_OPACITY.snow,
    }
  }
  return {
    ...PALETTE_COLORS[palette],
    accentOpacity: OPACITY.full,
    looseOpacity: LOOSE_OPACITY.colour,
  }
}

export function kickerText(text: string) {
  return measureText([{ text: text.toUpperCase(), spec: KICKER }])
}

export function smallCapsText({ text, size }: { text: string; size: number }) {
  const spec = { ...KICKER, size, lineHeight: size, opacity: OPACITY.label }
  return measureText([{ text: text.toUpperCase(), spec }])
}

export function numberText({
  text,
  typeface,
  size,
  maxWidth,
}: {
  text: string
  typeface: AdventTypeface
  size: number
  maxWidth: number
}) {
  const spec = (fontSize: number): TextSpec => ({
    ...NUMBER[typeface],
    size: fontSize,
    lineHeight: fontSize * NUMBER_LINE_HEIGHT,
    opacity: OPACITY.full,
  })
  const measured = measureText([{ text, spec: spec(size) }])
  if (measured.width <= maxWidth) return measured
  return measureText([{ text, spec: spec((size * maxWidth) / measured.width) }])
}

export function captionText({
  text,
  typeface,
  scale = 1,
}: {
  text: string
  typeface: AdventTypeface
  scale?: number
}) {
  const base = CAPTION[typeface]
  const spec = { ...base, size: base.size * scale, lineHeight: base.lineHeight * scale }
  const shown = typeface === 'sans' ? text.toUpperCase() : text
  return measureText([{ text: shown, spec }])
}

export function captionDrop(typeface: AdventTypeface) {
  return typeface === 'serif' ? SERIF_CAPTION_DROP : 0
}

export function textAt({
  id,
  text,
  x,
  baseline,
  align = 'center',
  tone,
}: {
  id: string
  text: MeasuredText
  x: number
  baseline: number
  align?: 'center' | 'start'
  tone?: Tone
}): Block {
  const left = align === 'center' ? x - text.width / 2 : x
  return { kind: 'text', id, text, x: left, y: baseline - text.baseline, tone }
}

export function shape({
  id,
  d,
  fill,
  stroke,
  lineWidth,
  opacity = OPACITY.full,
  dash,
  isEvenOdd,
}: {
  id: string
  d: string
  fill?: Tone
  stroke?: Tone
  lineWidth?: number
  opacity?: number
  dash?: readonly number[]
  isEvenOdd?: boolean
}): Block {
  return {
    kind: 'shape',
    id,
    x: 0,
    y: 0,
    d,
    fill,
    stroke,
    lineWidth,
    opacity,
    dash,
    isEvenOdd,
  }
}

export function circlePath({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`
}

export function roundedRectPath({
  x,
  y,
  width,
  height,
  radius,
}: Bounds & { radius: number }) {
  const right = x + width
  const bottom = y + height
  return `M${x + radius} ${y}H${right - radius}Q${right} ${y} ${right} ${y + radius}V${bottom - radius}Q${right} ${bottom} ${right - radius} ${bottom}H${x + radius}Q${x} ${bottom} ${x} ${bottom - radius}V${y + radius}Q${x} ${y} ${x + radius} ${y}Z`
}

export function ornamentBlocks({
  id,
  ornament,
  cx,
  cy,
  scale,
  colors,
}: {
  id: string
  ornament: Ornament
  cx: number
  cy: number
  scale: number
  colors: AdventColors
}): Block[] {
  const { primary, secondary } = ORNAMENTS[ornament]
  const half = ORNAMENT_BOX.size / 2
  const placed = { x: cx - half * scale, y: cy - half * scale, scale }
  return [
    {
      kind: 'shape',
      id: `${id}-primary`,
      ...placed,
      d: primary,
      stroke: 'ink',
      lineWidth: ORNAMENT_BOX.strokeWidth,
      opacity: OPACITY.full,
    },
    {
      kind: 'shape',
      id: `${id}-secondary`,
      ...placed,
      d: secondary,
      stroke: 'accent',
      lineWidth: ORNAMENT_BOX.strokeWidth,
      opacity: colors.accentOpacity,
    },
  ]
}

export const SPECIAL_ORNAMENTS = {
  'st-nicholas': 'stocking',
  'christmas-eve': 'star',
  christmas: 'gift',
} as const satisfies Record<NonNullable<AdventStickerData['copy']['special']>, Ornament>

export function framed({
  bounds,
  colors,
  blocks,
  loose = [],
}: {
  bounds: Bounds
  colors: AdventColors
  blocks: Block[]
  loose?: Block[]
}): StickerLayout {
  const shifted = (inner: Block[]): Block[] => [
    {
      kind: 'group',
      id: 'sticker',
      x: STICKER_PADDING - bounds.x,
      y: STICKER_PADDING - bounds.y,
      rotate: 0,
      blocks: inner,
    },
  ]
  return {
    width: bounds.width + STICKER_PADDING * 2,
    height: bounds.height + STICKER_PADDING * 2,
    ink: colors.ink,
    accent: colors.accent,
    paper: colors.paper,
    blocks: shifted(blocks),
    loose: shifted(loose),
  }
}
