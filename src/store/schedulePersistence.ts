import { createJSONStorage } from 'zustand/middleware'
import { type Dose, type DurationType, type ScheduleInput } from '../utils/doseCalculator'
import { type Medication } from '../utils/medications'

export const SCHEDULE_STORAGE_KEY = 'medschedule-schedule'
export const SCHEDULE_STORAGE_VERSION = 2

export interface PersistedSchedule {
    patientName: string
    medications: Medication[]

    // Form
    medicationName: string
    startDate: string
    startTime: string
    intervalHours: number
    durationType: DurationType
    durationValue: number
    editingId: string | null
}

type Unknown<T> = Partial<Record<keyof T, unknown>>

export const scheduleStorage = createJSONStorage<PersistedSchedule>(() => localStorage)

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null
const isString = (value: unknown): value is string => typeof value === 'string'
const isDoseId = (value: unknown): value is string => isString(value) && /^dose-\d+$/.test(value)
const isMedicationId = (value: unknown): value is string => isString(value) && /^med-\d+$/.test(value)
const isDurationType = (value: unknown): value is DurationType => value === 'days' || value === 'quantity'
const isPositive = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value > 0

function parseDoses(value: unknown): Dose[] {
    if (!Array.isArray(value)) return []

    const doses: Dose[] = []
    for (const item of value as Unknown<Dose>[]) {
        // Dates are stored as ISO strings
        const dateTime = isString(item?.dateTime) ? new Date(item.dateTime) : null
        if (!dateTime || Number.isNaN(dateTime.getTime()) || !isDoseId(item.id)) return []
        doses.push({ id: item.id, number: doses.length + 1, dateTime, taken: item.taken === true })
    }
    return doses
}

function parseScheduleInput(stored: Unknown<ScheduleInput>): Partial<ScheduleInput> {
    const input: Partial<ScheduleInput> = {}
    if (isString(stored.startDate)) input.startDate = stored.startDate
    if (isString(stored.startTime)) input.startTime = stored.startTime
    if (isPositive(stored.intervalHours)) input.intervalHours = stored.intervalHours
    if (isDurationType(stored.durationType)) input.durationType = stored.durationType
    if (isPositive(stored.durationValue)) input.durationValue = stored.durationValue
    return input
}

function isCompleteInput(input: Partial<ScheduleInput>): input is ScheduleInput {
    return Object.keys(input).length === 5
}

function parseMedications(value: unknown): Medication[] {
    if (!Array.isArray(value)) return []

    const medications: Medication[] = []
    for (const item of value as unknown[]) {
        if (!isObject(item)) continue
        const stored = item as Unknown<Medication>
        const input = parseScheduleInput(stored)
        const isRepeated = medications.some(({ id }) => id === stored.id)
        if (!isMedicationId(stored.id) || isRepeated || !isString(stored.name) || !isCompleteInput(input)) continue
        medications.push({ id: stored.id, name: stored.name, ...input, doses: parseDoses(stored.doses) })
    }
    return medications
}

/**
 * Convert data saved by older versions. Version 1 had a single medication, described by the form.
 */
export function migratePersistedSchedule(value: unknown, version: number): unknown {
    if (version !== 1 || !isObject(value)) return value

    const { doses, ...form } = value as Unknown<ScheduleInput> & Record<'medicationName' | 'doses', unknown>
    if (!Array.isArray(doses) || doses.length === 0) return form

    const input = { intervalHours: 8, durationType: 'quantity', durationValue: doses.length, startDate: '', startTime: '' }
    const name = isString(form.medicationName) ? form.medicationName.trim() : ''
    const medication = { ...input, ...parseScheduleInput(form), id: 'med-1', name: name || '—', doses }
    return { ...form, medicationName: '', medications: [medication] }
}

/**
 * Read a stored schedule, ignoring anything that does not have the expected shape.
 */
export function parsePersistedSchedule(value: unknown): Partial<PersistedSchedule> {
    if (!isObject(value)) return {}
    const stored = value as Unknown<PersistedSchedule>
    const { startDate, startTime, ...input } = parseScheduleInput(stored)
    const medications = parseMedications(stored.medications)
    const schedule: Partial<PersistedSchedule> = { ...input, medications }

    if (isString(stored.medicationName)) schedule.medicationName = stored.medicationName
    if (isString(stored.patientName)) schedule.patientName = stored.patientName

    // For a new medication, "now" is a better default than an old start date
    if (medications.some(({ id }) => id === stored.editingId)) {
        Object.assign(schedule, { editingId: stored.editingId, startDate, startTime })
    }

    return schedule
}
