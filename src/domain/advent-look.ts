import { ADVENT_COUNTS, type AdventCount } from './advent'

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

export type AdventLook = {
  layout: AdventLayout
  palette: AdventPalette
  typeface: AdventTypeface
  hasOutline: boolean
  seed: number
}

export type AdventOptions = AdventLook & {
  count: AdventCount
}

export const DEFAULT_ADVENT_OPTIONS: AdventOptions = {
  count: 'day',
  layout: 'door',
  palette: 'snow',
  typeface: 'sans',
  hasOutline: true,
  seed: 1,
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
    hasOutline:
      typeof record.hasOutline === 'boolean' ? record.hasOutline : fallback.hasOutline,
    seed: Number.isSafeInteger(record.seed) ? Number(record.seed) : fallback.seed,
  }
}

export function isPaintedLayout(layout: AdventLayout): layout is PaintedLayout {
  return PAINTED_LAYOUTS.some((painted) => painted === layout)
}

function pick<Value extends string>({
  values,
  random,
  fallback,
}: {
  values: readonly Value[]
  random: () => number
  fallback: Value
}) {
  return values[Math.floor(random() * values.length)] ?? fallback
}

export function shuffledAdventLook({
  options,
  random,
}: {
  options: AdventOptions
  random: () => number
}): AdventOptions {
  const seed = 1 + Math.floor(random() * SEED_RANGE)
  if (isPaintedLayout(options.layout)) {
    return {
      ...options,
      layout: pick({ values: PAINTED_LAYOUTS, random, fallback: options.layout }),
      seed,
    }
  }
  const otherLayouts = LINE_LAYOUTS.filter((layout) => layout !== options.layout)
  return {
    ...options,
    layout: pick({ values: otherLayouts, random, fallback: options.layout }),
    palette: pick({ values: ADVENT_PALETTES, random, fallback: options.palette }),
    typeface: pick({ values: ADVENT_TYPEFACES, random, fallback: options.typeface }),
    seed,
  }
}
