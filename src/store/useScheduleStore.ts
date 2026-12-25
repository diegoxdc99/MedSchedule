import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { type DurationType, type ScheduleInput } from '../utils/doseCalculator'
import { toDateValue, toTimeValue } from '../utils/dateFormat'
import { type ScheduleForm } from '../utils/scheduleValidation'
import {
    type Medication,
    addDose,
    createMedication,
    getTimeline,
    removeDose,
    toggleDose,
    updateMedication,
} from '../utils/medications'
import {
    type PersistedSchedule,
    SCHEDULE_STORAGE_KEY,
    SCHEDULE_STORAGE_VERSION,
    migratePersistedSchedule,
    parsePersistedSchedule,
    scheduleStorage,
} from './schedulePersistence'

export interface ScheduleState {
    patientName: string
    medications: Medication[]

    // Form state, for a new medication or the one being edited
    editingId: string | null
    /** What the form had before editing, to restore it afterwards */
    draft: ScheduleForm | null
    medicationName: string
    startDate: string
    startTime: string
    intervalHours: number
    durationType: DurationType
    durationValue: number
    showFormErrors: boolean

    // Settings
    use24h: boolean
    theme: 'light' | 'dark'
    language: 'en' | 'es'

    // Actions
    setMedicationName: (name: string) => void
    setPatientName: (name: string) => void
    setStartDate: (date: string) => void
    setStartTime: (time: string) => void
    setIntervalHours: (hours: number) => void
    setDurationType: (type: DurationType) => void
    setDurationValue: (value: number) => void
    setShowFormErrors: (show: boolean) => void
    saveMedication: () => void
    editMedication: (id: string) => void
    cancelEdit: () => void
    removeMedication: (id: string) => void
    toggleDoseTaken: (medicationId: string, doseId: string) => void
    addManualDose: (medicationId: string) => void
    removeDose: (medicationId: string, doseId: string) => void
    removeLastDose: () => void
    clearSchedule: () => void
    setUse24h: (use24h: boolean) => void
    setTheme: (theme: 'light' | 'dark') => void
    setLanguage: (language: 'en' | 'es') => void
}

function getInitialTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined') return 'light'
    const saved = localStorage.getItem('medschedule-theme')
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function getInitialUse24h(): boolean {
    if (typeof window === 'undefined') return false
    const saved = localStorage.getItem('medschedule-use24h')
    if (saved !== null) return saved === 'true'
    return false
}

function getInitialLanguage(): 'en' | 'es' {
    if (typeof window === 'undefined') return 'en'
    const saved = localStorage.getItem('medschedule-lang')
    if (saved === 'en' || saved === 'es') return saved
    return 'en'
}

function getEmptyForm(): ScheduleForm {
    const now = new Date()
    return {
        medicationName: '',
        startDate: toDateValue(now),
        startTime: toTimeValue(now),
        intervalHours: 8,
        durationType: 'days',
        durationValue: 5,
    }
}

function getEmptySchedule() {
    return {
        patientName: '',
        medications: [],
        editingId: null,
        draft: null,
        showFormErrors: false,
        ...getEmptyForm(),
    }
}

/** Go back to the medication that was being written before editing another one. */
function leaveEditing({ draft }: ScheduleState) {
    return { editingId: null, draft: null, showFormErrors: false, ...(draft ?? getEmptyForm()) }
}

function getScheduleInput(source: ScheduleInput): ScheduleInput {
    const { startDate, startTime, intervalHours, durationType, durationValue } = source
    return { startDate, startTime, intervalHours, durationType, durationValue }
}

function replaceMedication(
    medications: Medication[],
    id: string,
    update: (medication: Medication) => Medication
): Medication[] {
    return medications.map((medication) => (medication.id === id ? update(medication) : medication))
}

export const useScheduleStore = create<ScheduleState>()(
    persist(
        (set) => ({
            ...getEmptySchedule(),

            // Settings
            use24h: getInitialUse24h(),
            theme: getInitialTheme(),
            language: getInitialLanguage(),

            // Setters
            setMedicationName: (name) => set({ medicationName: name }),
            setPatientName: (name) => set({ patientName: name }),
            setStartDate: (date) => set({ startDate: date }),
            setStartTime: (time) => set({ startTime: time }),
            setIntervalHours: (hours) => set({ intervalHours: hours }),
            setDurationType: (type) => set({ durationType: type }),
            setDurationValue: (value) => set({ durationValue: value }),
            setShowFormErrors: (show) => set({ showFormErrors: show }),

            saveMedication: () => {
                set((state) => {
                    const name = state.medicationName.trim()
                    const input = getScheduleInput(state)
                    if (state.editingId) {
                        const medications = replaceMedication(state.medications, state.editingId, (medication) =>
                            updateMedication(medication, name, input)
                        )
                        return { medications, ...leaveEditing(state) }
                    }
                    return {
                        medications: [...state.medications, createMedication(state.medications, name, input)],
                        medicationName: '',
                        showFormErrors: false,
                    }
                })
            },

            editMedication: (id) => {
                set((state) => {
                    const medication = state.medications.find((item) => item.id === id)
                    // Editing it again would discard the changes in the form
                    if (!medication || state.editingId === id) return state
                    return {
                        draft: state.editingId
                            ? state.draft
                            : { medicationName: state.medicationName, ...getScheduleInput(state) },
                        ...getScheduleInput(medication),
                        medicationName: medication.name,
                        editingId: id,
                        showFormErrors: false,
                    }
                })
            },

            cancelEdit: () => set(leaveEditing),

            removeMedication: (id) => {
                set((state) => ({
                    medications: state.medications.filter((medication) => medication.id !== id),
                    ...(state.editingId === id ? leaveEditing(state) : {}),
                }))
            },

            toggleDoseTaken: (medicationId, doseId) => {
                set(({ medications }) => ({
                    medications: replaceMedication(medications, medicationId, (item) => toggleDose(item, doseId)),
                }))
            },

            addManualDose: (medicationId) => {
                set(({ medications }) => ({ medications: replaceMedication(medications, medicationId, addDose) }))
            },

            removeDose: (medicationId, doseId) => {
                set(({ medications }) => ({
                    medications: replaceMedication(medications, medicationId, (item) => removeDose(item, doseId)),
                }))
            },

            removeLastDose: () => {
                set(({ medications }) => {
                    const last = getTimeline(medications).pop()
                    if (!last) return { medications }
                    return {
                        medications: replaceMedication(medications, last.medication.id, (item) =>
                            removeDose(item, last.dose.id)
                        ),
                    }
                })
            },

            clearSchedule: () => set(getEmptySchedule()),

            setUse24h: (use24h) => {
                localStorage.setItem('medschedule-use24h', String(use24h))
                set({ use24h })
            },

            setTheme: (theme) => {
                localStorage.setItem('medschedule-theme', theme)
                if (theme === 'dark') {
                    document.documentElement.classList.add('dark')
                } else {
                    document.documentElement.classList.remove('dark')
                }
                set({ theme })
            },

            setLanguage: (language) => {
                localStorage.setItem('medschedule-lang', language)
                set({ language })
            },
        }),
        {
            name: SCHEDULE_STORAGE_KEY,
            version: SCHEDULE_STORAGE_VERSION,
            storage: scheduleStorage,
            partialize: (state) => ({
                patientName: state.patientName,
                medications: state.medications,
                editingId: state.editingId,
                medicationName: state.medicationName,
                startDate: state.startDate,
                startTime: state.startTime,
                intervalHours: state.intervalHours,
                durationType: state.durationType,
                durationValue: state.durationValue,
            }),
            migrate: (persisted, version) =>
                migratePersistedSchedule(persisted, version) as PersistedSchedule,
            merge: (persisted, current) => ({ ...current, ...parsePersistedSchedule(persisted) }),
        }
    )
)
