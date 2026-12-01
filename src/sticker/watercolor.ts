export type Point = { x: number; y: number }

export type Random = () => number

const WASH = {
  baseDepth: 2,
  baseVariance: 0.035,
  segment: 5,
  layerDepth: 1,
  layerVariance: 0.08,
  jitter: 0.6,
  layers: 26,
  alpha: 0.055,
} as const

const GRAIN = { threshold: 0.93, strength: 1100, maxAlpha: 140 } as const

const INK_WOBBLE = 0.012

const PAINT_CACHE_SIZE = 48

const FULL_TURN = Math.PI * 2

const MULBERRY = {
  increment: 0x6d_2b_79_f5,
  mixer: 61,
  range: 2 ** 32,
  shifts: [15, 7, 14],
} as const

export function seededRandom(seed: number): Random {
  const [first, second, third] = MULBERRY.shifts
  let state = seed
  return () => {
    state = (state + MULBERRY.increment) | 0
    let mixed = Math.imul(state ^ (state >>> first), 1 | state)
    mixed =
      (mixed + Math.imul(mixed ^ (mixed >>> second), MULBERRY.mixer | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> third)) >>> 0) / MULBERRY.range
  }
}

function gaussian(random: Random) {
  const u = random() || Number.EPSILON
  const v = random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(FULL_TURN * v)
}

export function polygon(pairs: readonly (readonly [number, number])[]): Point[] {
  return pairs.map(([x, y]) => ({ x, y }))
}

export function ellipse({
  cx,
  cy,
  rx,
  ry = rx,
  count = 20,
}: {
  cx: number
  cy: number
  rx: number
  ry?: number
  count?: number
}): Point[] {
  return Array.from({ length: count }, (_point, index) => {
    const angle = (index / count) * FULL_TURN
    return { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry }
  })
}

export function transformed({
  shape,
  dx = 0,
  dy = 0,
  scale = 1,
  angle = 0,
  mirror = false,
}: {
  shape: Point[]
  dx?: number
  dy?: number
  scale?: number
  angle?: number
  mirror?: boolean
}): Point[] {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return shape.map(({ x, y }) => {
    const sx = (mirror ? -x : x) * scale
    const sy = y * scale
    return { x: sx * cos - sy * sin + dx, y: sx * sin + sy * cos + dy }
  })
}

function deform({
  points,
  depth,
  variance,
  random,
  isClosed = true,
}: {
  points: Point[]
  depth: number
  variance: number
  random: Random
  isClosed?: boolean
}) {
  let current = points
  for (let pass = 0; pass < depth; pass += 1) {
    current = current.flatMap((point, index) => {
      const isLast = index === current.length - 1
      if (isLast && !isClosed) return [point]
      const next = current[(index + 1) % current.length] ?? point
      const length = Math.hypot(next.x - point.x, next.y - point.y) || 1
      const normal = { x: -(next.y - point.y) / length, y: (next.x - point.x) / length }
      const offset = gaussian(random) * length * variance
      const middle = {
        x: (point.x + next.x) / 2 + normal.x * offset,
        y: (point.y + next.y) / 2 + normal.y * offset,
      }
      return [point, middle]
    })
  }
  return current
}

function densify({ points, segment }: { points: Point[]; segment: number }) {
  return points.flatMap((point, index) => {
    const next = points[(index + 1) % points.length] ?? point
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(next.x - point.x, next.y - point.y) / segment),
    )
    return Array.from({ length: steps }, (_step, step) => ({
      x: point.x + ((next.x - point.x) * step) / steps,
      y: point.y + ((next.y - point.y) * step) / steps,
    }))
  })
}

function trace({
  context,
  points,
  isClosed = true,
}: {
  context: CanvasRenderingContext2D
  points: Point[]
  isClosed?: boolean
}) {
  context.beginPath()
  for (const [index, point] of points.entries()) {
    if (index === 0) context.moveTo(point.x, point.y)
    else context.lineTo(point.x, point.y)
  }
  if (isClosed) context.closePath()
}

export function wash({
  context,
  shape,
  colors,
  random,
  layers = WASH.layers,
  alpha = WASH.alpha,
  spread = 1,
}: {
  context: CanvasRenderingContext2D
  shape: Point[]
  colors: readonly string[]
  random: Random
  layers?: number
  alpha?: number
  spread?: number
}) {
  const base = densify({
    points: deform({
      points: shape,
      depth: WASH.baseDepth,
      variance: WASH.baseVariance * spread,
      random,
    }),
    segment: WASH.segment,
  })
  context.save()
  context.globalAlpha = alpha
  for (let layer = 0; layer < layers; layer += 1) {
    context.fillStyle = colors[layer % colors.length] ?? '#000000'
    const shift = { x: gaussian(random) * WASH.jitter, y: gaussian(random) * WASH.jitter }
    const points = deform({
      points: base,
      depth: WASH.layerDepth,
      variance: WASH.layerVariance * spread,
      random,
    }).map(({ x, y }) => ({ x: x + shift.x, y: y + shift.y }))
    trace({ context, points })
    context.fill()
  }
  context.restore()
  return base
}

export function rim({
  context,
  shape,
  color,
  width,
  alpha,
}: {
  context: CanvasRenderingContext2D
  shape: Point[]
  color: string
  width: number
  alpha: number
}) {
  context.save()
  context.globalAlpha = alpha
  context.strokeStyle = color
  context.lineWidth = width
  context.lineJoin = 'round'
  trace({ context, points: shape })
  context.stroke()
  context.restore()
}

export function glow({
  context,
  shape,
  color,
  center,
  radius,
  alpha,
}: {
  context: CanvasRenderingContext2D
  shape: Point[]
  color: string
  center: Point
  radius: number
  alpha: number
}) {
  const gradient = context.createRadialGradient(
    center.x,
    center.y,
    0,
    center.x,
    center.y,
    radius,
  )
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.save()
  trace({ context, points: shape })
  context.clip()
  context.globalAlpha = alpha
  context.fillStyle = gradient
  context.fillRect(center.x - radius, center.y - radius, radius * 2, radius * 2)
  context.restore()
}

export function inkLine({
  context,
  points,
  color,
  width,
  alpha,
  random,
  isClosed = false,
}: {
  context: CanvasRenderingContext2D
  points: Point[]
  color: string
  width: number
  alpha: number
  random: Random
  isClosed?: boolean
}) {
  const wobbly = deform({ points, depth: 2, variance: INK_WOBBLE, random, isClosed })
  context.save()
  context.globalAlpha = alpha
  context.strokeStyle = color
  context.lineWidth = width
  context.lineCap = 'round'
  context.lineJoin = 'round'
  trace({ context, points: wobbly, isClosed })
  context.stroke()
  context.restore()
}

export function withClip({
  context,
  shapes,
  draw,
}: {
  context: CanvasRenderingContext2D
  shapes: Point[][]
  draw: () => void
}) {
  context.save()
  context.beginPath()
  for (const shape of shapes) {
    for (const [index, point] of shape.entries()) {
      if (index === 0) context.moveTo(point.x, point.y)
      else context.lineTo(point.x, point.y)
    }
    context.closePath()
  }
  context.clip('evenodd')
  draw()
  context.restore()
}

export function dabs({
  context,
  points,
  radius,
  color,
  alpha,
}: {
  context: CanvasRenderingContext2D
  points: Point[]
  radius: number
  color: string
  alpha: number
}) {
  context.save()
  context.globalAlpha = alpha
  context.fillStyle = color
  for (const point of points) {
    context.beginPath()
    context.arc(point.x, point.y, radius, 0, FULL_TURN)
    context.fill()
  }
  context.restore()
}

function grain({ canvas, random }: { canvas: HTMLCanvasElement; random: Random }) {
  const context = canvas.getContext('2d')
  if (!context) return
  const speckles = context.createImageData(canvas.width, canvas.height)
  for (let index = 3; index < speckles.data.length; index += 4) {
    const noise = random()
    if (noise > GRAIN.threshold) {
      speckles.data[index] = Math.min(
        GRAIN.maxAlpha,
        (noise - GRAIN.threshold) * GRAIN.strength,
      )
    }
  }
  const layer = document.createElement('canvas')
  layer.width = canvas.width
  layer.height = canvas.height
  layer.getContext('2d')?.putImageData(speckles, 0, 0)
  context.save()
  context.globalCompositeOperation = 'destination-out'
  context.drawImage(layer, 0, 0)
  context.restore()
}

const paintCache = new Map<string, HTMLCanvasElement>()

export function paintedLayer({
  key,
  width,
  height,
  scale,
  seed,
  paint,
}: {
  key: string
  width: number
  height: number
  scale: number
  seed: number
  paint: (context: CanvasRenderingContext2D, random: Random) => void
}) {
  const cacheKey = `${key}@${width}x${height}x${scale}`
  const cached = paintCache.get(cacheKey)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(height * scale)
  const context = canvas.getContext('2d')
  if (!context) return canvas
  context.scale(scale, scale)
  const random = seededRandom(seed)
  paint(context, random)
  grain({ canvas, random })
  paintCache.set(cacheKey, canvas)
  const oldest = paintCache.keys().next().value
  if (paintCache.size > PAINT_CACHE_SIZE && oldest !== undefined)
    paintCache.delete(oldest)
  return canvas
}
