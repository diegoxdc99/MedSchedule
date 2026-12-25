import { createJSONStorage } from 'zustand/middleware'
import { type Dose, type DurationType } from '../utils/doseCalculator'

export const SCHEDULE_STORAGE_KEY = 'medschedule-schedule'

export interface PersistedSchedule {
    medicationName: string
    patientName: string
    startDate: string
    startTime: string
    intervalHours: number
    durationType: DurationType
    durationValue: number
    doses: Dose[]
}

export const scheduleStorage = createJSONStorage<PersistedSchedule>(() => localStorage)

const isString = (value: unknown): value is string => typeof value === 'string'
const isDoseId = (value: unknown): value is string => isString(value) && /^dose-\d+$/.test(value)
const isPositive = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value > 0

function parseDoses(value: unknown): Dose[] {
    if (!Array.isArray(value)) return []

    const doses: Dose[] = []
    for (const item of value as Partial<Record<keyof Dose, unknown>>[]) {
        // Dates are stored as ISO strings
        const dateTime = isString(item?.dateTime) ? new Date(item.dateTime) : null
        if (!dateTime || Number.isNaN(dateTime.getTime()) || !isDoseId(item.id)) return []
        doses.push({ id: item.id, number: doses.length + 1, dateTime, taken: item.taken === true })
    }
    return doses
}

/**
 * Read a stored schedule, ignoring anything that does not have the expected shape.
 */
export function parsePersistedSchedule(value: unknown): Partial<PersistedSchedule> {
    if (typeof value !== 'object' || value === null) return {}
    const stored = value as Partial<Record<keyof PersistedSchedule, unknown>>
    const schedule: Partial<PersistedSchedule> = { doses: parseDoses(stored.doses) }

    if (isString(stored.medicationName)) schedule.medicationName = stored.medicationName
    if (isString(stored.patientName)) schedule.patientName = stored.patientName
    if (isPositive(stored.intervalHours)) schedule.intervalHours = stored.intervalHours
    if (isPositive(stored.durationValue)) schedule.durationValue = stored.durationValue
    if (stored.durationType === 'days' || stored.durationType === 'quantity') {
        schedule.durationType = stored.durationType
    }

    // Without a generated schedule, "now" is a better default than an old start date
    if (schedule.doses?.length) {
        if (isString(stored.startDate)) schedule.startDate = stored.startDate
        if (isString(stored.startTime)) schedule.startTime = stored.startTime
    }

    return schedule
}
