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
  ginger: '#B7773F',
  gingerDeep: '#8E5530',
  tabby: '#D39A62',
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

function arcPoints({
  cx,
  cy,
  r,
  from,
  to,
  count = 12,
}: {
  cx: number
  cy: number
  r: number
  from: number
  to: number
  count?: number
}) {
  return Array.from({ length: count + 1 }, (_point, index) => {
    const angle = from + ((to - from) * index) / count
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r }
  })
}

function wavy({
  from,
  to,
  waves,
  height,
}: {
  from: Point
  to: Point
  waves: number
  height: number
}) {
  const steps = waves * 4
  return Array.from({ length: steps + 1 }, (_point, index) => {
    const t = index / steps
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t + Math.sin(t * waves * HALF_TURN * 2) * height,
    }
  })
}

export const paintMug: Painter = (context, random) => {
  for (const x of [40, 52]) {
    inkLine({
      context,
      points: wavy({
        from: { x, y: 34 },
        to: { x: x + 2, y: 12 },
        waves: 1.5,
        height: 2.5,
      }),
      color: C.sepia,
      width: 1,
      alpha: 0.3,
      random,
    })
  }
  const handle = wash({
    context,
    shape: thickened({
      line: arcPoints({ cx: 70, cy: 60, r: 11, from: -HALF_TURN / 2, to: HALF_TURN / 2 }),
      half: 3.6,
    }),
    colors: [C.red, C.redDeep],
    random,
    layers: 18,
    alpha: 0.08,
  })
  outline({ context, shape: handle, random })
  const body = wash({
    context,
    shape: polygon([
      [27, 40],
      [71, 40],
      [68, 88],
      [30, 88],
    ]),
    colors: [C.red, C.redDeep],
    random,
  })
  glow({
    context,
    shape: body,
    color: C.burgundy,
    center: { x: 74, y: 80 },
    radius: 34,
    alpha: 0.5,
  })
  glow({
    context,
    shape: body,
    color: C.ivory,
    center: { x: 36, y: 56 },
    radius: 12,
    alpha: 0.45,
  })
  for (const y of [58, 76]) {
    dabs({
      context,
      points: Array.from({ length: 7 }, (_dot, index) => ({ x: 33 + index * 5.5, y })),
      radius: 1.3,
      color: C.ivory,
      alpha: 0.9,
    })
  }
  outline({ context, shape: body, random })
  const cocoa = wash({
    context,
    shape: ellipse({ cx: 49, cy: 41, rx: 21, ry: 4.5, count: 16 }),
    colors: [C.gingerDeep, C.brown],
    random,
    layers: 18,
    alpha: 0.1,
  })
  outline({ context, shape: cocoa, random, alpha: 0.3 })
  for (const { x, y } of [
    { x: 41, y: 39 },
    { x: 50, y: 37 },
    { x: 57, y: 40 },
  ]) {
    wash({
      context,
      shape: polygon([
        [x - 3, y - 2.5],
        [x + 3, y - 2.5],
        [x + 3, y + 2.5],
        [x - 3, y + 2.5],
      ]),
      colors: [C.ivory],
      random,
      layers: 12,
      alpha: 0.16,
      spread: 0.5,
    })
  }
}

export const paintLantern: Painter = (context, random) => {
  inkLine({
    context,
    points: ellipse({ cx: 50, cy: 12, rx: 4, count: 10 }),
    color: C.spruce,
    width: 1.6,
    alpha: 0.85,
    random,
    isClosed: true,
  })
  const halo = ellipse({ cx: 50, cy: 52, rx: 30 })
  glow({
    context,
    shape: halo,
    color: C.gold,
    center: { x: 50, y: 52 },
    radius: 30,
    alpha: 0.3,
  })
  const glass = wash({
    context,
    shape: polygon([
      [37, 32],
      [63, 32],
      [60, 72],
      [40, 72],
    ]),
    colors: [C.gold, C.ivory],
    random,
  })
  glow({
    context,
    shape: glass,
    color: C.ivory,
    center: { x: 50, y: 52 },
    radius: 16,
    alpha: 0.8,
  })
  const flame = wash({
    context,
    shape: polygon([
      [50, 42],
      [53, 50],
      [52, 56],
      [48, 56],
      [47, 50],
    ]),
    colors: [C.flame, C.gold],
    random,
    layers: 14,
    alpha: 0.14,
    spread: 0.5,
  })
  outline({ context, shape: flame, random, alpha: 0.25 })
  for (const bar of [
    [
      [37, 32],
      [40, 72],
    ],
    [
      [63, 32],
      [60, 72],
    ],
    [
      [50, 32],
      [50, 72],
    ],
  ] as const) {
    inkLine({
      context,
      points: polygon(bar),
      color: C.spruce,
      width: 2.2,
      alpha: 0.85,
      random,
    })
  }
  const roof = wash({
    context,
    shape: polygon([
      [41, 19],
      [59, 19],
      [69, 33],
      [31, 33],
    ]),
    colors: [C.spruce, C.holly],
    random,
  })
  outline({ context, shape: roof, random })
  const snow = wash({
    context,
    shape: polygon([
      [40, 17],
      [60, 17],
      [65, 23],
      [55, 25],
      [46, 22],
      [35, 24],
    ]),
    colors: [C.ivory],
    random,
    layers: 16,
    alpha: 0.12,
  })
  outline({ context, shape: snow, random, alpha: 0.25 })
  const base = wash({
    context,
    shape: polygon([
      [38, 71],
      [62, 71],
      [66, 80],
      [34, 80],
    ]),
    colors: [C.spruce, C.holly],
    random,
  })
  outline({ context, shape: base, random })
  nested({ context, x: 25, y: 51, scale: 0.5, paint: paintBow, random })
}

export const paintGingerbreadHouse: Painter = (context, random) => {
  const chimney = wash({
    context,
    shape: polygon([
      [61, 24],
      [69, 24],
      [69, 40],
      [61, 40],
    ]),
    colors: [C.redDeep, C.red],
    random,
    layers: 16,
    alpha: 0.1,
  })
  outline({ context, shape: chimney, random })
  const walls = wash({
    context,
    shape: polygon([
      [27, 52],
      [73, 52],
      [73, 91],
      [27, 91],
    ]),
    colors: [C.ginger, C.gingerDeep],
    random,
  })
  glow({
    context,
    shape: walls,
    color: C.gingerDeep,
    center: { x: 78, y: 88 },
    radius: 36,
    alpha: 0.5,
  })
  for (const window of [
    [
      [32, 60],
      [41, 60],
      [41, 69],
      [32, 69],
    ],
    [
      [59, 60],
      [68, 60],
      [68, 69],
      [59, 69],
    ],
  ] as const) {
    const pane = wash({
      context,
      shape: polygon(window),
      colors: [C.gold, C.ivory],
      random,
      layers: 14,
      alpha: 0.14,
      spread: 0.5,
    })
    inkLine({
      context,
      points: pane,
      color: C.ivory,
      width: 1.6,
      alpha: 0.9,
      random,
      isClosed: true,
    })
  }
  const door = wash({
    context,
    shape: polygon([
      [44, 91],
      [44, 76],
      [50, 70],
      [56, 76],
      [56, 91],
    ]),
    colors: [C.redDeep, C.burgundy],
    random,
    layers: 18,
    alpha: 0.1,
  })
  outline({ context, shape: door, random })
  dabs({
    context,
    points: [
      { x: 31, y: 80 },
      { x: 37, y: 86 },
      { x: 64, y: 82 },
      { x: 69, y: 76 },
    ],
    radius: 1.8,
    color: C.red,
    alpha: 0.9,
  })
  dabs({
    context,
    points: [
      { x: 34, y: 76 },
      { x: 66, y: 87 },
    ],
    radius: 1.8,
    color: C.holly,
    alpha: 0.9,
  })
  outline({ context, shape: walls, random })
  const roof = wash({
    context,
    shape: polygon([
      [19, 55],
      [50, 23],
      [81, 55],
    ]),
    colors: [C.gingerDeep, C.brown],
    random,
  })
  outline({ context, shape: roof, random })
  for (const side of [
    { from: { x: 20, y: 54 }, to: { x: 50, y: 24 } },
    { from: { x: 50, y: 24 }, to: { x: 80, y: 54 } },
  ]) {
    inkLine({
      context,
      points: wavy({ ...side, waves: 5, height: 1.4 }),
      color: C.ivory,
      width: 3,
      alpha: 0.95,
      random,
    })
  }
  inkLine({
    context,
    points: wavy({ from: { x: 27, y: 53 }, to: { x: 73, y: 53 }, waves: 7, height: 1.2 }),
    color: C.ivory,
    width: 2.2,
    alpha: 0.9,
    random,
  })
}

const COOKIE_BODY = polygon([
  [44, 34],
  [56, 34],
  [57, 40],
  [74, 41],
  [77, 47],
  [73, 52],
  [59, 52],
  [60, 63],
  [70, 82],
  [67, 89],
  [60, 87],
  [50, 72],
  [40, 87],
  [33, 89],
  [30, 82],
  [40, 63],
  [41, 52],
  [27, 52],
  [23, 47],
  [26, 41],
  [43, 40],
])

export const paintGingerbreadMan: Painter = (context, random) => {
  const body = wash({
    context,
    shape: COOKIE_BODY,
    colors: [C.ginger, C.gingerDeep],
    random,
  })
  const head = wash({
    context,
    shape: ellipse({ cx: 50, cy: 25, rx: 12, count: 16 }),
    colors: [C.ginger, C.gingerDeep],
    random,
  })
  glow({
    context,
    shape: body,
    color: C.gingerDeep,
    center: { x: 66, y: 76 },
    radius: 30,
    alpha: 0.4,
  })
  outline({ context, shape: body, random })
  outline({ context, shape: head, random })
  for (const icing of [
    wavy({ from: { x: 71, y: 41 }, to: { x: 71, y: 52 }, waves: 2, height: 1.2 }),
    wavy({ from: { x: 29, y: 41 }, to: { x: 29, y: 52 }, waves: 2, height: 1.2 }),
    wavy({ from: { x: 63, y: 84 }, to: { x: 69, y: 80 }, waves: 2, height: 1 }),
    wavy({ from: { x: 31, y: 80 }, to: { x: 37, y: 84 }, waves: 2, height: 1 }),
    arcPoints({ cx: 50, cy: 26, r: 5, from: 0.3, to: HALF_TURN - 0.3, count: 6 }),
  ]) {
    inkLine({ context, points: icing, color: C.ivory, width: 1.8, alpha: 0.95, random })
  }
  dabs({
    context,
    points: [
      { x: 46, y: 22 },
      { x: 54, y: 22 },
    ],
    radius: 1.5,
    color: C.ivory,
    alpha: 0.95,
  })
  dabs({
    context,
    points: [
      { x: 50, y: 44 },
      { x: 50, y: 53 },
    ],
    radius: 2.2,
    color: C.red,
    alpha: 0.9,
  })
  dabs({ context, points: [{ x: 50, y: 62 }], radius: 2.2, color: C.holly, alpha: 0.9 })
}

export const paintMistletoe: Painter = (context, random) => {
  inkLine({
    context,
    points: polygon([
      [50, 38],
      [50, 22],
    ]),
    color: C.red,
    width: 2,
    alpha: 0.8,
    random,
  })
  const leaves = [
    { angle: 0.35, length: 34 },
    { angle: 0.85, length: 30 },
    { angle: HALF_TURN - 0.35, length: 34 },
    { angle: HALF_TURN - 0.85, length: 30 },
    { angle: HALF_TURN / 2, length: 26 },
  ]
  for (const [index, leaf] of leaves.entries()) {
    const shape = transformed({
      shape: ellipse({
        cx: leaf.length / 2,
        cy: 0,
        rx: leaf.length / 2,
        ry: leaf.length * 0.2,
        count: 14,
      }),
      dx: 50,
      dy: 40,
      angle: leaf.angle,
    })
    const base = wash({
      context,
      shape,
      colors: index % 2 === 0 ? [C.sage, C.holly] : [C.holly, C.sage],
      random,
    })
    rim({ context, shape: base, color: C.spruce, width: 1, alpha: 0.3 })
    inkLine({
      context,
      points: transformed({
        shape: [
          { x: 2, y: 0 },
          { x: leaf.length * 0.85, y: 0 },
        ],
        dx: 50,
        dy: 40,
        angle: leaf.angle,
      }),
      color: C.spruce,
      width: 0.9,
      alpha: 0.5,
      random,
    })
  }
  for (const { x, y } of [
    { x: 46, y: 44 },
    { x: 54, y: 45 },
    { x: 50, y: 50 },
    { x: 44, y: 51 },
    { x: 56, y: 52 },
  ]) {
    const pearl = wash({
      context,
      shape: ellipse({ cx: x, cy: y, rx: 3.6, count: 10 }),
      colors: [C.ivory],
      random,
      layers: 14,
      alpha: 0.16,
    })
    glow({
      context,
      shape: pearl,
      color: C.sage,
      center: { x: x + 1.5, y: y + 1.5 },
      radius: 4,
      alpha: 0.5,
    })
    outline({ context, shape: pearl, random, alpha: 0.3 })
  }
  nested({ context, x: 27.5, y: 1, scale: 0.45, paint: paintBow, random })
}

export const paintSleigh: Painter = (context, random) => {
  const runner = wash({
    context,
    shape: thickened({
      line: [
        { x: 12, y: 80 },
        { x: 46, y: 80 },
        { x: 78, y: 80 },
        ...arcPoints({
          cx: 82,
          cy: 72,
          r: 8,
          from: HALF_TURN / 2,
          to: -HALF_TURN / 2,
          count: 8,
        }),
      ],
      half: 1.8,
    }),
    colors: [C.brown, C.gingerDeep],
    random,
    layers: 16,
    alpha: 0.1,
  })
  outline({ context, shape: runner, random, alpha: 0.3 })
  for (const x of [28, 62]) {
    inkLine({
      context,
      points: polygon([
        [x, 68],
        [x, 80],
      ]),
      color: C.brown,
      width: 2.2,
      alpha: 0.85,
      random,
    })
  }
  const green = wash({
    context,
    shape: polygon([
      [24, 30],
      [44, 30],
      [44, 52],
      [24, 52],
    ]),
    colors: [C.holly, C.spruce],
    random,
  })
  wash({
    context,
    shape: polygon([
      [32, 30],
      [36, 30],
      [36, 52],
      [32, 52],
    ]),
    colors: [C.ivory],
    random,
    layers: 12,
    alpha: 0.15,
    spread: 0.5,
  })
  outline({ context, shape: green, random })
  const pink = wash({
    context,
    shape: polygon([
      [43, 22],
      [66, 22],
      [66, 52],
      [43, 52],
    ]),
    colors: [C.pink, C.pinkDeep],
    random,
  })
  wash({
    context,
    shape: polygon([
      [52.5, 22],
      [56.5, 22],
      [56.5, 52],
      [52.5, 52],
    ]),
    colors: [C.red],
    random,
    layers: 12,
    alpha: 0.15,
    spread: 0.5,
  })
  outline({ context, shape: pink, random })
  nested({ context, x: 43, y: 4, scale: 0.28, paint: paintBow, random })
  const body = wash({
    context,
    shape: polygon([
      [16, 48],
      [70, 48],
      [76, 40],
      [84, 40],
      [86, 47],
      [80, 58],
      [72, 69],
      [22, 69],
      [16, 60],
    ]),
    colors: [C.red, C.redDeep],
    random,
  })
  glow({
    context,
    shape: body,
    color: C.burgundy,
    center: { x: 76, y: 66 },
    radius: 30,
    alpha: 0.5,
  })
  inkLine({
    context,
    points: wavy({ from: { x: 20, y: 56 }, to: { x: 70, y: 56 }, waves: 5, height: 1.5 }),
    color: C.gold,
    width: 1.6,
    alpha: 0.85,
    random,
  })
  outline({ context, shape: body, random })
}

export const paintSpruce: Painter = (context, random) => {
  const stem = [
    { x: 14, y: 86 },
    { x: 38, y: 62 },
    { x: 62, y: 38 },
    { x: 86, y: 14 },
  ]
  inkLine({ context, points: stem, color: C.brown, width: 2, alpha: 0.8, random })
  const needles = 22
  for (let index = 1; index < needles; index += 1) {
    const t = index / needles
    const base = { x: 14 + 72 * t, y: 86 - 72 * t }
    const length = 14 - 6 * t
    for (const side of [-1, 1]) {
      const angle = -HALF_TURN / 4 + side * 0.95
      inkLine({
        context,
        points: [
          base,
          { x: base.x + Math.cos(angle) * length, y: base.y + Math.sin(angle) * length },
        ],
        color: index % 2 === 0 ? C.spruce : C.holly,
        width: 2.2,
        alpha: 0.75,
        random,
      })
    }
  }
  berry({ context, x: 38, y: 70, r: 4.5, random })
  berry({ context, x: 45, y: 74, r: 4.5, random })
  berry({ context, x: 40, y: 78, r: 4.5, random })
}

export const paintSleepyCat: Painter = (context, random) => {
  const tail = wash({
    context,
    shape: thickened({
      line: arcPoints({
        cx: 52,
        cy: 66,
        r: 26,
        from: 0.2,
        to: HALF_TURN * 0.85,
        count: 12,
      }),
      half: 4.2,
    }),
    colors: [C.tabby, C.ginger],
    random,
    layers: 18,
    alpha: 0.08,
  })
  const body = wash({
    context,
    shape: ellipse({ cx: 56, cy: 66, rx: 29, ry: 18 }),
    colors: [C.tabby, C.ginger],
    random,
  })
  glow({
    context,
    shape: body,
    color: C.gingerDeep,
    center: { x: 70, y: 80 },
    radius: 28,
    alpha: 0.45,
  })
  for (const x of [52, 60, 68]) {
    inkLine({
      context,
      points: arcPoints({
        cx: x,
        cy: 70,
        r: 10,
        from: -HALF_TURN * 0.75,
        to: -HALF_TURN * 0.45,
        count: 4,
      }),
      color: C.gingerDeep,
      width: 1.6,
      alpha: 0.55,
      random,
    })
  }
  outline({ context, shape: body, random })
  outline({ context, shape: tail, random, alpha: 0.3 })
  for (const ear of [
    [
      [22, 52],
      [24, 40],
      [31, 48],
    ],
    [
      [34, 47],
      [40, 38],
      [42, 49],
    ],
  ] as const) {
    const shape = wash({
      context,
      shape: polygon(ear),
      colors: [C.tabby, C.ginger],
      random,
      layers: 14,
      alpha: 0.1,
    })
    outline({ context, shape, random })
  }
  const head = wash({
    context,
    shape: ellipse({ cx: 33, cy: 60, rx: 14, ry: 12, count: 16 }),
    colors: [C.tabby, C.ginger],
    random,
  })
  glow({
    context,
    shape: head,
    color: C.ivory,
    center: { x: 30, y: 64 },
    radius: 8,
    alpha: 0.45,
  })
  outline({ context, shape: head, random })
  for (const cx of [28, 38]) {
    inkLine({
      context,
      points: arcPoints({ cx, cy: 58, r: 3, from: 0.3, to: HALF_TURN - 0.3, count: 5 }),
      color: C.sepia,
      width: 1,
      alpha: 0.75,
      random,
    })
  }
  dabs({
    context,
    points: [{ x: 33, y: 63 }],
    radius: 1.4,
    color: C.pinkDeep,
    alpha: 0.9,
  })
  const hat = wash({
    context,
    shape: polygon([
      [20, 47],
      [44, 43],
      [36, 30],
      [20, 22],
      [10, 18],
    ]),
    colors: [C.red, C.redDeep],
    random,
  })
  outline({ context, shape: hat, random })
  const trim = wash({
    context,
    shape: polygon([
      [18, 44],
      [45, 40],
      [46, 46],
      [19, 50],
    ]),
    colors: [C.ivory],
    random,
    layers: 16,
    alpha: 0.14,
  })
  outline({ context, shape: trim, random, alpha: 0.3 })
  const pompom = wash({
    context,
    shape: ellipse({ cx: 9, cy: 18, rx: 4.5, count: 10 }),
    colors: [C.ivory],
    random,
    layers: 14,
    alpha: 0.16,
  })
  outline({ context, shape: pompom, random, alpha: 0.3 })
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
  mug: paintMug,
  lantern: paintLantern,
  'gingerbread-house': paintGingerbreadHouse,
  'gingerbread-man': paintGingerbreadMan,
  mistletoe: paintMistletoe,
  sleigh: paintSleigh,
  spruce: paintSpruce,
  'sleepy-cat': paintSleepyCat,
} as const satisfies Record<string, Painter>

export type PaintedMotif = keyof typeof MOTIF_PAINTERS
