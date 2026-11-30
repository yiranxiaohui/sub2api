// Time-of-day bounds that make a date range cover whole days.
export const DAY_START_TIME = '00:00:00'
export const DAY_END_TIME = '23:59:59'

/** Normalize an <input type="time"> value to HH:mm:ss, falling back when empty/invalid. */
export const normalizeTimeOfDay = (value: string | null | undefined, fallback: string): string => {
  const trimmed = (value || '').trim()
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00`
  if (/^\d{2}:\d{2}:\d{2}/.test(trimmed)) return trimmed.slice(0, 8)
  return fallback
}

export const isFullDayTimeRange = (startTime?: string | null, endTime?: string | null): boolean =>
  normalizeTimeOfDay(startTime, DAY_START_TIME) === DAY_START_TIME &&
  normalizeTimeOfDay(endTime, DAY_END_TIME) === DAY_END_TIME

export interface PreciseTimeRangeParams {
  start_time?: string
  end_time?: string
}

/**
 * Convert local date + time-of-day bounds into the RFC3339 start_time/end_time
 * query parameters. The end time is inclusive to the second, so the exclusive
 * upper bound is one second later. Whole-day ranges return no parameters so the
 * backend keeps using start_date/end_date (and its pre-aggregated day buckets).
 */
export const buildPreciseTimeRangeParams = (
  startDate: string,
  endDate: string,
  startTime?: string | null,
  endTime?: string | null
): PreciseTimeRangeParams => {
  if (!startDate || !endDate || isFullDayTimeRange(startTime, endTime)) return {}
  const start = new Date(`${startDate}T${normalizeTimeOfDay(startTime, DAY_START_TIME)}`)
  const endInclusive = new Date(`${endDate}T${normalizeTimeOfDay(endTime, DAY_END_TIME)}`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(endInclusive.getTime())) return {}
  return {
    start_time: start.toISOString(),
    end_time: new Date(endInclusive.getTime() + 1000).toISOString()
  }
}
