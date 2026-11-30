import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

import DateRangePicker from '../DateRangePicker.vue'

const messages: Record<string, string> = {
  'dates.today': 'Today',
  'dates.yesterday': 'Yesterday',
  'dates.last24Hours': 'Last 24 Hours',
  'dates.last7Days': 'Last 7 Days',
  'dates.last14Days': 'Last 14 Days',
  'dates.last30Days': 'Last 30 Days',
  'dates.thisMonth': 'This Month',
  'dates.lastMonth': 'Last Month',
  'dates.startDate': 'Start Date',
  'dates.endDate': 'End Date',
  'dates.apply': 'Apply',
  'dates.selectDateRange': 'Select date range'
}

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string) => messages[key] ?? key,
    locale: ref('en')
  })
}))

const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

describe('DateRangePicker', () => {
  it('uses last 24 hours as the default recognized preset', () => {
    const now = new Date()
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    const wrapper = mount(DateRangePicker, {
      props: {
        startDate: formatLocalDate(yesterday),
        endDate: formatLocalDate(now)
      },
      global: {
        stubs: {
          Icon: true
        }
      }
    })

    expect(wrapper.text()).toContain('Last 24 Hours')
  })

  it('emits range updates with last24Hours preset when applied', async () => {
    const now = new Date()
    const today = formatLocalDate(now)

    const wrapper = mount(DateRangePicker, {
      props: {
        startDate: today,
        endDate: today
      },
      global: {
        stubs: {
          Icon: true
        }
      }
    })

    await wrapper.find('.date-picker-trigger').trigger('click')
    const presetButton = wrapper.findAll('.date-picker-preset').find((node) =>
      node.text().includes('Last 24 Hours')
    )
    expect(presetButton).toBeDefined()

    await presetButton!.trigger('click')
    await wrapper.find('.date-picker-apply').trigger('click')

    const nowAfterClick = new Date()
    const yesterdayAfterClick = new Date(nowAfterClick.getTime() - 24 * 60 * 60 * 1000)
    const expectedStart = formatLocalDate(yesterdayAfterClick)
    const expectedEnd = formatLocalDate(nowAfterClick)

    expect(wrapper.emitted('update:startDate')?.[0]).toEqual([expectedStart])
    expect(wrapper.emitted('update:endDate')?.[0]).toEqual([expectedEnd])
    expect(wrapper.emitted('change')?.[0]).toEqual([
      {
        startDate: expectedStart,
        endDate: expectedEnd,
        preset: 'last24Hours'
      }
    ])
  })
})

describe('DateRangePicker time of day', () => {
  const mountWithTime = (props: Record<string, unknown> = {}) =>
    mount(DateRangePicker, {
      props: { startDate: '2026-11-28', endDate: '2026-11-28', showTime: true, ...props },
      global: { stubs: { Icon: true } }
    })

  it('does not render time inputs unless showTime is enabled', async () => {
    const wrapper = mount(DateRangePicker, {
      props: { startDate: '2026-11-28', endDate: '2026-11-28' },
      global: { stubs: { Icon: true } }
    })
    await wrapper.find('.date-picker-trigger').trigger('click')
    expect(wrapper.find('[data-testid="date-range-start-time"]').exists()).toBe(false)
  })

  it('emits narrowed times with the applied range', async () => {
    const wrapper = mountWithTime()
    await wrapper.find('.date-picker-trigger').trigger('click')
    await wrapper.find('[data-testid="date-range-start-time"]').setValue('15:31')
    await wrapper.find('[data-testid="date-range-start-time"]').trigger('change')
    await wrapper.find('[data-testid="date-range-end-time"]').setValue('15:32:59')
    await wrapper.find('[data-testid="date-range-end-time"]').trigger('change')
    await wrapper.find('.date-picker-apply').trigger('click')

    expect(wrapper.emitted('update:startTime')?.[0]).toEqual(['15:31:00'])
    expect(wrapper.emitted('update:endTime')?.[0]).toEqual(['15:32:59'])
    expect(wrapper.emitted('change')?.[0]).toEqual([
      { startDate: '2026-11-28', endDate: '2026-11-28', preset: null, startTime: '15:31:00', endTime: '15:32:59' }
    ])
  })

  it('shows the narrowed window on the trigger', () => {
    const wrapper = mountWithTime({ startTime: '15:31:00', endTime: '15:32:59' })
    expect(wrapper.find('.date-picker-value').text()).toContain('15:31:00 - 15:32:59')
  })

  it('resets times to whole days when a preset is chosen', async () => {
    const wrapper = mountWithTime({ startTime: '15:31:00', endTime: '15:32:59' })
    await wrapper.find('.date-picker-trigger').trigger('click')
    const presetButton = wrapper.findAll('.date-picker-preset').find((node) => node.text().includes('Today'))
    await presetButton!.trigger('click')
    await wrapper.find('.date-picker-apply').trigger('click')

    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({
      preset: 'today',
      startTime: '00:00:00',
      endTime: '23:59:59'
    })
  })

  it('blocks applying a start time after the end time on the same day', async () => {
    const wrapper = mountWithTime()
    await wrapper.find('.date-picker-trigger').trigger('click')
    await wrapper.find('[data-testid="date-range-start-time"]').setValue('16:00:00')
    await wrapper.find('[data-testid="date-range-end-time"]').setValue('15:00:00')

    expect(wrapper.find('.date-picker-apply').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('dates.invalidTimeRange')
    await wrapper.find('.date-picker-apply').trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
  })
})
