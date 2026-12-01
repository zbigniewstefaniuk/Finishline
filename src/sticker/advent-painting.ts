import type { AdventSpecialDay } from '~/domain/advent'
import type { AdventColors } from './advent-drawing'
import { ILLUSTRATION_NAMES, illustrationPainter } from './illustrations'
import type { Block } from './sticker-drawing'
import {
  MOTIF_BOX,
  MOTIF_PAINTERS,
  WATERCOLOR_COLORS,
  type PaintedMotif,
  type Painter,
} from './watercolor-motifs'

export const PAINTED_COLORS: AdventColors = {
  ink: WATERCOLOR_COLORS.burgundy,
  accent: WATERCOLOR_COLORS.spruce,
  paper: '#FFFBF3',
  accentOpacity: 1,
  looseOpacity: 1,
}

const SPECIAL_MOTIFS = {
  'st-nicholas': 'candy-cane',
  'christmas-eve': 'star',
  christmas: 'gift',
} as const satisfies Record<AdventSpecialDay, PaintedMotif>

const MOTIF_ORDER: PaintedMotif[] = [
  'bauble',
  'gingerbread-house',
  'tree',
  'mug',
  'gift',
  'sleepy-cat',
  'star',
  'lantern',
  'candy-cane',
  'sleigh',
  'candle',
  'gingerbread-man',
  'envelope',
  'mistletoe',
  'holly',
  'spruce',
  'bow',
]

const TILT_STEPS = 7
const TILT_DEGREES = 1.5

type Art = { key: string; paint: Painter }

export function paintedArt(motif: PaintedMotif): Art {
  return { key: motif, paint: MOTIF_PAINTERS[motif] }
}

export function featuredArt({
  day,
  seed,
  special,
}: {
  day: number
  seed: number
  special: AdventSpecialDay | null
}): Art {
  if (special) return paintedArt(SPECIAL_MOTIFS[special])
  const illustrations = ILLUSTRATION_NAMES.flatMap((name) => {
    const paint = illustrationPainter(name)
    return paint ? [{ key: `illustration:${name}`, paint }] : []
  })
  const pool = [...MOTIF_ORDER.map(paintedArt), ...illustrations]
  return pool[(day + seed) % pool.length] ?? paintedArt('bauble')
}

export function tiltOf(seed: number) {
  return ((seed % TILT_STEPS) - (TILT_STEPS - 1) / 2) * TILT_DEGREES
}

export function paintAt({
  id,
  art,
  seed,
  cx,
  cy,
  size,
  rotate = 0,
  isMirrored = false,
}: {
  id: string
  art: Art
  seed: number
  cx: number
  cy: number
  size: number
  rotate?: number
  isMirrored?: boolean
}): Block {
  const scale = size / MOTIF_BOX
  return {
    kind: 'group',
    id,
    x: cx,
    y: cy,
    rotate,
    blocks: [
      {
        kind: 'paint',
        id: `${id}-paint`,
        x: -size / 2,
        y: -size / 2,
        width: size,
        height: size,
        key: `${art.key}:${seed}:${isMirrored ? 'mirrored' : 'plain'}`,
        seed,
        paint: (context, random) => {
          context.scale(scale, scale)
          if (isMirrored) {
            context.translate(MOTIF_BOX, 0)
            context.scale(-1, 1)
          }
          art.paint(context, random)
        },
      },
    ],
  }
}
