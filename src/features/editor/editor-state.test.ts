import { describe, expect, it } from 'vitest'
import { DEFAULT_ADVENT_OPTIONS, type AdventOptions } from '~/domain/advent-look'
import {
  createEditorState,
  editorReducer,
  readForm,
  stickerSourceOf,
  type EditorAction,
  type EditorState,
} from './editor-state'

const TODAY = new Date(2026, 10, 22)

function apply(...actions: EditorAction[]): EditorState {
  return actions.reduce(editorReducer, createEditorState({ today: TODAY }))
}

describe('editorReducer', () => {
  it('starts from the spec sample: 1,250 m pool swim in 49:05 with time and pace', () => {
    const state = createEditorState({ today: TODAY })
    expect(state.lastWorkout).toEqual({
      activity: 'pool-swim',
      distanceMeters: 1250,
      durationSeconds: 2945,
      date: TODAY,
      avgHeartRate: undefined,
      calories: undefined,
    })
    expect(state.sticker.stats).toEqual(['time', 'pace'])
  })

  it('converts the distance into the new unit when switching from meters to km', () => {
    expect(apply({ type: 'set-activity', activity: 'run' }).form.distance).toBe('1.25')
  })

  it('converts kilometers back into whole meters for a pool swim', () => {
    const state = apply(
      { type: 'set-activity', activity: 'run' },
      { type: 'set-field', field: 'distance', value: '10.02' },
      { type: 'set-activity', activity: 'pool-swim' },
    )
    expect(state.form.distance).toBe('10020')
  })

  it('keeps unparseable distance text as typed when switching activity', () => {
    const state = apply(
      { type: 'set-field', field: 'distance', value: '12,5,0' },
      { type: 'set-activity', activity: 'ride' },
    )
    expect(state.form.distance).toBe('12,5,0')
  })

  it('keeps the last valid workout while a field is mid-edit', () => {
    const before = createEditorState({ today: TODAY })
    const state = editorReducer(before, {
      type: 'set-field',
      field: 'time',
      value: '49:',
    })
    expect(state.lastWorkout).toBe(before.lastWorkout)
  })

  it('refuses a fourth stat', () => {
    const state = apply(
      { type: 'toggle-stat', stat: 'heart-rate' },
      { type: 'toggle-stat', stat: 'calories' },
    )
    expect(state.sticker.stats).toEqual(['time', 'pace', 'heart-rate'])
  })

  it('removes a picked stat on a second toggle', () => {
    expect(apply({ type: 'toggle-stat', stat: 'time' }).sticker.stats).toEqual(['pace'])
  })

  it('drops a picked elevation stat when switching to a sport without elevation', () => {
    const state = apply(
      { type: 'set-activity', activity: 'hike' },
      { type: 'toggle-stat', stat: 'elevation' },
      { type: 'set-activity', activity: 'open-water-swim' },
    )
    expect(state.sticker.stats).toEqual(['time', 'pace'])
  })

  it('updates the sticker title, date visibility, ink, style and season', () => {
    const state = apply(
      { type: 'set-title', title: 'Lake Zurich' },
      { type: 'toggle-date' },
      { type: 'set-ink', ink: 'dark' },
      { type: 'set-style', style: 'editorial' },
      { type: 'set-season', season: 'advent' },
    )
    expect(state.sticker).toEqual({
      stats: ['time', 'pace'],
      title: 'Lake Zurich',
      showsDate: false,
      ink: 'dark',
      style: 'editorial',
      season: 'advent',
      advent: DEFAULT_ADVENT_OPTIONS,
    })
  })
})

describe('screenshot scan', () => {
  const scannedRun = {
    activity: 'trail-run',
    distanceMeters: 12_410,
    durationSeconds: 4722,
    date: new Date(2026, 10, 21),
    avgHeartRate: 152,
    elevationGainMeters: 845,
  } as const

  it('fills the found fields in the scanned sport and names them in order', () => {
    const state = apply({ type: 'apply-scan', scan: scannedRun })
    expect(state.form).toEqual({
      activity: 'trail-run',
      distance: '12.41',
      time: '1:18:42',
      pace: '',
      heartRate: '152',
      calories: '',
      elevation: '845',
      date: new Date(2026, 10, 21),
    })
    expect(state.notice).toMatchObject({
      kind: 'filled',
      fields: ['activity', 'distance', 'time', 'date', 'heartRate', 'elevation'],
    })
    expect(state.lastWorkout?.elevationGainMeters).toBe(845)
  })

  it('keeps the current sport and converts nothing it did not find', () => {
    const state = apply({ type: 'apply-scan', scan: { durationSeconds: 2700 } })
    expect(state.form.activity).toBe('pool-swim')
    expect(state.form.distance).toBe('1250')
    expect(state.form.time).toBe('45:00')
  })

  it('skips a scanned elevation for a sport without elevation', () => {
    const state = apply({
      type: 'apply-scan',
      scan: { activity: 'open-water-swim', distanceMeters: 1850, elevationGainMeters: 4 },
    })
    expect(state.form.elevation).toBe('')
    expect(state.notice).toMatchObject({ fields: ['activity', 'distance'] })
  })

  it('reports a screenshot with nothing usable and leaves the form alone', () => {
    const before = createEditorState({ today: TODAY })
    const state = editorReducer(before, { type: 'apply-scan', scan: {} })
    expect(state.form).toBe(before.form)
    expect(state.notice).toEqual({ kind: 'nothing-found' })
  })

  it('undoes the fill, restoring the form and any stat the sport switch dropped', () => {
    const before = apply(
      { type: 'set-activity', activity: 'hike' },
      { type: 'set-field', field: 'elevation', value: '300' },
      { type: 'toggle-stat', stat: 'elevation' },
    )
    const filled = editorReducer(before, {
      type: 'apply-scan',
      scan: { activity: 'row', distanceMeters: 5000 },
    })
    expect(filled.sticker.stats).toEqual(['time', 'pace'])
    const undone = editorReducer(filled, { type: 'undo' })
    expect(undone.form).toEqual(before.form)
    expect(undone.sticker).toEqual(before.sticker)
    expect(undone.notice).toBeNull()
  })

  it('drops the undo once anything else is edited, but not for a preview change', () => {
    const filled = apply({ type: 'apply-scan', scan: scannedRun })
    const previewed = editorReducer(filled, {
      type: 'set-background',
      background: 'light',
    })
    expect(previewed.notice).toBe(filled.notice)
    const edited = editorReducer(previewed, {
      type: 'set-field',
      field: 'calories',
      value: '9',
    })
    expect(edited.notice).toBeNull()
    expect(editorReducer(edited, { type: 'undo' })).toBe(edited)
  })

  it('dismisses the notice without touching the form', () => {
    const filled = apply({ type: 'apply-scan', scan: scannedRun })
    const dismissed = editorReducer(filled, { type: 'dismiss-notice' })
    expect(dismissed.notice).toBeNull()
    expect(dismissed.form).toBe(filled.form)
  })
})

describe('preview background', () => {
  const PHOTO_URL = 'blob:photo'

  function cycle(state: EditorState, times: number) {
    return Array.from({ length: times }).reduce<EditorState>(
      (current) => editorReducer(current, { type: 'cycle-background' }),
      state,
    )
  }

  it('cycles dark and light until a photo is picked', () => {
    const state = apply()
    expect(cycle(state, 1).background).toBe('light')
    expect(cycle(state, 2).background).toBe('dark')
  })

  it('shows a picked photo and adds it to the cycle', () => {
    const state = apply({ type: 'set-photo', url: PHOTO_URL })
    expect(state.background).toBe('photo')
    expect(state.photoUrl).toBe(PHOTO_URL)
    expect(cycle(state, 1).background).toBe('dark')
    expect(cycle(state, 2).background).toBe('light')
    expect(cycle(state, 3).background).toBe('photo')
  })

  it('keeps the photo through New', () => {
    const state = apply(
      { type: 'set-photo', url: PHOTO_URL },
      { type: 'start-new', today: TODAY },
    )
    expect(state.background).toBe('photo')
    expect(state.photoUrl).toBe(PHOTO_URL)
  })
})

describe('start new', () => {
  const NEXT_DAY = new Date(2026, 10, 23)

  it('resets the workout and sticker to empty defaults but keeps the preview background', () => {
    const before = apply(
      { type: 'set-activity', activity: 'hike' },
      { type: 'set-field', field: 'elevation', value: '300' },
      { type: 'set-title', title: 'Uetliberg' },
      { type: 'set-ink', ink: 'dark' },
      { type: 'set-style', style: 'strip' },
      { type: 'set-season', season: 'advent' },
      { type: 'set-background', background: 'light' },
    )
    const state = editorReducer(before, { type: 'start-new', today: NEXT_DAY })
    expect(state.form).toEqual({
      activity: 'pool-swim',
      distance: '',
      time: '',
      pace: '',
      heartRate: '',
      calories: '',
      elevation: '',
      date: NEXT_DAY,
    })
    expect(state.sticker).toEqual({
      stats: ['time', 'pace'],
      title: '',
      showsDate: true,
      ink: 'light',
      style: 'minimal',
      season: 'off',
      advent: DEFAULT_ADVENT_OPTIONS,
    })
    expect(state.background).toBe('light')
    expect(state.lastWorkout).toBeNull()
    expect(state.notice).toMatchObject({ kind: 'started-new' })
  })

  it('undoes a new sticker back to the exact previous one', () => {
    const before = apply(
      { type: 'set-activity', activity: 'run' },
      { type: 'set-title', title: 'Parkrun' },
    )
    const fresh = editorReducer(before, { type: 'start-new', today: NEXT_DAY })
    const undone = editorReducer(fresh, { type: 'undo' })
    expect(undone.form).toBe(before.form)
    expect(undone.sticker).toBe(before.sticker)
    expect(undone.lastWorkout).toBe(before.lastWorkout)
    expect(undone.notice).toBeNull()
  })

  it('offers no undo once the new sticker is edited', () => {
    const fresh = apply({ type: 'start-new', today: NEXT_DAY })
    const edited = editorReducer(fresh, {
      type: 'set-field',
      field: 'distance',
      value: '800',
    })
    expect(edited.notice).toBeNull()
    expect(editorReducer(edited, { type: 'undo' })).toBe(edited)
  })
})

describe('readForm', () => {
  const form = createEditorState({ today: TODAY }).form

  it('treats empty optional fields as absent, not invalid', () => {
    expect(readForm(form).errors).toEqual({
      distance: undefined,
      time: undefined,
      heartRate: undefined,
      calories: undefined,
    })
  })

  it('blocks the workout and explains an invalid heart rate', () => {
    const result = readForm({ ...form, heartRate: '142.5' })
    expect(result.workout).toBeNull()
    expect(result.errors.heartRate).toBeDefined()
  })

  it('reads elevation gain for a hike and explains an invalid one', () => {
    const hike = { ...form, activity: 'hike' as const, distance: '18.4' }
    expect(readForm({ ...hike, elevation: '1214' }).workout?.elevationGainMeters).toBe(
      1214,
    )
    expect(readForm({ ...hike, elevation: '12.5' }).errors.elevation).toBeDefined()
  })

  it('ignores leftover elevation text on a sport without elevation', () => {
    const result = readForm({ ...form, elevation: 'oops' })
    expect(result.errors.elevation).toBeUndefined()
    expect(result.workout?.elevationGainMeters).toBeUndefined()
  })

  it('reports no error for an empty required field but still has no workout', () => {
    const result = readForm({ ...form, distance: '' })
    expect(result.workout).toBeNull()
    expect(result.errors.distance).toBeUndefined()
  })
})

describe('manual pace', () => {
  function stickerPace(state: EditorState) {
    const source = stickerSourceOf(state)
    if (source?.kind !== 'workout') return undefined
    return source.data.stats.find((stat) => stat.label === 'Pace')?.value
  }

  it('uses the typed pace on the sticker instead of the one from distance and time', () => {
    const state = apply({ type: 'set-field', field: 'pace', value: '1:55' })
    expect(state.lastWorkout?.pace).toBe(115)
    expect(stickerPace(state)).toBe('1:55')
  })

  it('goes back to the derived pace once the field is cleared', () => {
    const state = apply(
      { type: 'set-field', field: 'pace', value: '1:55' },
      { type: 'set-field', field: 'pace', value: '' },
    )
    expect(stickerPace(state)).toBe('3:56')
  })

  it('explains an invalid pace in the units of the sport and keeps the last sticker', () => {
    const before = createEditorState({ today: TODAY })
    const swim = editorReducer(before, { type: 'set-field', field: 'pace', value: '115' })
    expect(readForm(swim.form).errors.pace).toBe('Use m:ss, like 1:55')
    expect(swim.lastWorkout).toBe(before.lastWorkout)
    const ride = apply(
      { type: 'set-activity', activity: 'ride' },
      { type: 'set-field', field: 'pace', value: 'fast' },
    )
    expect(readForm(ride.form).errors.pace).toBe('Enter km/h, like 28.4')
  })

  it('keeps the pace for a sport with the same pace unit and clears it otherwise', () => {
    const typed = apply({ type: 'set-field', field: 'pace', value: '1:55' })
    const openWater = editorReducer(typed, {
      type: 'set-activity',
      activity: 'open-water-swim',
    })
    expect(openWater.form.pace).toBe('1:55')
    expect(
      editorReducer(typed, { type: 'set-activity', activity: 'run' }).form.pace,
    ).toBe('')
  })

  it('clears a typed pace when a screenshot fills a new workout', () => {
    const state = apply(
      { type: 'set-field', field: 'pace', value: '1:55' },
      { type: 'apply-scan', scan: { distanceMeters: 1500, durationSeconds: 2700 } },
    )
    expect(state.form.pace).toBe('')
    expect(stickerPace(state)).toBe('3:00')
  })
})

describe('advent mode', () => {
  const SEVENTH = new Date(2026, 11, 7)

  it('turns the date into Advent copy with the picked count, look and ink', () => {
    const state = apply(
      { type: 'set-mode', mode: 'advent' },
      { type: 'set-date', date: SEVENTH },
      { type: 'set-ink', ink: 'dark' },
      {
        type: 'set-advent',
        options: { count: 'countdown', layout: 'stamp', palette: 'fir' },
      },
    )
    expect(stickerSourceOf(state)).toEqual({
      kind: 'advent',
      data: {
        copy: {
          kicker: 'Christmas in',
          number: '18',
          caption: 'days',
          dayLabel: 'Christmas in',
          footer: 'Christmas in',
          special: null,
        },
        day: 7,
        look: {
          layout: 'stamp',
          palette: 'fir',
          typeface: 'sans',
          hasOutline: true,
          seed: 1,
        },
        ink: 'dark',
      },
    })
  })

  it('drops the title line when the title is off and writes the picked date style', () => {
    const titleOf = (options: Partial<AdventOptions>) => {
      const state = apply(
        { type: 'set-mode', mode: 'advent' },
        { type: 'set-date', date: SEVENTH },
        { type: 'set-advent', options },
      )
      const source = stickerSourceOf(state)
      return source?.kind === 'advent' ? source.data.copy : null
    }
    expect(titleOf({ dateStyle: 'long' })).toMatchObject({
      kicker: '7 December',
      dayLabel: '7 December',
      footer: '7 December',
    })
    expect(titleOf({ showsTitle: false })).toMatchObject({
      kicker: '',
      dayLabel: '',
      footer: '',
      number: '7',
    })
  })

  it('starts from a saved look', () => {
    const saved = {
      ...DEFAULT_ADVENT_OPTIONS,
      layout: 'wreath',
      palette: 'berry',
    } as const
    const state = createEditorState({ today: SEVENTH, advent: saved })
    expect(state.sticker.advent).toEqual(saved)
  })

  it('needs no workout to show a sticker', () => {
    const state = apply(
      { type: 'set-field', field: 'distance', value: '' },
      { type: 'set-mode', mode: 'advent' },
    )
    expect(stickerSourceOf(state)?.kind).toBe('advent')
  })

  it('swipes between the layouts in Advent and between the styles for a workout', () => {
    const advent = apply(
      { type: 'set-mode', mode: 'advent' },
      { type: 'swipe-preview', gesture: 'swipe-left' },
      { type: 'swipe-preview', gesture: 'swipe-left' },
    )
    expect(advent.sticker.advent.layout).toBe('tag')
    expect(advent.sticker.style).toBe('minimal')

    const workout = apply(
      { type: 'swipe-preview', gesture: 'swipe-right' },
      { type: 'swipe-preview', gesture: 'swipe-left' },
    )
    expect(workout.sticker.style).toBe('strip')
  })

  it('picks a page from the preview dots in the current mode', () => {
    const advent = apply(
      { type: 'set-mode', mode: 'advent' },
      { type: 'select-preview-page', index: 4 },
    )
    expect(advent.sticker.advent.layout).toBe('stamp')
    expect(advent.sticker.style).toBe('minimal')

    const workout = apply({ type: 'select-preview-page', index: 2 })
    expect(workout.sticker.style).toBe('editorial')
  })

  it('keeps the mode on New and goes back to the workout after a screenshot', () => {
    const advent = apply({ type: 'set-mode', mode: 'advent' })
    const restyled = editorReducer(advent, {
      type: 'set-advent',
      options: { layout: 'bow', palette: 'burgundy' },
    })
    const started = editorReducer(restyled, { type: 'start-new', today: SEVENTH })
    expect(started.mode).toBe('advent')
    expect(started.sticker.advent).toEqual(restyled.sticker.advent)

    const scanned = editorReducer(advent, {
      type: 'apply-scan',
      scan: { activity: 'run', distanceMeters: 5000, durationSeconds: 1500 },
    })
    expect(scanned.mode).toBe('workout')
  })
})
