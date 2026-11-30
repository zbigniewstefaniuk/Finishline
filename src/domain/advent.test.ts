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
  const copyOf = ({
    date,
    count = 'day',
    language = 'en',
  }: {
    date: Date
    count?: 'day' | 'countdown'
    language?: 'pl' | 'en'
  }) => adventCopy({ count, date, language })

  it('shows the Advent day in English and Polish', () => {
    expect(copyOf({ date: new Date(2026, 11, 7) })).toEqual({
      kicker: 'Advent',
      number: '7',
      caption: 'December',
      dayLabel: 'Day 07',
      footer: 'Advent 2026',
      special: null,
    })
    expect(copyOf({ date: new Date(2026, 11, 7), language: 'pl' })).toEqual({
      kicker: 'Adwent',
      number: '7',
      caption: 'grudnia',
      dayLabel: 'Dzień 07',
      footer: 'Adwent 2026',
      special: null,
    })
  })

  it('shows the weekday outside Advent, in the genitive month for Polish', () => {
    expect(copyOf({ date: new Date(2026, 10, 24) })).toMatchObject({
      kicker: 'Tuesday',
      caption: 'November',
      dayLabel: 'Tuesday',
      footer: 'Tuesday',
    })
    expect(copyOf({ date: new Date(2026, 10, 24), language: 'pl' })).toMatchObject({
      kicker: 'wtorek',
      caption: 'listopada',
    })
  })

  it('names St Nicholas and Christmas Eve in place of Advent', () => {
    expect(copyOf({ date: new Date(2026, 11, 6), language: 'pl' })).toMatchObject({
      kicker: 'Mikołajki',
      dayLabel: 'Mikołajki',
      footer: 'Mikołajki',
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
    expect(
      copyOf({ date: new Date(2026, 11, 24), count: 'countdown', language: 'pl' }),
    ).toMatchObject({ kicker: 'Do Świąt', number: '1', caption: 'dzień' })
  })

  it('keeps the special day for the ornament while counting down', () => {
    expect(copyOf({ date: new Date(2026, 11, 6), count: 'countdown' }).special).toBe(
      'st-nicholas',
    )
  })

  it('opens the Christmas door on 25 December in both counts', () => {
    const christmas = {
      kicker: 'Boże Narodzenie',
      number: '25',
      caption: 'grudnia',
      dayLabel: 'Boże Narodzenie',
      footer: 'Boże Narodzenie',
      special: 'christmas',
    }
    const date = new Date(2026, 11, 25)
    expect(copyOf({ date, language: 'pl' })).toEqual(christmas)
    expect(copyOf({ date, language: 'pl', count: 'countdown' })).toEqual(christmas)
  })
})
