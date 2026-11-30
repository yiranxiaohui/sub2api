import { describe, expect, it } from 'vitest'

import {
  DAY_END_TIME,
  DAY_START_TIME,
  buildPreciseTimeRangeParams,
  isFullDayTimeRange,
  normalizeTimeOfDay
} from '../preciseTimeRange'

describe('preciseTimeRange', () => {
  it('normalizes time input values to HH:mm:ss', () => {
    expect(normalizeTimeOfDay('15:31', DAY_START_TIME)).toBe('15:31:00')
    expect(normalizeTimeOfDay('15:31:52', DAY_START_TIME)).toBe('15:31:52')
    expect(normalizeTimeOfDay('15:31:52.250', DAY_START_TIME)).toBe('15:31:52')
    expect(normalizeTimeOfDay('', DAY_END_TIME)).toBe(DAY_END_TIME)
    expect(normalizeTimeOfDay(undefined, DAY_START_TIME)).toBe(DAY_START_TIME)
    expect(normalizeTimeOfDay('bad', DAY_START_TIME)).toBe(DAY_START_TIME)
  })

  it('treats 00:00:00–23:59:59 as whole days', () => {
    expect(isFullDayTimeRange(DAY_START_TIME, DAY_END_TIME)).toBe(true)
    expect(isFullDayTimeRange(undefined, undefined)).toBe(true)
    expect(isFullDayTimeRange('00:00', '23:59:59')).toBe(true)
    expect(isFullDayTimeRange('15:31:00', DAY_END_TIME)).toBe(false)
    expect(isFullDayTimeRange(DAY_START_TIME, '23:59:00')).toBe(false)
  })

  it('omits precise params for whole days and incomplete ranges', () => {
    expect(buildPreciseTimeRangeParams('2026-11-28', '2026-11-28', DAY_START_TIME, DAY_END_TIME)).toEqual({})
    expect(buildPreciseTimeRangeParams('', '2026-11-28', '15:31:00', DAY_END_TIME)).toEqual({})
  })

  it('builds an exclusive end bound one second after the inclusive end time', () => {
    expect(buildPreciseTimeRangeParams('2026-11-27', '2026-11-28', '15:31:00', '15:32:59')).toEqual({
      start_time: new Date('2026-11-27T15:31:00').toISOString(),
      end_time: new Date('2026-11-28T15:33:00').toISOString()
    })
  })
})
