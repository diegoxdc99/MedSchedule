import { describe, it, expect, beforeEach } from 'vitest'
import { useScheduleStore } from '../store/useScheduleStore'
import { buildMedications, resetSchedule } from '../test/schedule'

const store = () => useScheduleStore.getState()

function addMedication(name: string) {
    store().setMedicationName(name)
    store().saveMedication()
}

describe('useScheduleStore', () => {
    beforeEach(() => resetSchedule())

    it.each([
        ['setMedicationName', 'medicationName', 'Amoxicillin'],
        ['setPatientName', 'patientName', 'John Doe'],
        ['setStartDate', 'startDate', '2024-06-15'],
        ['setStartTime', 'startTime', '14:30'],
        ['setIntervalHours', 'intervalHours', 12],
        ['setDurationType', 'durationType', 'days'],
        ['setDurationValue', 'durationValue', 10],
    ] as const)('should update the form with %s', (setter, field, value) => {
        (store()[setter] as (value: unknown) => void)(value)
        expect(store()[field]).toBe(value)
    })

    it('should add medications and leave the form ready for the next one', () => {
        store().setPatientName('Ana')
        addMedication('  Amoxicillin ')
        addMedication('Ibuprofen')

        expect(store().medications.map(({ id, name }) => [id, name])).toEqual([
            ['med-1', 'Amoxicillin'],
            ['med-2', 'Ibuprofen'],
        ])
        expect(store().medications[1].doses).toHaveLength(3)
        expect(store()).toMatchObject({ medicationName: '', patientName: 'Ana', intervalHours: 8 })
    })

    it('should edit a medication without touching the others', () => {
        addMedication('Amoxicillin')
        addMedication('Ibuprofen')
        const [first] = store().medications
        store().setIntervalHours(1)

        store().editMedication('med-2')
        expect(store()).toMatchObject({ editingId: 'med-2', medicationName: 'Ibuprofen', intervalHours: 8 })

        store().setIntervalHours(6)
        store().saveMedication()

        expect(store().medications).toHaveLength(2)
        expect(store().medications[0]).toBe(first)
        expect(store().medications[1]).toMatchObject({ id: 'med-2', name: 'Ibuprofen', intervalHours: 6 })
        expect(store().editingId).toBeNull()
    })

    it('should discard the changes when editing is cancelled', () => {
        addMedication('Amoxicillin')
        const { medications } = store()
        store().editMedication('med-1')
        store().setMedicationName('Other')
        store().cancelEdit()
        expect(store()).toMatchObject({ editingId: null, medicationName: '' })
        expect(store().medications).toBe(medications)
    })

    describe('with a draft in the form', () => {
        const draft = { medicationName: 'Draft', startDate: '2030-05-01', startTime: '10:00', intervalHours: 12 }

        beforeEach(() => {
            addMedication('Old')
            addMedication('Other')
            useScheduleStore.setState(draft)
            store().editMedication('med-1')
            expect(store()).toMatchObject({ medicationName: 'Old', startDate: '2024-01-15', intervalHours: 8 })
        })

        it.each([
            ['cancelling', () => store().cancelEdit()],
            ['saving', () => store().saveMedication()],
            ['removing the medication', () => store().removeMedication('med-1')],
            ['editing another one first', () => { store().editMedication('med-2'); store().cancelEdit() }],
        ])('should restore it after %s', (_, leave) => {
            leave()
            expect(store()).toMatchObject({ ...draft, editingId: null, draft: null })
        })

        it('should keep the changes when the same medication is edited again', () => {
            store().setMedicationName('Changed')
            store().editMedication('med-1')
            expect(store().medicationName).toBe('Changed')
        })
    })

    it('should ignore an unknown medication', () => {
        store().editMedication('med-9')
        expect(store().editingId).toBeNull()
    })

    it('should stop editing when the edited medication is removed', () => {
        addMedication('Amoxicillin')
        addMedication('Ibuprofen')
        store().editMedication('med-1')

        store().removeMedication('med-2')
        expect(store().editingId).toBe('med-1')

        store().removeMedication('med-1')
        expect(store()).toMatchObject({ editingId: null, medicationName: '', medications: [] })
    })

    it('should track doses of a single medication', () => {
        useScheduleStore.setState({ medications: buildMedications({ name: 'A' }, { name: 'B' }) })
        store().toggleDoseTaken('med-2', 'dose-1')
        expect(store().medications.map(({ doses }) => doses[0].taken)).toEqual([false, true])

        store().toggleDoseTaken('med-2', 'dose-1')
        expect(store().medications[1].doses[0].taken).toBe(false)
    })

    it('should remove a dose from the middle and renumber the rest', () => {
        useScheduleStore.setState({ medications: buildMedications({ name: 'A' }, { name: 'B' }) })
        store().removeDose('med-1', 'dose-2')
        const [first, second] = store().medications
        expect(first.doses.map(({ id, number }) => [id, number])).toEqual([['dose-1', 1], ['dose-3', 2]])
        expect(second.doses).toHaveLength(3)
    })

    it('should keep ids unique when adding a dose after removing one', () => {
        useScheduleStore.setState({ medications: buildMedications({ name: 'A' }) })
        store().removeDose('med-1', 'dose-1')
        store().addManualDose('med-1')
        expect(store().medications[0].doses.map(({ id }) => id)).toEqual(['dose-2', 'dose-3', 'dose-4'])
    })

    it('should remove the last dose of the whole schedule', () => {
        useScheduleStore.setState({
            medications: buildMedications({ name: 'A', intervalHours: 24 }, { name: 'B' }),
        })
        store().removeLastDose()
        expect(store().medications.map(({ doses }) => doses.length)).toEqual([2, 3])
    })

    it('should not fail when there is no dose to remove', () => {
        store().removeLastDose()
        expect(store().medications).toEqual([])
    })

    it('should clear everything', () => {
        addMedication('Amoxicillin')
        store().editMedication('med-1')
        store().setShowFormErrors(true)
        store().clearSchedule()
        expect(store()).toMatchObject({
            medications: [], editingId: null, medicationName: '', patientName: '', showFormErrors: false,
        })
    })

    it('should save the settings', () => {
        store().setUse24h(true)
        store().setLanguage('es')
        store().setTheme('dark')
        expect(store()).toMatchObject({ use24h: true, language: 'es', theme: 'dark' })
        expect(localStorage.getItem('medschedule-use24h')).toBe('true')
        expect(localStorage.getItem('medschedule-lang')).toBe('es')
        expect(localStorage.getItem('medschedule-theme')).toBe('dark')
        expect(document.documentElement).toHaveClass('dark')

        store().setTheme('light')
        expect(document.documentElement).not.toHaveClass('dark')
    })
})
