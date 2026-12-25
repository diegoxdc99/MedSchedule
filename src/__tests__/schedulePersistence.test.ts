import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SCHEDULE_STORAGE_KEY, parsePersistedSchedule } from '../store/schedulePersistence'

// Import a fresh store, as a page reload would
async function loadStore() {
    vi.resetModules()
    const { useScheduleStore } = await import('../store/useScheduleStore')
    return useScheduleStore
}

const storedDose = { id: 'dose-1', number: 1, dateTime: '2024-01-15T08:00:00.000Z', taken: true }

describe('schedule persistence', () => {
    beforeEach(() => {
        localStorage.clear()
    })

    it('should restore the form and tracked doses after a reload', async () => {
        const before = await loadStore()
        before.setState({ startDate: '2024-01-15', startTime: '08:00', durationType: 'quantity', durationValue: 3 })
        before.getState().setMedicationName('Amoxicillin')
        before.getState().generateDoses()
        before.getState().toggleDoseTaken('dose-2')

        const after = await loadStore()

        expect(after).not.toBe(before)
        expect(after.getState().medicationName).toBe('Amoxicillin')
        expect(after.getState().startDate).toBe('2024-01-15')
        expect(after.getState().doses).toEqual(before.getState().doses)
        expect(after.getState().doses[1].taken).toBe(true)
        expect(after.getState().doses[0].dateTime).toBeInstanceOf(Date)
    })

    it('should stay empty after clearing and reloading', async () => {
        const before = await loadStore()
        before.getState().setPatientName('John')
        before.getState().generateDoses()
        before.getState().clearSchedule()

        const after = await loadStore()

        expect(after.getState().patientName).toBe('')
        expect(after.getState().doses).toEqual([])
        expect(localStorage.getItem(SCHEDULE_STORAGE_KEY)).not.toContain('John')
    })

    it('should restore the saved settings', async () => {
        localStorage.setItem('medschedule-theme', 'dark')
        localStorage.setItem('medschedule-use24h', 'true')
        localStorage.setItem('medschedule-lang', 'es')

        const { theme, use24h, language } = (await loadStore()).getState()

        expect({ theme, use24h, language }).toEqual({ theme: 'dark', use24h: true, language: 'es' })
    })

    it('should start with defaults when the stored value is not valid JSON', async () => {
        localStorage.setItem(SCHEDULE_STORAGE_KEY, '{broken')
        const store = await loadStore()
        expect(store.getState().doses).toEqual([])
        expect(store.getState().intervalHours).toBe(8)
    })

    it.each([null, undefined, 'text', 42])('should ignore %s as a schedule', (value) => {
        expect(parsePersistedSchedule(value)).toEqual({})
    })

    it('should ignore fields with the wrong type', () => {
        const schedule = parsePersistedSchedule({
            medicationName: 1,
            patientName: null,
            startDate: 5,
            startTime: false,
            intervalHours: 0,
            durationType: 'weeks',
            durationValue: 'five',
            doses: [storedDose],
        })
        expect(Object.keys(schedule)).toEqual(['doses'])
    })

    it.each([
        ['a list that is not an array', 'nope'],
        ['a null dose', [null]],
        ['an invalid date', [{ ...storedDose, dateTime: 'not a date' }]],
        ['a malformed id', [{ ...storedDose, id: 'dose-x' }]],
    ])('should drop doses with %s', (_, doses) => {
        expect(parsePersistedSchedule({ doses }).doses).toEqual([])
    })

    it('should not restore the start date when there are no doses', () => {
        const schedule = parsePersistedSchedule({ startDate: '2024-01-15', startTime: '08:00', doses: [] })
        expect(schedule).toEqual({ doses: [] })
    })
})
