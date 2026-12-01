import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ADVENT_OPTIONS,
  LINE_LAYOUTS,
  PAINTED_LAYOUTS,
  readAdventOptions,
  shuffledAdventLook,
} from './advent-look'

function sequence(values: number[]) {
  let index = 0
  return () => values[index++ % values.length] ?? 0
}

describe('readAdventOptions', () => {
  it('restores a saved look', () => {
    const saved = {
      count: 'countdown',
      layout: 'stamp',
      palette: 'burgundy',
      typeface: 'serif',
      hasOutline: false,
      seed: 4242,
    }
    expect(readAdventOptions(saved)).toEqual(saved)
  })

  it('falls back to the default for anything missing or unknown', () => {
    expect(
      readAdventOptions({ layout: 'sleigh', palette: 'fir', hasOutline: 'yes' }),
    ).toEqual({
      ...DEFAULT_ADVENT_OPTIONS,
      palette: 'fir',
    })
    expect(readAdventOptions({ seed: 1.5 }).seed).toBe(DEFAULT_ADVENT_OPTIONS.seed)
    expect(readAdventOptions(null)).toEqual(DEFAULT_ADVENT_OPTIONS)
    expect(readAdventOptions('door')).toEqual(DEFAULT_ADVENT_OPTIONS)
  })
})

describe('shuffledAdventLook', () => {
  it('always lands on another layout and keeps count and outline', () => {
    const options = {
      ...DEFAULT_ADVENT_OPTIONS,
      count: 'countdown',
      hasOutline: false,
    } as const
    for (const value of [0, 0.25, 0.5, 0.75, 0.99]) {
      const shuffled = shuffledAdventLook({ options, random: () => value })
      expect(shuffled.layout).not.toBe(options.layout)
      expect(shuffled).toMatchObject({
        count: 'countdown',
        hasOutline: false,
      })
    }
  })

  it('picks the layout, palette and typeface from the random draws', () => {
    const shuffled = shuffledAdventLook({
      options: DEFAULT_ADVENT_OPTIONS,
      random: sequence([0.5, 0.99, 0.3, 0.9]),
    })
    expect(shuffled).toMatchObject({
      layout: LINE_LAYOUTS.at(-1),
      palette: 'fir',
      typeface: 'serif',
    })
  })

  it('stays with watercolour layouts and always draws a new seed', () => {
    const options = { ...DEFAULT_ADVENT_OPTIONS, layout: 'label', seed: 7 } as const
    for (const value of [0, 0.5, 0.99]) {
      const shuffled = shuffledAdventLook({ options, random: () => value })
      expect(PAINTED_LAYOUTS).toContain(shuffled.layout)
      expect(shuffled.seed).not.toBe(options.seed)
    }
  })

  it('stays with line layouts when the current one is a line layout', () => {
    const shuffled = shuffledAdventLook({
      options: DEFAULT_ADVENT_OPTIONS,
      random: () => 0.99,
    })
    expect(LINE_LAYOUTS).toContain(shuffled.layout)
  })
})
