import { MOTIF_BOX, type Painter } from './watercolor-motifs'

const ILLUSTRATION_URLS = import.meta.glob<string>(
  '../assets/illustrations/*.{png,webp}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)

function nameOf(path: string) {
  const file = path.split('/').at(-1) ?? path
  return file.replace(/\.\w+$/, '')
}

export const ILLUSTRATION_NAMES = Object.keys(ILLUSTRATION_URLS).map(nameOf).sort()

const images = new Map<string, HTMLImageElement>()

let illustrationsReady: Promise<void> | null = null

async function loadImage({ path, url }: { path: string; url: string }) {
  const image = new Image()
  image.src = url
  await image.decode()
  images.set(nameOf(path), image)
}

export function loadIllustrations() {
  illustrationsReady ??= Promise.allSettled(
    Object.entries(ILLUSTRATION_URLS).map(([path, url]) => loadImage({ path, url })),
  ).then((results) => {
    for (const result of results) {
      if (result.status === 'rejected')
        console.warn('Illustration failed to load', result.reason)
    }
  })
  return illustrationsReady
}

export function illustrationPainter(name: string): Painter | null {
  const image = images.get(name)
  if (!image) return null
  return (context) => {
    const scale = MOTIF_BOX / Math.max(image.naturalWidth, image.naturalHeight)
    const width = image.naturalWidth * scale
    const height = image.naturalHeight * scale
    context.drawImage(
      image,
      (MOTIF_BOX - width) / 2,
      (MOTIF_BOX - height) / 2,
      width,
      height,
    )
  }
}
