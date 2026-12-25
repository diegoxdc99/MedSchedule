import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { type Dose, type DurationType, type ScheduleInput, generateSchedule, getNextDoseId, removeDoseById } from '../utils/doseCalculator'
import {
    type PersistedSchedule,
    SCHEDULE_STORAGE_KEY,
    parsePersistedSchedule,
    scheduleStorage,
} from './schedulePersistence'

export interface ScheduleState {
    // Form state
    medicationName: string
    patientName: string
    startDate: string
    startTime: string
    intervalHours: number
    durationType: DurationType
    durationValue: number
    showFormErrors: boolean

    // Generated doses
    doses: Dose[]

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
    generateDoses: () => void
    toggleDoseTaken: (id: string) => void
    addManualDose: () => void
    removeDose: (id: string) => void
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

function getTodayDate(): string {
    const now = new Date()
    const y = now.getFullYear()
    const m = (now.getMonth() + 1).toString().padStart(2, '0')
    const d = now.getDate().toString().padStart(2, '0')
    return `${y}-${m}-${d}`
}

function getCurrentTime(): string {
    const now = new Date()
    const h = now.getHours().toString().padStart(2, '0')
    const m = now.getMinutes().toString().padStart(2, '0')
    return `${h}:${m}`
}

function getEmptySchedule(): PersistedSchedule {
    return {
        medicationName: '',
        patientName: '',
        startDate: getTodayDate(),
        startTime: getCurrentTime(),
        intervalHours: 8,
        durationType: 'days',
        durationValue: 5,
        doses: [],
    }
}

export const useScheduleStore = create<ScheduleState>()(
    persist(
        (set, get) => ({
            ...getEmptySchedule(),
            showFormErrors: false,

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

            generateDoses: () => {
                const state = get()
                const input: ScheduleInput = {
                    startDate: state.startDate,
                    startTime: state.startTime,
                    intervalHours: state.intervalHours,
                    durationType: state.durationType,
                    durationValue: state.durationValue,
                }
                const doses = generateSchedule(input)
                set({ doses })
            },

            toggleDoseTaken: (id) => {
                set((state) => ({
                    doses: state.doses.map((dose) =>
                        dose.id === id ? { ...dose, taken: !dose.taken } : dose
                    ),
                }))
            },

            addManualDose: () => {
                set((state) => {
                    const lastDose = state.doses[state.doses.length - 1]
                    const newDateTime = lastDose
                        ? new Date(lastDose.dateTime.getTime() + state.intervalHours * 60 * 60 * 1000)
                        : new Date()

                    const newDose: Dose = {
                        id: getNextDoseId(state.doses),
                        number: state.doses.length + 1,
                        dateTime: newDateTime,
                        taken: false,
                    }

                    return { doses: [...state.doses, newDose] }
                })
            },

            removeDose: (id) => {
                set((state) => ({ doses: removeDoseById(state.doses, id) }))
            },

            removeLastDose: () => {
                set((state) => ({
                    doses: state.doses.slice(0, -1),
                }))
            },

            clearSchedule: () => set({ ...getEmptySchedule(), showFormErrors: false }),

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
            version: 1,
            storage: scheduleStorage,
            partialize: (state) => ({
                medicationName: state.medicationName,
                patientName: state.patientName,
                startDate: state.startDate,
                startTime: state.startTime,
                intervalHours: state.intervalHours,
                durationType: state.durationType,
                durationValue: state.durationValue,
                doses: state.doses,
            }),
            merge: (persisted, current) => ({ ...current, ...parsePersistedSchedule(persisted) }),
        }
    )
)
