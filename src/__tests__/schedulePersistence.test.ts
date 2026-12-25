import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SCHEDULE_STORAGE_KEY, migratePersistedSchedule, parsePersistedSchedule } from '../store/schedulePersistence'
import { scheduleInput } from '../test/schedule'

// Import a fresh store, as a page reload would
async function loadStore() {
    vi.resetModules()
    const { useScheduleStore } = await import('../store/useScheduleStore')
    return useScheduleStore
}

const save = (state: unknown, version: number) =>
    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify({ state, version }))

const storedDose = { id: 'dose-1', number: 1, dateTime: '2024-01-15T08:00:00.000Z', taken: true }
const storedMedication = { ...scheduleInput, id: 'med-1', name: 'Amoxicillin', doses: [storedDose] }

describe('schedule persistence', () => {
    beforeEach(() => {
        localStorage.clear()
    })

    it('should restore the medications and tracked doses after a reload', async () => {
        const before = await loadStore()
        before.setState({ ...scheduleInput, patientName: 'Ana' })
        for (const name of ['Amoxicillin', 'Ibuprofen']) {
            before.getState().setMedicationName(name)
            before.getState().saveMedication()
        }
        before.getState().toggleDoseTaken('med-2', 'dose-2')

        const after = await loadStore()

        expect(after).not.toBe(before)
        expect(after.getState().medications).toEqual(before.getState().medications)
        expect(after.getState().medications[1].doses[1].taken).toBe(true)
        expect(after.getState().medications[0].doses[0].dateTime).toBeInstanceOf(Date)
        expect(after.getState().patientName).toBe('Ana')
    })

    it('should continue editing after a reload', async () => {
        save({ ...scheduleInput, medications: [storedMedication], editingId: 'med-1', medicationName: 'Amox' }, 2)
        const store = await loadStore()
        expect(store.getState()).toMatchObject({ editingId: 'med-1', medicationName: 'Amox', startDate: '2024-01-15' })
    })

    it('should save which medication is being edited', async () => {
        const before = await loadStore()
        before.setState(scheduleInput)
        before.getState().setMedicationName('Amoxicillin')
        before.getState().saveMedication()
        before.getState().editMedication('med-1')

        const after = await loadStore()
        expect(after.getState()).toMatchObject({ editingId: 'med-1', medicationName: 'Amoxicillin' })

        // The draft is not saved, so the form starts now instead of on the old date
        after.getState().cancelEdit()
        expect(after.getState().medicationName).toBe('')
        expect(after.getState().startDate).not.toBe('2024-01-15')
    })

    it('should start a new medication now, not on an old date', async () => {
        save({ ...scheduleInput, medications: [storedMedication], editingId: null }, 2)
        const store = await loadStore()
        expect(store.getState().medications).toHaveLength(1)
        expect(store.getState().startDate).not.toBe('2024-01-15')
        expect(store.getState().editingId).toBeNull()
    })

    it('should stay empty after clearing and reloading', async () => {
        const before = await loadStore()
        before.getState().setPatientName('John')
        before.getState().saveMedication()
        before.getState().clearSchedule()

        const after = await loadStore()

        expect(after.getState()).toMatchObject({ patientName: '', medications: [] })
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
        expect(store.getState()).toMatchObject({ medications: [], intervalHours: 8 })
    })

    describe('data from version 1', () => {
        const at = (hours: number, id: number) => ({
            id: `dose-${id}`, number: id, dateTime: new Date(2024, 0, 15, hours).toISOString(), taken: id === 1,
        })
        const version1 = {
            ...scheduleInput, medicationName: 'Amoxicillin', patientName: 'Ana', doses: [at(8, 1), at(16, 2), at(24, 3)],
        }

        it('should become the first medication, with its progress', async () => {
            save(version1, 1)
            const { medications, medicationName, patientName } = (await loadStore()).getState()
            expect(medications).toMatchObject([
                { ...scheduleInput, id: 'med-1', name: 'Amoxicillin', doses: [{ taken: true }, { taken: false }, {}] },
            ])
            expect(medications[0].doses[2].dateTime).toEqual(new Date(2024, 0, 16))
            expect({ medicationName, patientName }).toEqual({ medicationName: '', patientName: 'Ana' })
        })

        it('should take the settings from the doses, not from a form changed later', async () => {
            // A dose was removed from the middle too, which leaves a longer gap
            const doses = [at(8, 1), at(16, 2), at(32, 4), at(40, 5)]
            save({ ...version1, startDate: '', startTime: '', intervalHours: 12, durationType: 'days', doses }, 1)
            const [medication] = (await loadStore()).getState().medications
            expect(medication).toMatchObject({ ...scheduleInput, durationValue: 4 })
        })

        it('should stay in the form when nothing was generated', async () => {
            save({ ...version1, doses: [] }, 1)
            const store = await loadStore()
            expect(store.getState()).toMatchObject({ medications: [], medicationName: 'Amoxicillin' })
        })

        it.each([[12, 12], [null, 8]])('should use the form interval %s for a single dose', async (interval, expected) => {
            save({ ...version1, medicationName: ' ', intervalHours: interval, doses: [at(8, 1)] }, 1)
            const [medication] = (await loadStore()).getState().medications
            expect(medication).toMatchObject({ name: '—', intervalHours: expected, durationValue: 1 })
        })

        it.each([null, 'text'])('should ignore %s', (value) => {
            expect(parsePersistedSchedule(migratePersistedSchedule(value, 1))).toEqual({})
        })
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
            editingId: 'med-7',
            medications: 'nope',
        })
        expect(schedule).toEqual({ medications: [] })
    })

    it.each([
        ['null', null],
        ['a malformed id', { ...storedMedication, id: 'x' }],
        ['a repeated id', { ...storedMedication, id: 'med-1' }],
        ['no name', { ...storedMedication, id: 'med-2', name: undefined }],
        ['an invalid interval', { ...storedMedication, id: 'med-2', intervalHours: -1 }],
    ])('should only drop the medication with %s', (_, broken) => {
        const { medications } = parsePersistedSchedule({ medications: [storedMedication, broken] })
        expect(medications?.map(({ name }) => name)).toEqual(['Amoxicillin'])
    })

    it.each([
        ['a list that is not an array', 'nope'],
        ['a null dose', [null]],
        ['an invalid date', [{ ...storedDose, dateTime: 'not a date' }]],
        ['a malformed id', [{ ...storedDose, id: 'dose-x' }]],
    ])('should drop doses with %s', (_, doses) => {
        const { medications } = parsePersistedSchedule({ medications: [{ ...storedMedication, doses }] })
        expect(medications?.[0].doses).toEqual([])
    })
})
