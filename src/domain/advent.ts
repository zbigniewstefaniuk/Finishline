export const ADVENT_COUNTS = ['day', 'countdown'] as const

export type AdventCount = (typeof ADVENT_COUNTS)[number]

export const ADVENT_DATE_STYLES = ['day', 'short', 'long', 'number'] as const

export type AdventDateStyle = (typeof ADVENT_DATE_STYLES)[number]

export const PLAN_RANGES = ['week', 'rest-of-advent'] as const

export type PlanRange = (typeof PLAN_RANGES)[number]

export type AdventSpecialDay = 'st-nicholas' | 'christmas-eve' | 'christmas'

export type AdventWording = {
  count: AdventCount
  showsTitle: boolean
  dateStyle: AdventDateStyle
}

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
const WEEK_LENGTH = 7
const FILE_NAME_PREFIX = 'finishline'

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

export function plannedDates({ start, range }: { start: Date; range: PlanRange }) {
  const firstDay = adventDay(start)
  if (firstDay === null) return []
  const lastDay =
    range === 'week'
      ? Math.min(firstDay + WEEK_LENGTH - 1, ADVENT_LAST_DAY)
      : ADVENT_LAST_DAY
  return Array.from(
    { length: lastDay - firstDay + 1 },
    (_, offset) => new Date(start.getFullYear(), DECEMBER, firstDay + offset),
  )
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

export function specialDayOf(date: Date): AdventSpecialDay | null {
  if (date.getMonth() !== DECEMBER) return null
  return SPECIAL_DAYS.get(date.getDate()) ?? null
}

export function datedTitle({
  date,
  dateStyle,
}: {
  date: Date
  dateStyle: AdventDateStyle
}) {
  const day = date.getDate()
  const paddedDay = String(day).padStart(DAY_LABEL_DIGITS, '0')
  switch (dateStyle) {
    case 'day': {
      return adventDay(date) === null ? WEEKDAY.format(date) : `${WORDS.day} ${paddedDay}`
    }
    case 'short': {
      return `${SHORT_MONTH.format(date)} ${paddedDay}`
    }
    case 'long': {
      return `${day} ${MONTH.format(date)}`
    }
    case 'number': {
      return ''
    }
  }
}

function titleOf({
  count,
  dateStyle,
  date,
}: Omit<AdventWording, 'showsTitle'> & { date: Date }) {
  const special = specialDayOf(date)
  if (special === 'christmas') return WORDS.special.christmas
  if (count === 'countdown') return WORDS.countdown
  if (special) return WORDS.special[special]
  return datedTitle({ date, dateStyle })
}

export function adventTitle({ showsTitle, ...wording }: AdventWording & { date: Date }) {
  return showsTitle ? titleOf(wording) : ''
}

function heroOf({ count, date }: { count: AdventCount; date: Date }) {
  const isCountdown = count === 'countdown' && specialDayOf(date) !== 'christmas'
  if (!isCountdown) return { number: String(date.getDate()), caption: MONTH.format(date) }
  const days = daysToChristmas(date)
  return { number: String(days), caption: days === 1 ? WORDS.oneDay : WORDS.manyDays }
}

export function adventCopy(wording: AdventWording & { date: Date }): AdventCopy {
  const title = adventTitle(wording)
  return {
    kicker: title,
    ...heroOf(wording),
    dayLabel: title,
    footer: title,
    special: specialDayOf(wording.date),
  }
}

export function stickerFileName(date: Date) {
  const slug = datedTitle({ date, dateStyle: 'short' }).toLowerCase().replace(' ', '-')
  return `${FILE_NAME_PREFIX}-${slug}.png`
}
