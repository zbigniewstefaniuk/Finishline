import { describe, expect, it } from 'vitest'
import {
  ADVENT_PALETTES,
  DEFAULT_ADVENT_OPTIONS,
  LINE_LAYOUTS,
  PAINTED_LAYOUTS,
  canShuffle,
  readAdventOptions,
  shuffledAdventLook,
  shuffledParts,
  toggledKept,
  type AdventOptions,
} from './advent-look'

const DRAWS = [0, 0.25, 0.5, 0.75, 0.99]

describe('readAdventOptions', () => {
  it('restores a saved look with its title, date style and kept parts', () => {
    const saved: AdventOptions = {
      count: 'countdown',
      layout: 'stamp',
      palette: 'burgundy',
      typeface: 'serif',
      hasOutline: false,
      seed: 4242,
      showsTitle: false,
      dateStyle: 'long',
      kept: ['layout', 'typeface'],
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
    expect(readAdventOptions({ dateStyle: 'roman', showsTitle: 0 })).toEqual(
      DEFAULT_ADVENT_OPTIONS,
    )
    expect(readAdventOptions(null)).toEqual(DEFAULT_ADVENT_OPTIONS)
    expect(readAdventOptions('door')).toEqual(DEFAULT_ADVENT_OPTIONS)
  })

  it('keeps only known parts, once each, in a fixed order', () => {
    expect(
      readAdventOptions({ kept: ['typeface', 'sleigh', 'layout', 'typeface'] }).kept,
    ).toEqual(['layout', 'typeface'])
    expect(readAdventOptions({ kept: 'layout' }).kept).toEqual([])
  })
})

describe('toggledKept', () => {
  it('keeps a part, then lets it go', () => {
    const kept = toggledKept({ kept: ['typeface'], part: 'layout' })
    expect(kept).toEqual(['layout', 'typeface'])
    expect(toggledKept({ kept, part: 'typeface' })).toEqual(['layout'])
  })
})

describe('shuffledAdventLook', () => {
  it('changes every part that is not kept, and keeps count, title and outline', () => {
    const options: AdventOptions = {
      ...DEFAULT_ADVENT_OPTIONS,
      count: 'countdown',
      hasOutline: false,
      showsTitle: false,
      dateStyle: 'short',
    }
    for (const value of DRAWS) {
      const shuffled = shuffledAdventLook({ options, random: () => value })
      expect(shuffled.layout).not.toBe(options.layout)
      expect(shuffled.palette).not.toBe(options.palette)
      expect(shuffled.typeface).not.toBe(options.typeface)
      expect(LINE_LAYOUTS).toContain(shuffled.layout)
      expect(shuffled).toMatchObject({
        count: 'countdown',
        hasOutline: false,
        showsTitle: false,
        dateStyle: 'short',
      })
    }
  })

  it('leaves the kept parts as they are', () => {
    const options: AdventOptions = {
      ...DEFAULT_ADVENT_OPTIONS,
      layout: 'wreath',
      palette: 'berry',
      kept: ['layout', 'palette'],
    }
    for (const value of DRAWS) {
      const shuffled = shuffledAdventLook({ options, random: () => value })
      expect(shuffled).toMatchObject({
        layout: 'wreath',
        palette: 'berry',
        typeface: 'serif',
        kept: ['layout', 'palette'],
      })
    }
  })

  it('picks the new values from the random draws', () => {
    const shuffled = shuffledAdventLook({
      options: DEFAULT_ADVENT_OPTIONS,
      random: () => 0.99,
    })
    expect(shuffled).toMatchObject({
      layout: LINE_LAYOUTS.at(-1),
      palette: ADVENT_PALETTES.at(-1),
    })
  })

  it('stays with watercolour layouts, ignores colours and always draws a new seed', () => {
    const options: AdventOptions = {
      ...DEFAULT_ADVENT_OPTIONS,
      layout: 'label',
      seed: 7,
    }
    for (const value of DRAWS) {
      const shuffled = shuffledAdventLook({ options, random: () => value })
      expect(PAINTED_LAYOUTS).toContain(shuffled.layout)
      expect(shuffled.layout).not.toBe('label')
      expect(shuffled.palette).toBe(options.palette)
      expect(shuffled.seed).not.toBe(options.seed)
    }
  })
})

describe('shuffledParts and canShuffle', () => {
  it('lists the parts Shuffle will change', () => {
    expect(shuffledParts(DEFAULT_ADVENT_OPTIONS)).toEqual([
      'layout',
      'palette',
      'typeface',
    ])
    expect(
      shuffledParts({ ...DEFAULT_ADVENT_OPTIONS, layout: 'holly', kept: ['typeface'] }),
    ).toEqual(['layout'])
  })

  it('stops a line look once everything is kept, but still repaints a watercolour', () => {
    const kept = ['layout', 'palette', 'typeface'] as const
    const allKept: AdventOptions = { ...DEFAULT_ADVENT_OPTIONS, kept: [...kept] }
    expect(canShuffle(allKept)).toBe(false)
    expect(canShuffle({ ...allKept, layout: 'motif' })).toBe(true)
    expect(canShuffle(DEFAULT_ADVENT_OPTIONS)).toBe(true)
  })
})
