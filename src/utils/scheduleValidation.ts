import { type ScheduleInput } from './doseCalculator'

export const MAX_INTERVAL_HOURS = 8760
export const MAX_DOSES = 1000
const MIN_YEAR = 2000
const MAX_YEAR = 2100

export interface ScheduleForm extends ScheduleInput {
    medicationName: string
}

export type ScheduleField = 'medicationName' | 'startDate' | 'startTime' | 'intervalHours' | 'durationValue'

/** Translation key of the message for each invalid field, in form order. */
export type ScheduleErrors = Partial<Record<ScheduleField, string>>

const isWholePositive = (value: number): boolean => Number.isSafeInteger(value) && value > 0

function isValidInterval(hours: number): boolean {
    return hours > 0 && hours <= MAX_INTERVAL_HOURS
}

function isValidDate(value: string): boolean {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
    if (!match) return false
    const [year, month, day] = match.slice(1).map(Number)
    // Date accepts days like February 30 and moves them to the next month
    const isRealDay = new Date(year, month - 1, day).getDate() === day && month >= 1 && month <= 12
    return isRealDay && year >= MIN_YEAR && year <= MAX_YEAR
}

function isValidTime(value: string): boolean {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

function countDoses({ durationType, durationValue, intervalHours }: ScheduleInput): number {
    return durationType === 'days' ? Math.ceil((durationValue * 24) / intervalHours) : durationValue
}

/**
 * Check a schedule form without generating it, so huge values are rejected cheaply.
 * `otherDoses` are the ones already in the schedule, which share the same limit.
 */
export function validateSchedule(form: ScheduleForm, otherDoses = 0): ScheduleErrors {
    const errors: ScheduleErrors = {}

    if (!form.medicationName.trim()) errors.medicationName = 'validation.medicationRequired'
    if (!isValidDate(form.startDate)) errors.startDate = 'validation.invalidDate'
    if (!isValidTime(form.startTime)) errors.startTime = 'validation.invalidTime'
    if (!isValidInterval(form.intervalHours)) errors.intervalHours = 'validation.invalidInterval'

    if (!isWholePositive(form.durationValue)) {
        errors.durationValue = 'validation.invalidDuration'
    } else if (!errors.intervalHours && countDoses(form) + otherDoses > MAX_DOSES) {
        errors.durationValue = 'validation.tooManyDoses'
    }

    return errors
}
