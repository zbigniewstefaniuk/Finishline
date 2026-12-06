import {
  ADVENT_COUNTS,
  ADVENT_DATE_STYLES,
  type AdventCount,
  type AdventDateStyle,
} from './advent'

export const LINE_LAYOUTS = ['door', 'bauble', 'tag', 'wreath', 'stamp', 'bow'] as const

export const PAINTED_LAYOUTS = ['motif', 'holly', 'label'] as const

export const ADVENT_LAYOUTS = [...LINE_LAYOUTS, ...PAINTED_LAYOUTS] as const

export type AdventLayout = (typeof ADVENT_LAYOUTS)[number]

export type PaintedLayout = (typeof PAINTED_LAYOUTS)[number]

const SEED_RANGE = 1_000_000

export const ADVENT_PALETTES = ['snow', 'fir', 'burgundy', 'frost', 'berry'] as const

export type AdventPalette = (typeof ADVENT_PALETTES)[number]

export const ADVENT_TYPEFACES = ['sans', 'serif'] as const

export type AdventTypeface = (typeof ADVENT_TYPEFACES)[number]

export const ADVENT_LOOK_PARTS = ['layout', 'palette', 'typeface'] as const

export type AdventLookPart = (typeof ADVENT_LOOK_PARTS)[number]

export type AdventLook = {
  layout: AdventLayout
  palette: AdventPalette
  typeface: AdventTypeface
  hasOutline: boolean
  seed: number
}

export type AdventOptions = AdventLook & {
  count: AdventCount
  showsTitle: boolean
  dateStyle: AdventDateStyle
  kept: AdventLookPart[]
}

export const DEFAULT_ADVENT_OPTIONS: AdventOptions = {
  count: 'day',
  layout: 'door',
  palette: 'snow',
  typeface: 'sans',
  hasOutline: true,
  seed: 1,
  showsTitle: true,
  dateStyle: 'day',
  kept: [],
}

function oneOf<Value extends string>({
  values,
  value,
  fallback,
}: {
  values: readonly Value[]
  value: unknown
  fallback: Value
}) {
  return values.find((option) => option === value) ?? fallback
}

function booleanOr({ value, fallback }: { value: unknown; fallback: boolean }) {
  return typeof value === 'boolean' ? value : fallback
}

function readKept(saved: unknown) {
  if (!Array.isArray(saved)) return DEFAULT_ADVENT_OPTIONS.kept
  return ADVENT_LOOK_PARTS.filter((part) => saved.includes(part))
}

export function readAdventOptions(saved: unknown): AdventOptions {
  if (typeof saved !== 'object' || saved === null) return DEFAULT_ADVENT_OPTIONS
  const fallback = DEFAULT_ADVENT_OPTIONS
  const record: Partial<Record<keyof AdventOptions, unknown>> = saved
  return {
    count: oneOf({
      values: ADVENT_COUNTS,
      value: record.count,
      fallback: fallback.count,
    }),
    layout: oneOf({
      values: ADVENT_LAYOUTS,
      value: record.layout,
      fallback: fallback.layout,
    }),
    palette: oneOf({
      values: ADVENT_PALETTES,
      value: record.palette,
      fallback: fallback.palette,
    }),
    typeface: oneOf({
      values: ADVENT_TYPEFACES,
      value: record.typeface,
      fallback: fallback.typeface,
    }),
    hasOutline: booleanOr({ value: record.hasOutline, fallback: fallback.hasOutline }),
    seed: Number.isSafeInteger(record.seed) ? Number(record.seed) : fallback.seed,
    showsTitle: booleanOr({ value: record.showsTitle, fallback: fallback.showsTitle }),
    dateStyle: oneOf({
      values: ADVENT_DATE_STYLES,
      value: record.dateStyle,
      fallback: fallback.dateStyle,
    }),
    kept: readKept(record.kept),
  }
}

export function isPaintedLayout(layout: AdventLayout): layout is PaintedLayout {
  return PAINTED_LAYOUTS.some((painted) => painted === layout)
}

export function lookPartsOf(layout: AdventLayout): AdventLookPart[] {
  if (isPaintedLayout(layout)) return ['layout', 'typeface']
  return [...ADVENT_LOOK_PARTS]
}

export function shuffledParts(options: AdventOptions) {
  return lookPartsOf(options.layout).filter((part) => !options.kept.includes(part))
}

export function canShuffle(options: AdventOptions) {
  return isPaintedLayout(options.layout) || shuffledParts(options).length > 0
}

export function toggledKept({
  kept,
  part,
}: {
  kept: AdventLookPart[]
  part: AdventLookPart
}) {
  if (kept.includes(part)) return kept.filter((keptPart) => keptPart !== part)
  return ADVENT_LOOK_PARTS.filter(
    (keptPart) => keptPart === part || kept.includes(keptPart),
  )
}

function another<Value extends string>({
  values,
  current,
  random,
}: {
  values: readonly Value[]
  current: Value
  random: () => number
}) {
  const others = values.filter((value) => value !== current)
  return others[Math.floor(random() * others.length)] ?? current
}

export function shuffledAdventLook({
  options,
  random,
}: {
  options: AdventOptions
  random: () => number
}): AdventOptions {
  const parts = shuffledParts(options)
  const family = isPaintedLayout(options.layout) ? PAINTED_LAYOUTS : LINE_LAYOUTS
  const layout = parts.includes('layout')
    ? another({ values: family, current: options.layout, random })
    : options.layout
  const palette = parts.includes('palette')
    ? another({ values: ADVENT_PALETTES, current: options.palette, random })
    : options.palette
  const typeface = parts.includes('typeface')
    ? another({ values: ADVENT_TYPEFACES, current: options.typeface, random })
    : options.typeface
  const seed = 1 + Math.floor(random() * SEED_RANGE)
  return { ...options, layout, palette, typeface, seed }
}
