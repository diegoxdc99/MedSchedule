import { startOfDay } from 'date-fns'
import { type Dose, type ScheduleInput, generateSchedule, getNextDoseId, removeDoseById } from './doseCalculator'

/** A medication with the settings that generated its doses, sorted by time. */
export interface Medication extends ScheduleInput {
    id: string
    name: string
    doses: Dose[]
}

export interface TimelineEntry {
    medication: Medication
    /** Position of the medication in the schedule */
    medicationIndex: number
    dose: Dose
}

export function createMedication(medications: Medication[], name: string, input: ScheduleInput): Medication {
    const highest = medications.reduce((max, { id }) => Math.max(max, Number(id.replace('med-', ''))), 0)
    return { id: `med-${highest + 1}`, name, ...input, doses: generateSchedule(input) }
}

export function hasSameSchedule(a: ScheduleInput, b: ScheduleInput): boolean {
    return (
        a.startDate === b.startDate &&
        a.startTime === b.startTime &&
        a.intervalHours === b.intervalHours &&
        a.durationType === b.durationType &&
        a.durationValue === b.durationValue
    )
}

/**
 * Apply new settings. The doses, with their progress, are only replaced if the schedule changed.
 */
export function updateMedication(medication: Medication, name: string, input: ScheduleInput): Medication {
    if (hasSameSchedule(medication, input)) return { ...medication, name }
    return { ...medication, name, ...input, doses: generateSchedule(input) }
}

/**
 * Add a dose one interval after the last one.
 */
export function addDose(medication: Medication): Medication {
    const { doses, intervalHours } = medication
    const last = doses[doses.length - 1]
    const dateTime = last ? new Date(last.dateTime.getTime() + intervalHours * 60 * 60 * 1000) : new Date()
    const dose: Dose = { id: getNextDoseId(doses), number: doses.length + 1, dateTime, taken: false }
    return { ...medication, doses: [...doses, dose] }
}

export function removeDose(medication: Medication, doseId: string): Medication {
    return { ...medication, doses: removeDoseById(medication.doses, doseId) }
}

export function toggleDose(medication: Medication, doseId: string): Medication {
    return {
        ...medication,
        doses: medication.doses.map((dose) => (dose.id === doseId ? { ...dose, taken: !dose.taken } : dose)),
    }
}

/** Whether the schedule already has a medication with this name, ignoring case. */
export function hasMedicationNamed(medications: Medication[], name: string): boolean {
    const wanted = name.trim().toLowerCase()
    return medications.some((medication) => medication.name.toLowerCase() === wanted)
}

export function countTaken(medication: Medication): number {
    return medication.doses.filter((dose) => dose.taken).length
}

export function countAllDoses(medications: Medication[]): number {
    return medications.reduce((total, { doses }) => total + doses.length, 0)
}

/**
 * Merge the doses of every medication by time. Doses at the same time keep the medication order.
 */
export function getTimeline(medications: Medication[]): TimelineEntry[] {
    return medications
        .flatMap((medication, medicationIndex) =>
            medication.doses.map((dose) => ({ medication, medicationIndex, dose }))
        )
        .sort((a, b) => a.dose.dateTime.getTime() - b.dose.dateTime.getTime())
}

export interface TimelineDay {
    /** Local midnight, in milliseconds */
    key: number
    date: Date
    entries: TimelineEntry[]
}

export function groupByDay(timeline: TimelineEntry[]): TimelineDay[] {
    const days: TimelineDay[] = []
    for (const entry of timeline) {
        const date = startOfDay(entry.dose.dateTime)
        const last = days[days.length - 1]
        if (last?.key === date.getTime()) last.entries.push(entry)
        else days.push({ key: date.getTime(), date, entries: [entry] })
    }
    return days
}

// A dose can be taken a while before or after its time
const GRACE_MS = 60 * 60 * 1000

export function isMissed(dose: Dose, now: Date): boolean {
    return !dose.taken && dose.dateTime.getTime() < now.getTime() - GRACE_MS
}

/** Whether it is about time to take the dose. */
export function isDue(dose: Dose, now: Date): boolean {
    return Math.abs(dose.dateTime.getTime() - now.getTime()) <= GRACE_MS
}

export function getNextDose(timeline: TimelineEntry[], now: Date): { next?: TimelineEntry; missed: TimelineEntry[] } {
    return {
        next: timeline.find(({ dose }) => !dose.taken && !isMissed(dose, now)),
        missed: timeline.filter(({ dose }) => isMissed(dose, now)),
    }
}
