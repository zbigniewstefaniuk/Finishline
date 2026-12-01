import {
  dabs,
  ellipse,
  glow,
  inkLine,
  polygon,
  rim,
  transformed,
  wash,
  withClip,
  type Point,
  type Random,
} from './watercolor'

export const WATERCOLOR_COLORS = {
  red: '#B4372F',
  redDeep: '#8E2A2B',
  burgundy: '#6B2130',
  spruce: '#2D5A3F',
  holly: '#46744C',
  sage: '#8AA67E',
  cream: '#F2E4CB',
  ivory: '#FBF4E4',
  brown: '#8A5A3B',
  pink: '#EBAFAB',
  pinkDeep: '#CF8586',
  gold: '#CF9F45',
  goldDeep: '#A87A2B',
  flame: '#E08A2E',
  sepia: '#4A2E25',
} as const

const C = WATERCOLOR_COLORS

export type Painter = (context: CanvasRenderingContext2D, random: Random) => void

export const MOTIF_BOX = 100

const HALF_TURN = Math.PI

function outline({
  context,
  shape,
  random,
  alpha = 0.42,
}: {
  context: CanvasRenderingContext2D
  shape: Point[]
  random: Random
  alpha?: number
}) {
  inkLine({
    context,
    points: shape,
    color: C.sepia,
    width: 0.8,
    alpha,
    random,
    isClosed: true,
  })
}

function nested({
  context,
  x,
  y,
  scale,
  paint,
  random,
}: {
  context: CanvasRenderingContext2D
  x: number
  y: number
  scale: number
  paint: Painter
  random: Random
}) {
  context.save()
  context.translate(x, y)
  context.scale(scale, scale)
  paint(context, random)
  context.restore()
}

function mirrored(shape: Point[]) {
  return shape.map(({ x, y }) => ({ x: MOTIF_BOX - x, y }))
}

function star({
  cx,
  cy,
  outer,
  inner,
}: {
  cx: number
  cy: number
  outer: number
  inner: number
}) {
  return Array.from({ length: 10 }, (_point, index) => {
    const angle = -HALF_TURN / 2 + (index * HALF_TURN) / 5
    const radius = index % 2 === 0 ? outer : inner
    return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius }
  })
}

function hollyLeaf({
  length,
  width,
  spikes = 4,
}: {
  length: number
  width: number
  spikes?: number
}) {
  const steps = spikes * 2
  const side = (sign: number) =>
    Array.from({ length: steps - 1 }, (_point, index) => {
      const t = (index + 1) / steps
      const isTip = (index + 1) % 2 === 1
      return {
        x: t * length,
        y: sign * Math.sin(HALF_TURN * t) * width * (isTip ? 1.15 : 0.7),
      }
    })
  return [{ x: 0, y: 0 }, ...side(-1), { x: length, y: 0 }, ...side(1).reverse()]
}

function berry({
  context,
  x,
  y,
  r,
  random,
}: {
  context: CanvasRenderingContext2D
  x: number
  y: number
  r: number
  random: Random
}) {
  const shape = ellipse({ cx: x, cy: y, rx: r, count: 12 })
  const base = wash({
    context,
    shape,
    colors: [C.red, C.redDeep],
    random,
    layers: 16,
    alpha: 0.1,
  })
  glow({
    context,
    shape: base,
    color: C.ivory,
    center: { x: x - r * 0.35, y: y - r * 0.4 },
    radius: r * 0.7,
    alpha: 0.7,
  })
  outline({ context, shape: base, random, alpha: 0.35 })
}

export const paintHolly: Painter = (context, random) => {
  const origin = { x: 50, y: 56 }
  const leaves = [
    { angle: -2.55, length: 44, width: 15, colors: [C.holly, C.spruce] },
    { angle: -0.6, length: 44, width: 15, colors: [C.spruce, C.holly] },
    { angle: 1.5, length: 34, width: 12, colors: [C.holly, C.sage] },
  ]
  for (const leaf of leaves) {
    const shape = transformed({
      shape: hollyLeaf({ length: leaf.length, width: leaf.width }),
      dx: origin.x,
      dy: origin.y,
      angle: leaf.angle,
    })
    const base = wash({ context, shape, colors: leaf.colors, random })
    const tip = transformed({
      shape: [{ x: leaf.length * 0.55, y: 0 }],
      dx: origin.x,
      dy: origin.y,
      angle: leaf.angle,
    })[0]
    if (tip)
      glow({
        context,
        shape: base,
        color: C.sage,
        center: tip,
        radius: leaf.width * 1.2,
        alpha: 0.35,
      })
    rim({ context, shape: base, color: C.spruce, width: 1, alpha: 0.35 })
    inkLine({
      context,
      points: transformed({
        shape: [
          { x: 2, y: 0 },
          { x: leaf.length * 0.5, y: 0.6 },
          { x: leaf.length * 0.9, y: 0 },
        ],
        dx: origin.x,
        dy: origin.y,
        angle: leaf.angle,
      }),
      color: C.spruce,
      width: 1,
      alpha: 0.65,
      random,
    })
  }
  berry({ context, x: 45, y: 52, r: 6.5, random })
  berry({ context, x: 56, y: 50, r: 6.5, random })
  berry({ context, x: 50, y: 61, r: 6.5, random })
}

const BOW_LOOP = polygon([
  [50, 44],
  [42, 34],
  [30, 24],
  [18, 22],
  [10, 29],
  [12, 40],
  [24, 47],
  [38, 48],
])

const BOW_FOLD = polygon([
  [48, 43],
  [38, 36],
  [26, 31],
  [19, 33],
  [23, 40],
  [36, 44],
])

const BOW_TAIL = polygon([
  [47, 47],
  [42, 60],
  [34, 76],
  [29, 88],
  [36, 85],
  [42, 92],
  [46, 77],
  [52, 50],
])

export const paintBow: Painter = (context, random) => {
  for (const flip of [false, true]) {
    const side = (shape: Point[]) => (flip ? mirrored(shape) : shape)
    const tail = wash({
      context,
      shape: side(BOW_TAIL),
      colors: [C.red, C.redDeep],
      random,
    })
    glow({
      context,
      shape: tail,
      color: C.burgundy,
      center: side([{ x: 44, y: 80 }])[0] ?? { x: 44, y: 80 },
      radius: 18,
      alpha: 0.4,
    })
    outline({ context, shape: tail, random })
    const loop = wash({
      context,
      shape: side(BOW_LOOP),
      colors: [C.red, C.redDeep],
      random,
    })
    wash({
      context,
      shape: side(BOW_FOLD),
      colors: [C.redDeep, C.burgundy],
      random,
      layers: 16,
      alpha: 0.06,
    })
    glow({
      context,
      shape: loop,
      color: C.ivory,
      center: side([{ x: 24, y: 28 }])[0] ?? { x: 24, y: 28 },
      radius: 11,
      alpha: 0.4,
    })
    outline({ context, shape: loop, random })
  }
  const knot = wash({
    context,
    shape: ellipse({ cx: 50, cy: 45, rx: 7, ry: 6.5, count: 12 }),
    colors: [C.redDeep, C.burgundy],
    random,
    layers: 18,
    alpha: 0.09,
  })
  outline({ context, shape: knot, random })
}

export const paintBauble: Painter = (context, random) => {
  const cap = polygon([
    [42, 15],
    [58, 15],
    [59, 26],
    [41, 26],
  ])
  const capBase = wash({
    context,
    shape: cap,
    colors: [C.gold, C.goldDeep],
    random,
    layers: 18,
    alpha: 0.1,
  })
  outline({ context, shape: capBase, random })
  inkLine({
    context,
    points: ellipse({ cx: 50, cy: 10, rx: 4.5, count: 10 }),
    color: C.goldDeep,
    width: 1.4,
    alpha: 0.8,
    random,
    isClosed: true,
  })
  const ball = wash({
    context,
    shape: ellipse({ cx: 50, cy: 59, rx: 34 }),
    colors: [C.red, C.redDeep],
    random,
  })
  glow({
    context,
    shape: ball,
    color: C.burgundy,
    center: { x: 68, y: 78 },
    radius: 44,
    alpha: 0.5,
  })
  glow({
    context,
    shape: ball,
    color: C.ivory,
    center: { x: 37, y: 44 },
    radius: 20,
    alpha: 0.65,
  })
  const band = Array.from({ length: 17 }, (_point, index) => {
    const x = 18 + index * 4
    const curve = 7 * (1 - ((x - 50) / 34) ** 2)
    return { x, y: 55 + curve + Math.sin(x / 3) * 1.8 }
  })
  inkLine({ context, points: band, color: C.ivory, width: 2.6, alpha: 0.8, random })
  dabs({
    context,
    points: band
      .filter((_point, index) => index % 3 === 1)
      .map(({ x, y }) => ({ x, y: y + 7 })),
    radius: 1.5,
    color: C.ivory,
    alpha: 0.85,
  })
  rim({ context, shape: ball, color: C.burgundy, width: 1.2, alpha: 0.35 })
  outline({ context, shape: ball, random })
}

export const paintStar: Painter = (context, random) => {
  const base = wash({
    context,
    shape: star({ cx: 50, cy: 54, outer: 40, inner: 17 }),
    colors: [C.gold, C.goldDeep],
    random,
  })
  glow({
    context,
    shape: base,
    color: C.goldDeep,
    center: { x: 66, y: 72 },
    radius: 36,
    alpha: 0.45,
  })
  glow({
    context,
    shape: base,
    color: C.ivory,
    center: { x: 40, y: 40 },
    radius: 18,
    alpha: 0.6,
  })
  outline({ context, shape: base, random })
  for (const { x, y, r } of [
    { x: 86, y: 18, r: 5 },
    { x: 14, y: 84, r: 4 },
  ]) {
    inkLine({
      context,
      points: polygon([
        [x, y - r],
        [x, y + r],
      ]),
      color: C.goldDeep,
      width: 1.4,
      alpha: 0.8,
      random,
    })
    inkLine({
      context,
      points: polygon([
        [x - r, y],
        [x + r, y],
      ]),
      color: C.goldDeep,
      width: 1.4,
      alpha: 0.8,
      random,
    })
  }
}

const TREE_TIERS = [
  { top: 54, bottom: 86, half: 38 },
  { top: 38, bottom: 70, half: 30 },
  { top: 22, bottom: 53, half: 22 },
  { top: 9, bottom: 35, half: 14 },
]

export const paintTree: Painter = (context, random) => {
  const trunk = wash({
    context,
    shape: polygon([
      [45, 84],
      [55, 84],
      [55, 95],
      [45, 95],
    ]),
    colors: [C.brown],
    random,
    layers: 16,
    alpha: 0.1,
  })
  outline({ context, shape: trunk, random })
  for (const [index, tier] of TREE_TIERS.entries()) {
    const jags = 8
    const hem = Array.from({ length: jags + 1 }, (_point, step) => ({
      x: 50 + tier.half - (step * tier.half * 2) / jags,
      y: tier.bottom - (step % 2 === 1 ? 4 : 0),
    }))
    const shape = [{ x: 50, y: tier.top }, ...hem]
    const colors = index % 2 === 0 ? [C.spruce, C.holly] : [C.holly, C.spruce]
    const base = wash({ context, shape, colors, random })
    glow({
      context,
      shape: base,
      color: C.sage,
      center: { x: 42, y: tier.top + 10 },
      radius: tier.half,
      alpha: 0.35,
    })
    outline({ context, shape: base, random, alpha: 0.3 })
    const swag = Array.from({ length: 7 }, (_point, step) => {
      const t = step / 6
      const width = tier.half * 0.8
      return {
        x: 50 - width + t * width * 2,
        y: tier.bottom - 9 - Math.sin(t * HALF_TURN) * -3,
      }
    })
    dabs({ context, points: swag, radius: 1.3, color: C.ivory, alpha: 0.9 })
  }
  const baubles = [
    { x: 38, y: 78 },
    { x: 63, y: 74 },
    { x: 47, y: 62 },
    { x: 58, y: 46 },
    { x: 43, y: 32 },
    { x: 72, y: 82 },
    { x: 28, y: 82 },
  ]
  for (const { x, y } of baubles) berry({ context, x, y, r: 3, random })
  const top = wash({
    context,
    shape: star({ cx: 50, cy: 8, outer: 8, inner: 3.5 }),
    colors: [C.gold, C.goldDeep],
    random,
    layers: 16,
    alpha: 0.12,
  })
  outline({ context, shape: top, random })
}

export const paintGift: Painter = (context, random) => {
  const box = polygon([
    [22, 47],
    [78, 47],
    [78, 93],
    [22, 93],
  ])
  const boxBase = wash({ context, shape: box, colors: [C.pink, C.pinkDeep], random })
  glow({
    context,
    shape: boxBase,
    color: C.pinkDeep,
    center: { x: 86, y: 86 },
    radius: 44,
    alpha: 0.55,
  })
  for (const { x, y, angle } of [
    { x: 31, y: 62, angle: -0.6 },
    { x: 66, y: 78, angle: 0.5 },
    { x: 33, y: 84, angle: 0.4 },
    { x: 67, y: 58, angle: -0.3 },
  ]) {
    for (const flip of [0, HALF_TURN]) {
      wash({
        context,
        shape: transformed({
          shape: hollyLeaf({ length: 7, width: 2.6, spikes: 3 }),
          dx: x,
          dy: y,
          angle: angle + flip,
        }),
        colors: [C.holly],
        random,
        layers: 10,
        alpha: 0.12,
      })
    }
    dabs({ context, points: [{ x, y }], radius: 1.4, color: C.red, alpha: 0.9 })
  }
  const ribbon = wash({
    context,
    shape: polygon([
      [45, 37],
      [55, 37],
      [55, 93],
      [45, 93],
    ]),
    colors: [C.red, C.redDeep],
    random,
    layers: 20,
  })
  outline({ context, shape: boxBase, random })
  const lid = wash({
    context,
    shape: polygon([
      [17, 37],
      [83, 37],
      [83, 49],
      [17, 49],
    ]),
    colors: [C.pinkDeep, C.pink],
    random,
  })
  wash({
    context,
    shape: polygon([
      [45, 37],
      [55, 37],
      [55, 49],
      [45, 49],
    ]),
    colors: [C.red, C.redDeep],
    random,
    layers: 18,
  })
  outline({ context, shape: lid, random })
  outline({ context, shape: ribbon, random, alpha: 0.25 })
  nested({ context, x: 22.5, y: 13, scale: 0.55, paint: paintBow, random })
}

function caneCenterline(): Point[] {
  const shaft = polygon([
    [40, 94],
    [40, 76],
    [40, 58],
    [40, 40],
  ])
  const arc = Array.from({ length: 11 }, (_point, index) => {
    const angle = HALF_TURN + (index / 10) * HALF_TURN
    return { x: 54 + Math.cos(angle) * 14, y: 38 + Math.sin(angle) * 14 }
  })
  return [...shaft, ...arc, { x: 68, y: 46 }, { x: 68, y: 50 }]
}

function thickened({ line, half }: { line: Point[]; half: number }) {
  const normals = line.map((point, index) => {
    const before = line[Math.max(index - 1, 0)] ?? point
    const after = line[Math.min(index + 1, line.length - 1)] ?? point
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1
    return { x: -(after.y - before.y) / length, y: (after.x - before.x) / length }
  })
  const left = line.map((point, index) => ({
    x: point.x + (normals[index]?.x ?? 0) * half,
    y: point.y + (normals[index]?.y ?? 0) * half,
  }))
  const right = line.map((point, index) => ({
    x: point.x - (normals[index]?.x ?? 0) * half,
    y: point.y - (normals[index]?.y ?? 0) * half,
  }))
  return [...left, ...right.reverse()]
}

export const paintCandyCane: Painter = (context, random) => {
  const cane = thickened({ line: caneCenterline(), half: 6 })
  const base = wash({ context, shape: cane, colors: [C.ivory, C.cream], random })
  withClip({
    context,
    shapes: [base],
    draw: () => {
      for (let y = 4; y < 110; y += 11) {
        wash({
          context,
          shape: polygon([
            [20, y],
            [90, y - 26],
            [90, y - 21],
            [20, y + 5],
          ]),
          colors: [C.red, C.redDeep],
          random,
          layers: 14,
          alpha: 0.1,
          spread: 0.4,
        })
      }
    },
  })
  glow({
    context,
    shape: base,
    color: C.ivory,
    center: { x: 37, y: 60 },
    radius: 8,
    alpha: 0.5,
  })
  outline({ context, shape: base, random })
}

export const paintCandle: Painter = (context, random) => {
  const halo = ellipse({ cx: 50, cy: 28, rx: 22 })
  glow({
    context,
    shape: halo,
    color: C.gold,
    center: { x: 50, y: 28 },
    radius: 22,
    alpha: 0.35,
  })
  const body = wash({
    context,
    shape: polygon([
      [39, 42],
      [61, 42],
      [61, 90],
      [39, 90],
    ]),
    colors: [C.ivory, C.cream],
    random,
  })
  glow({
    context,
    shape: body,
    color: C.brown,
    center: { x: 66, y: 70 },
    radius: 22,
    alpha: 0.25,
  })
  outline({ context, shape: body, random })
  inkLine({
    context,
    points: polygon([
      [39, 45],
      [43, 44],
      [45, 52],
      [47, 45],
      [53, 44],
      [55, 49],
      [57, 45],
      [61, 45],
    ]),
    color: C.sepia,
    width: 0.8,
    alpha: 0.4,
    random,
  })
  inkLine({
    context,
    points: polygon([
      [50, 36],
      [50, 42],
    ]),
    color: C.sepia,
    width: 1.2,
    alpha: 0.7,
    random,
  })
  const flame = wash({
    context,
    shape: polygon([
      [50, 13],
      [55, 23],
      [56, 30],
      [52, 36],
      [48, 36],
      [44, 30],
      [45, 23],
    ]),
    colors: [C.gold, C.flame],
    random,
    layers: 18,
    alpha: 0.1,
  })
  glow({
    context,
    shape: flame,
    color: C.ivory,
    center: { x: 50, y: 30 },
    radius: 6,
    alpha: 0.8,
  })
  nested({ context, x: 29, y: 66.5, scale: 0.42, paint: paintHolly, random })
}

export const paintEnvelope: Painter = (context, random) => {
  const sheet = polygon([
    [10, 30],
    [90, 30],
    [90, 78],
    [10, 78],
  ])
  const inner = polygon([
    [15, 35],
    [85, 35],
    [85, 73],
    [15, 73],
  ])
  const base = wash({ context, shape: sheet, colors: [C.ivory, C.cream], random })
  glow({
    context,
    shape: base,
    color: C.brown,
    center: { x: 92, y: 80 },
    radius: 40,
    alpha: 0.18,
  })
  withClip({
    context,
    shapes: [sheet, inner],
    draw: () => {
      for (let x = -10; x < 120; x += 7) {
        const color = Math.round(x / 7) % 2 === 0 ? C.red : C.spruce
        wash({
          context,
          shape: polygon([
            [x, 26],
            [x + 4, 26],
            [x - 46, 82],
            [x - 50, 82],
          ]),
          colors: [color],
          random,
          layers: 8,
          alpha: 0.13,
          spread: 0.3,
        })
      }
    },
  })
  inkLine({
    context,
    points: polygon([
      [10, 30],
      [50, 56],
      [90, 30],
    ]),
    color: C.sepia,
    width: 0.8,
    alpha: 0.4,
    random,
  })
  const stamp = wash({
    context,
    shape: polygon([
      [68, 37],
      [81, 37],
      [81, 50],
      [68, 50],
    ]),
    colors: [C.pink, C.pinkDeep],
    random,
    layers: 16,
    alpha: 0.09,
  })
  wash({
    context,
    shape: polygon([
      [74.5, 39],
      [78.5, 47],
      [70.5, 47],
    ]),
    colors: [C.holly],
    random,
    layers: 10,
    alpha: 0.15,
    spread: 0.4,
  })
  outline({ context, shape: stamp, random })
  for (const y of [40, 44, 48]) {
    inkLine({
      context,
      points: Array.from({ length: 6 }, (_point, index) => ({
        x: 50 + index * 3,
        y: y + Math.sin(index) * 0.8,
      })),
      color: C.sepia,
      width: 0.6,
      alpha: 0.35,
      random,
    })
  }
  wash({
    context,
    shape: polygon([
      [10, 52],
      [90, 52],
      [90, 58],
      [10, 58],
    ]),
    colors: [C.red, C.redDeep],
    random,
    layers: 20,
  })
  outline({ context, shape: base, random })
  nested({ context, x: 27.5, y: 30, scale: 0.45, paint: paintBow, random })
}

export const MOTIF_PAINTERS = {
  bauble: paintBauble,
  holly: paintHolly,
  bow: paintBow,
  tree: paintTree,
  gift: paintGift,
  star: paintStar,
  'candy-cane': paintCandyCane,
  candle: paintCandle,
  envelope: paintEnvelope,
} as const satisfies Record<string, Painter>

export type PaintedMotif = keyof typeof MOTIF_PAINTERS
