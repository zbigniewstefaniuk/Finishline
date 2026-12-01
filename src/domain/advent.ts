export const ADVENT_COUNTS = ['day', 'countdown'] as const

export type AdventCount = (typeof ADVENT_COUNTS)[number]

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

const LOCALE = 'en-GB'
const MONTH = new Intl.DateTimeFormat(LOCALE, { month: 'long' })
const SHORT_MONTH = new Intl.DateTimeFormat(LOCALE, { month: 'short' })
const WEEKDAY = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' })

const WORDS = {
  countdown: 'Christmas in',
  day: 'Day',
  oneDay: 'day',
  manyDays: 'days',
  special: {
    'st-nicholas': 'St Nicholas',
    'christmas-eve': 'Christmas Eve',
    christmas: 'Christmas',
  },
} as const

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

export function adventCopy({
  count,
  date,
}: {
  count: AdventCount
  date: Date
}): AdventCopy {
  const day = date.getDate()
  const paddedDay = String(day).padStart(DAY_LABEL_DIGITS, '0')
  const shortMonth = SHORT_MONTH.format(date)
  const special = specialDayOf(date)
  const month = MONTH.format(date)
  if (special === 'christmas') {
    const kicker = WORDS.special.christmas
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
    const kicker = WORDS.countdown
    return {
      kicker,
      number: String(days),
      caption: days === 1 ? WORDS.oneDay : WORDS.manyDays,
      dayLabel: kicker,
      footer: kicker,
      special,
    }
  }
  const isAdvent = adventDay(date) !== null
  const dayName = isAdvent ? `${WORDS.day} ${paddedDay}` : WEEKDAY.format(date)
  const specialName = special ? WORDS.special[special] : null
  return {
    kicker: specialName ?? dayName,
    number: String(day),
    caption: month,
    dayLabel: specialName ?? `${shortMonth} ${paddedDay}`,
    footer: specialName ?? `${paddedDay} ${shortMonth} ${date.getFullYear()}`,
    special,
  }
}
