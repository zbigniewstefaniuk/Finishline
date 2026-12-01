import { describe, expect, it } from 'vitest'
import { adventCopy, adventDay, daysToChristmas } from './advent'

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
  const copyOf = ({ date, count = 'day' }: { date: Date; count?: 'day' | 'countdown' }) =>
    adventCopy({ count, date })

  it('shows the day in English date formats', () => {
    expect(copyOf({ date: new Date(2026, 11, 4) })).toEqual({
      kicker: 'Day 04',
      number: '4',
      caption: 'December',
      dayLabel: 'Dec 04',
      footer: '04 Dec 2026',
      special: null,
    })
  })

  it('shows the weekday outside 1 to 24 December', () => {
    expect(copyOf({ date: new Date(2026, 10, 24) })).toEqual({
      kicker: 'Tuesday',
      number: '24',
      caption: 'November',
      dayLabel: 'Nov 24',
      footer: '24 Nov 2026',
      special: null,
    })
  })

  it('names St Nicholas and Christmas Eve', () => {
    expect(copyOf({ date: new Date(2026, 11, 6) })).toMatchObject({
      kicker: 'St Nicholas',
      dayLabel: 'St Nicholas',
      footer: 'St Nicholas',
      special: 'st-nicholas',
    })
    expect(copyOf({ date: new Date(2026, 11, 24) })).toMatchObject({
      kicker: 'Christmas Eve',
      special: 'christmas-eve',
    })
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
      (['day', 'countdown'] as const).flatMap((count) => {
        const { special: _special, ...copy } = copyOf({ date, count })
        return Object.values(copy)
      }),
    )
    expect(texts.filter((text) => /advent/i.test(text))).toEqual([])
  })
})
