import softDigitsUrl from '~/assets/fonts/fraunces-soft-digits.woff2'
import softItalicUrl from '~/assets/fonts/fraunces-soft-italic.woff2'
import boldUrl from '~/assets/fonts/inter-display-bold.woff2'
import extraBoldUrl from '~/assets/fonts/inter-display-extrabold.woff2'
import mediumUrl from '~/assets/fonts/inter-display-medium.woff2'
import semiBoldUrl from '~/assets/fonts/inter-display-semibold.woff2'

export const STICKER_FONT_FAMILY = 'Inter Display'

export const SERIF_FONT_FAMILY = 'Fraunces Soft'

type FontFile = { family: string; url: string; weight: string; style?: 'italic' }

const STICKER_FONT_FILES: FontFile[] = [
  { family: STICKER_FONT_FAMILY, url: mediumUrl, weight: '500' },
  { family: STICKER_FONT_FAMILY, url: semiBoldUrl, weight: '600' },
  { family: STICKER_FONT_FAMILY, url: boldUrl, weight: '700' },
  { family: STICKER_FONT_FAMILY, url: extraBoldUrl, weight: '800' },
]

const SERIF_FONT_FILES: FontFile[] = [
  { family: SERIF_FONT_FAMILY, url: softDigitsUrl, weight: '500' },
  { family: SERIF_FONT_FAMILY, url: softItalicUrl, weight: '400', style: 'italic' },
]

async function loadFonts(files: FontFile[]) {
  const results = await Promise.allSettled(
    files.map(({ family, url, weight, style }) =>
      new FontFace(family, `url(${url})`, { weight, style }).load(),
    ),
  )
  for (const result of results) {
    if (result.status === 'fulfilled') document.fonts.add(result.value)
    else console.warn('Sticker font failed to load', result.reason)
  }
}

export const STICKER_FONTS_READY = loadFonts(STICKER_FONT_FILES)

let serifFontsReady: Promise<void> | null = null

export function loadSerifFonts() {
  serifFontsReady ??= loadFonts(SERIF_FONT_FILES)
  return serifFontsReady
}
