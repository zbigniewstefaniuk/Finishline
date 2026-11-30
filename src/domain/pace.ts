import { ACTIVITIES, UNITS, type ActivityType, type PaceStyle } from './activity'
import { formatClock } from './format'

const SPEED_DECIMALS = 1

const PACE_STYLES = {
  'per-100m': { label: 'Pace', unit: '/100m' },
  'per-500m': { label: 'Split', unit: '/500m' },
  'per-km': { label: 'Pace', unit: '/km' },
  speed: { label: 'Speed', unit: 'km/h' },
} as const satisfies Record<PaceStyle, { label: string; unit: string }>

export function paceStyleOf(activity: ActivityType) {
  return PACE_STYLES[ACTIVITIES[activity].pace]
}

const PACE_METERS = {
  'per-100m': UNITS.swimPaceMeters,
  'per-500m': UNITS.rowSplitMeters,
  'per-km': UNITS.metersPerKm,
} as const satisfies Record<Exclude<PaceStyle, 'speed'>, number>

function derivedPace({
  activity,
  meters,
  seconds,
}: {
  activity: ActivityType
  meters: number
  seconds: number
}) {
  const style = ACTIVITIES[activity].pace
  if (style === 'speed')
    return meters / UNITS.metersPerKm / (seconds / UNITS.secondsPerHour)
  return seconds / (meters / PACE_METERS[style])
}

export function formatPace({
  activity,
  meters,
  seconds,
  pace,
}: {
  activity: ActivityType
  meters: number
  seconds: number
  pace?: number
}) {
  const value = pace ?? derivedPace({ activity, meters, seconds })
  const isSpeed = ACTIVITIES[activity].pace === 'speed'
  return isSpeed ? value.toFixed(SPEED_DECIMALS) : formatClock(value)
}
