import { readAdventOptions, type AdventOptions } from '~/domain/advent-look'

const ADVENT_OPTIONS_STORAGE_KEY = 'finishline.advent-options'

export function loadAdventOptions() {
  try {
    const saved = localStorage.getItem(ADVENT_OPTIONS_STORAGE_KEY)
    return readAdventOptions(saved === null ? null : JSON.parse(saved))
  } catch (error) {
    console.warn('Could not read the saved Advent look', error)
    return readAdventOptions(null)
  }
}

export function saveAdventOptions(options: AdventOptions) {
  try {
    localStorage.setItem(ADVENT_OPTIONS_STORAGE_KEY, JSON.stringify(options))
  } catch (error) {
    console.warn('Could not save the Advent look', error)
  }
}
