export const ADVENT_COUNTS = ['day', 'countdown'] as const

export type AdventCount = (typeof ADVENT_COUNTS)[number]

export const STICKER_LANGUAGES = ['pl', 'en'] as const

export type StickerLanguage = (typeof STICKER_LANGUAGES)[number]

export type AdventSpecialDay = 'st-nicholas' | 'christmas-eve' | 'christmas'

export type AdventCopy = {
  kicker: string
  number: string
  caption: string
  dayLabel: string
  footer: string
  special: AdventSpecialDay | null
}

const DECEMBER = 11
const CHRISTMAS_DAY = 25
const ADVENT_LAST_DAY = 24
const DAY_MS = 86_400_000
const DAY_LABEL_DIGITS = 2

const SPECIAL_DAYS = new Map<number, AdventSpecialDay>([
  [6, 'st-nicholas'],
  [24, 'christmas-eve'],
  [25, 'christmas'],
])

const WORDS = {
  pl: {
    locale: 'pl',
    advent: 'Adwent',
    countdown: 'Do Świąt',
    day: 'Dzień',
    oneDay: 'dzień',
    manyDays: 'dni',
    special: {
      'st-nicholas': 'Mikołajki',
      'christmas-eve': 'Wigilia',
      christmas: 'Boże Narodzenie',
    },
  },
  en: {
    locale: 'en-GB',
    advent: 'Advent',
    countdown: 'Christmas in',
    day: 'Day',
    oneDay: 'day',
    manyDays: 'days',
    special: {
      'st-nicholas': 'St Nicholas',
      'christmas-eve': 'Christmas Eve',
      christmas: 'Christmas',
    },
  },
} as const satisfies Record<
  StickerLanguage,
  {
    locale: string
    advent: string
    countdown: string
    day: string
    oneDay: string
    manyDays: string
    special: Record<AdventSpecialDay, string>
  }
>

export function adventDay(date: Date) {
  const isAdvent = date.getMonth() === DECEMBER && date.getDate() <= ADVENT_LAST_DAY
  return isAdvent ? date.getDate() : null
}

function christmasOf(year: number) {
  return new Date(year, DECEMBER, CHRISTMAS_DAY)
}

export function daysToChristmas(date: Date) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const thisChristmas = christmasOf(day.getFullYear())
  const christmas =
    day > thisChristmas ? christmasOf(day.getFullYear() + 1) : thisChristmas
  return Math.round((christmas.getTime() - day.getTime()) / DAY_MS)
}

function specialDayOf(date: Date): AdventSpecialDay | null {
  if (date.getMonth() !== DECEMBER) return null
  return SPECIAL_DAYS.get(date.getDate()) ?? null
}

function monthOf({ date, locale }: { date: Date; locale: string }) {
  const parts = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' })
  return parts.formatToParts(date).find((part) => part.type === 'month')?.value ?? ''
}

function weekdayOf({ date, locale }: { date: Date; locale: string }) {
  return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date)
}

export function adventCopy({
  count,
  date,
  language,
}: {
  count: AdventCount
  date: Date
  language: StickerLanguage
}): AdventCopy {
  const words = WORDS[language]
  const day = date.getDate()
  const special = specialDayOf(date)
  const dayLabel = `${words.day} ${String(day).padStart(DAY_LABEL_DIGITS, '0')}`
  const month = monthOf({ date, locale: words.locale })
  if (special === 'christmas') {
    const kicker = words.special.christmas
    return {
      kicker,
      number: String(day),
      caption: month,
      dayLabel: kicker,
      footer: kicker,
      special,
    }
  }
  if (count === 'countdown') {
    const days = daysToChristmas(date)
    const kicker = words.countdown
    const caption = days === 1 ? words.oneDay : words.manyDays
    return {
      kicker,
      number: String(days),
      caption,
      dayLabel: kicker,
      footer: kicker,
      special,
    }
  }
  const isAdvent = adventDay(date) !== null
  const kicker = special
    ? words.special[special]
    : isAdvent
      ? words.advent
      : weekdayOf({ date, locale: words.locale })
  const isPlainAdventDay = isAdvent && special === null
  return {
    kicker,
    number: String(day),
    caption: month,
    dayLabel: isPlainAdventDay ? dayLabel : kicker,
    footer: isPlainAdventDay ? `${words.advent} ${date.getFullYear()}` : kicker,
    special,
  }
}
