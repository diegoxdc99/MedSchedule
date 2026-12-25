import { describe, it, expect } from 'vitest'
import { addDose, createMedication, getNextDose, getTimeline, groupByDay, removeDose, toggleDose, updateMedication } from '../utils/medications'
import { buildMedications, scheduleInput } from '../test/schedule'

describe('medications', () => {
    it('should give new medications an unused id', () => {
        const [, second, third] = buildMedications({ name: 'A' }, { name: 'B' }, { name: 'C' })
        expect(createMedication([second, third], 'D', scheduleInput).id).toBe('med-4')
    })

    it('should merge the doses by time and keep the medication order on ties', () => {
        const medications = buildMedications({ name: 'A' }, { name: 'B', intervalHours: 4 })
        const timeline = getTimeline(medications).map(({ medication, dose }) => `${medication.name}${dose.number}`)
        // A: 8, 16, 24. B: 8, 12, 16
        expect(timeline).toEqual(['A1', 'B1', 'B2', 'A2', 'B3', 'A3'])
    })

    it('should keep the doses when only the name changes', () => {
        const [medication] = buildMedications({ name: 'A' })
        const tracked = toggleDose(addDose(medication), 'dose-1')

        const renamed = updateMedication(tracked, 'B', scheduleInput)

        expect(renamed.name).toBe('B')
        expect(renamed.doses).toBe(tracked.doses)
    })

    it.each([
        { startDate: '2024-01-16' },
        { startTime: '09:00' },
        { intervalHours: 6 },
        { durationType: 'days' as const },
        { durationValue: 4 },
    ])('should replace the doses when the schedule changes: %o', (change) => {
        const [medication] = buildMedications({ name: 'A' })
        const updated = updateMedication(toggleDose(medication, 'dose-1'), 'A', { ...scheduleInput, ...change })
        expect(updated).toMatchObject({ id: 'med-1', ...change })
        expect(updated.doses.some((dose) => dose.taken)).toBe(false)
    })

    it('should add doses with the interval of the medication', () => {
        const [medication] = buildMedications({ name: 'A', intervalHours: 1.5, durationValue: 1 })
        const { doses } = addDose(medication)
        expect(doses[1]).toMatchObject({ id: 'dose-2', number: 2, dateTime: new Date(2024, 0, 15, 9, 30) })
    })

    it('should add a dose after all of them were removed', () => {
        const [medication] = buildMedications({ name: 'A', durationValue: 1 })
        expect(addDose(removeDose(medication, 'dose-1')).doses).toHaveLength(1)
    })

    it('should group doses by local day', () => {
        const days = groupByDay(getTimeline(buildMedications({ name: 'A', durationValue: 4 })))
        // 8:00 and 16:00, then midnight belongs to the next day
        expect(days.map(({ date, entries }) => [date.getDate(), entries.length])).toEqual([[15, 2], [16, 2]])
    })

    describe('next dose', () => {
        const [medication] = buildMedications({ name: 'A' })
        const nextAt = (hours: number, minutes: number, source = medication) => {
            const { next, missedCount } = getNextDose(getTimeline([source]), new Date(2024, 0, 15, hours, minutes))
            return [next?.dose.id, missedCount]
        }

        it.each([
            [7, 0, 'dose-1', 0],
            [9, 0, 'dose-1', 0],
            [9, 1, 'dose-2', 1],
            [30, 0, undefined, 3],
        ])('should allow one hour of delay at %i:%i', (hours, minutes, id, missed) => {
            expect(nextAt(hours, minutes)).toEqual([id, missed])
        })

        it('should skip the taken doses', () => {
            expect(nextAt(7, 0, toggleDose(medication, 'dose-1'))).toEqual(['dose-2', 0])
        })
    })
})
