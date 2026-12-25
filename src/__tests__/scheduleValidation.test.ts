import { describe, it, expect } from 'vitest'
import { MAX_DOSES, MAX_INTERVAL_HOURS, type ScheduleForm, validateSchedule } from '../utils/scheduleValidation'
import { getEstimatedEnd, generateSchedule } from '../utils/doseCalculator'

const valid: ScheduleForm = {
    medicationName: 'Amoxicillin',
    startDate: '2024-01-15',
    startTime: '08:00',
    intervalHours: 8,
    durationType: 'days',
    durationValue: 5,
}

describe('validateSchedule', () => {
    it('should accept a valid form', () => {
        expect(validateSchedule(valid)).toEqual({})
    })

    it.each<[keyof ScheduleForm, unknown[], string]>([
        ['medicationName', ['', '   '], 'validation.medicationRequired'],
        ['startDate', ['', '0002-01-15', '20240-01-15', '2024-02-30', '2024-13-01', '1999-12-31', '2101-01-01'], 'validation.invalidDate'],
        ['startTime', ['', '24:00', '08:60', '8:00'], 'validation.invalidTime'],
        ['intervalHours', [NaN, 0, -1, Infinity, MAX_INTERVAL_HOURS + 1], 'validation.invalidInterval'],
        ['durationValue', [NaN, 0, -1, 2.5, Infinity], 'validation.invalidDuration'],
    ])('should reject an invalid %s', (field, values, message) => {
        for (const value of values) {
            expect(validateSchedule({ ...valid, [field]: value }), `${field}: ${value}`).toEqual({ [field]: message })
        }
    })

    it('should report every invalid field in form order', () => {
        const errors = validateSchedule({
            ...valid, medicationName: '', startDate: '', startTime: '', intervalHours: NaN, durationValue: NaN,
        })
        expect(Object.keys(errors)).toEqual(['medicationName', 'startDate', 'startTime', 'intervalHours', 'durationValue'])
    })

    it('should accept fractions of an hour', () => {
        expect(validateSchedule({ ...valid, intervalHours: 1.5 })).toEqual({})
        expect(validateSchedule({ ...valid, intervalHours: 1e-9 })).toEqual({ durationValue: 'validation.tooManyDoses' })
    })

    it('should accept a leap day', () => {
        expect(validateSchedule({ ...valid, startDate: '2024-02-29' })).toEqual({})
        expect(validateSchedule({ ...valid, startDate: '2023-02-29' })).toHaveProperty('startDate')
    })

    it.each([
        ['quantity', 8, MAX_DOSES],
        ['days', 24, MAX_DOSES],
        ['days', 7, 291],
    ] as const)('should limit the number of doses by %s every %i hours', (durationType, intervalHours, durationValue) => {
        const atLimit = { ...valid, durationType, intervalHours, durationValue }
        expect(validateSchedule(atLimit)).toEqual({})
        expect(generateSchedule(atLimit).length).toBeLessThanOrEqual(MAX_DOSES)

        const overLimit = { ...atLimit, durationValue: durationValue + 1 }
        expect(validateSchedule(overLimit)).toEqual({ durationValue: 'validation.tooManyDoses' })
        expect(generateSchedule(overLimit).length).toBeGreaterThan(MAX_DOSES)
    })
})

describe('schedules with an unusable start', () => {
    it.each(['days', 'quantity'] as const)('should not generate doses by %s', (durationType) => {
        expect(generateSchedule({ ...valid, durationType, startDate: '' })).toEqual([])
        expect(generateSchedule({ ...valid, durationType, startTime: '' })).toEqual([])
        expect(getEstimatedEnd({ ...valid, durationType, startDate: '' })).toBeNull()
    })
})
