import type { StickerImage } from '~/sticker/render-sticker'

const PNG_TYPE = 'image/png'

export const STICKER_FILE_NAME = 'finishline-sticker.png'

export type StickerFile = { image: StickerImage; name: string }

const CAN_COPY_IMAGES = 'clipboard' in navigator && 'ClipboardItem' in window

function canShare(files: File[]) {
  return 'canShare' in navigator && navigator.canShare({ files })
}

export function canShareFiles(count: number) {
  return canShare(
    Array.from(
      { length: count },
      () => new File([], STICKER_FILE_NAME, { type: PNG_TYPE }),
    ),
  )
}

function pngBlob(image: StickerImage) {
  const base64 = image.url.slice(image.url.indexOf(',') + 1)
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
  return new Blob([bytes], { type: PNG_TYPE })
}

export async function copySticker(image: StickerImage) {
  if (!CAN_COPY_IMAGES) {
    throw new Error("This browser can't copy images. Use Share or Download instead.")
  }
  await navigator.clipboard.write([new ClipboardItem({ [PNG_TYPE]: pngBlob(image) })])
}

function downloadStickers(stickers: StickerFile[]) {
  for (const { image, name } of stickers) {
    const link = document.createElement('a')
    link.href = image.url
    link.download = name
    link.click()
  }
}

export async function sendStickers(stickers: StickerFile[]) {
  const files = stickers.map(
    ({ image, name }) => new File([pngBlob(image)], name, { type: PNG_TYPE }),
  )
  if (!canShare(files)) {
    downloadStickers(stickers)
    return
  }
  try {
    await navigator.share({ files })
  } catch (error) {
    const isCancelled = error instanceof DOMException && error.name === 'AbortError'
    if (!isCancelled) throw error
  }
}
