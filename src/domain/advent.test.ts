import { describe, expect, it } from 'vitest'
import {
  ADVENT_COUNTS,
  ADVENT_DATE_STYLES,
  adventCopy,
  adventDay,
  daysToChristmas,
  plannedDates,
  stickerFileName,
  type AdventWording,
} from './advent'

describe('adventDay', () => {
  it('counts 1 to 24 December', () => {
    expect(adventDay(new Date(2026, 11, 1))).toBe(1)
    expect(adventDay(new Date(2026, 11, 24))).toBe(24)
  })

  it('is null outside Advent', () => {
    expect(adventDay(new Date(2026, 10, 30))).toBeNull()
    expect(adventDay(new Date(2026, 11, 25))).toBeNull()
  })
})

describe('daysToChristmas', () => {
  it('counts whole days to 25 December, ignoring the time of day', () => {
    expect(daysToChristmas(new Date(2026, 11, 7, 18, 30))).toBe(18)
    expect(daysToChristmas(new Date(2026, 11, 24))).toBe(1)
    expect(daysToChristmas(new Date(2026, 9, 20))).toBe(66)
  })

  it('counts to next year once Christmas has passed', () => {
    expect(daysToChristmas(new Date(2026, 11, 26))).toBe(364)
  })
})

describe('adventCopy', () => {
  const copyOf = ({ date, ...wording }: Partial<AdventWording> & { date: Date }) =>
    adventCopy({ count: 'day', showsTitle: true, dateStyle: 'day', ...wording, date })

  it('writes one title line on every layout', () => {
    expect(copyOf({ date: new Date(2026, 11, 4) })).toEqual({
      kicker: 'Day 04',
      number: '4',
      caption: 'December',
      dayLabel: 'Day 04',
      footer: 'Day 04',
      special: null,
    })
  })

  it('writes the date in the picked style', () => {
    const date = new Date(2026, 11, 4)
    const titles = ADVENT_DATE_STYLES.map(
      (dateStyle) => copyOf({ date, dateStyle }).kicker,
    )
    expect(titles).toEqual(['Day 04', 'Dec 04', '4 December', ''])
  })

  it('shows the weekday for the day style outside 1 to 24 December', () => {
    expect(copyOf({ date: new Date(2026, 10, 24) })).toMatchObject({
      kicker: 'Tuesday',
      number: '24',
      caption: 'November',
    })
    expect(copyOf({ date: new Date(2026, 10, 24), dateStyle: 'short' }).kicker).toBe(
      'Nov 24',
    )
  })

  it('names St Nicholas and Christmas Eve in every date style', () => {
    for (const dateStyle of ADVENT_DATE_STYLES) {
      expect(copyOf({ date: new Date(2026, 11, 6), dateStyle })).toMatchObject({
        kicker: 'St Nicholas',
        dayLabel: 'St Nicholas',
        footer: 'St Nicholas',
        special: 'st-nicholas',
      })
      expect(copyOf({ date: new Date(2026, 11, 24), dateStyle })).toMatchObject({
        kicker: 'Christmas Eve',
        special: 'christmas-eve',
      })
    }
  })

  it('drops the whole title line when the title is off', () => {
    expect(copyOf({ date: new Date(2026, 11, 6), showsTitle: false })).toEqual({
      kicker: '',
      number: '6',
      caption: 'December',
      dayLabel: '',
      footer: '',
      special: 'st-nicholas',
    })
    expect(
      copyOf({ date: new Date(2026, 11, 7), count: 'countdown', showsTitle: false }),
    ).toMatchObject({ kicker: '', number: '18', caption: 'days' })
  })

  it('counts down to Christmas, singular on the last day', () => {
    expect(copyOf({ date: new Date(2026, 11, 7), count: 'countdown' })).toMatchObject({
      kicker: 'Christmas in',
      number: '18',
      caption: 'days',
    })
    expect(copyOf({ date: new Date(2026, 11, 24), count: 'countdown' })).toMatchObject({
      number: '1',
      caption: 'day',
    })
  })

  it('keeps the countdown title whatever the date style', () => {
    expect(
      copyOf({ date: new Date(2026, 11, 7), count: 'countdown', dateStyle: 'number' })
        .kicker,
    ).toBe('Christmas in')
  })

  it('keeps the special day for the ornament while counting down', () => {
    expect(copyOf({ date: new Date(2026, 11, 6), count: 'countdown' }).special).toBe(
      'st-nicholas',
    )
  })

  it('opens the Christmas door on 25 December in both counts', () => {
    const christmas = {
      kicker: 'Christmas',
      number: '25',
      caption: 'December',
      dayLabel: 'Christmas',
      footer: 'Christmas',
      special: 'christmas',
    }
    const date = new Date(2026, 11, 25)
    expect(copyOf({ date })).toEqual(christmas)
    expect(copyOf({ date, count: 'countdown' })).toEqual(christmas)
  })

  it('never puts the word Advent on a sticker', () => {
    const days = Array.from(
      { length: 61 },
      (_day, index) => new Date(2026, 10, index + 1),
    )
    const texts = days.flatMap((date) =>
      ADVENT_COUNTS.flatMap((count) =>
        ADVENT_DATE_STYLES.flatMap((dateStyle) =>
          [true, false].flatMap((showsTitle) => {
            const { special: _special, ...copy } = copyOf({
              date,
              count,
              dateStyle,
              showsTitle,
            })
            return Object.values(copy)
          }),
        ),
      ),
    )
    expect(texts.filter((text) => /advent/i.test(text))).toEqual([])
  })
})

describe('plannedDates', () => {
  const daysOf = (dates: Date[]) => dates.map((date) => date.getDate())

  it('plans a week from the sticker date', () => {
    const dates = plannedDates({ start: new Date(2026, 11, 6), range: 'week' })
    expect(daysOf(dates)).toEqual([6, 7, 8, 9, 10, 11, 12])
    expect(dates.every((date) => date.getMonth() === 11)).toBe(true)
  })

  it('stops the week at Christmas Eve', () => {
    const dates = plannedDates({ start: new Date(2026, 11, 21), range: 'week' })
    expect(daysOf(dates)).toEqual([21, 22, 23, 24])
  })

  it('plans the rest of Advent up to Christmas Eve', () => {
    const dates = plannedDates({ start: new Date(2026, 11, 20), range: 'rest-of-advent' })
    expect(daysOf(dates)).toEqual([20, 21, 22, 23, 24])
  })

  it('plans nothing outside Advent', () => {
    expect(plannedDates({ start: new Date(2026, 10, 30), range: 'week' })).toEqual([])
    expect(plannedDates({ start: new Date(2026, 11, 25), range: 'week' })).toEqual([])
  })
})

describe('stickerFileName', () => {
  it('names the file after the day', () => {
    expect(stickerFileName(new Date(2026, 11, 4))).toBe('finishline-dec-04.png')
    expect(stickerFileName(new Date(2026, 11, 24))).toBe('finishline-dec-24.png')
  })
})
