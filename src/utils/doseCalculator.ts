export interface Dose {
    id: string
    number: number
    dateTime: Date
    taken: boolean
}

export type DurationType = 'days' | 'quantity'

export interface ScheduleInput {
    startDate: string
    startTime: string
    intervalHours: number
    durationType: DurationType
    durationValue: number
}

function parseStart(startDate: string, startTime: string): Date | null {
    const [year, month, day] = startDate.split('-').map(Number)
    const [hours, minutes] = startTime.split(':').map(Number)
    const start = new Date(year, month - 1, day, hours, minutes, 0, 0)
    return Number.isNaN(start.getTime()) ? null : start
}

/**
 * Generate doses by number of days.
 * The last valid dose must START within the last calendar day (day N),
 * so doses that would spill past 23:59 of day (startDate + days - 1) are excluded.
 */
export function generateByDays(
    startDate: string,
    startTime: string,
    intervalHours: number,
    days: number
): Dose[] {
    const start = parseStart(startDate, startTime)
    if (!start || !(days > 0) || !(intervalHours > 0)) return []

    // The duration covers exactly X * 24 hours from the start time
    const endTime = new Date(start.getTime() + days * 24 * 60 * 60 * 1000)

    const doses: Dose[] = []
    let current = new Date(start)
    let count = 1

    while (current.getTime() < endTime.getTime()) {
        doses.push({
            id: `dose-${count}`,
            number: count,
            dateTime: new Date(current),
            taken: false,
        })
        count++
        current = new Date(current.getTime() + intervalHours * 60 * 60 * 1000)
    }

    return doses
}

/**
 * Generate a fixed number of doses.
 */
export function generateByQuantity(
    startDate: string,
    startTime: string,
    intervalHours: number,
    quantity: number
): Dose[] {
    const start = parseStart(startDate, startTime)
    if (!start || !(quantity > 0) || !(intervalHours > 0)) return []

    const doses: Dose[] = []

    for (let i = 0; i < quantity; i++) {
        const doseTime = new Date(start.getTime() + i * intervalHours * 60 * 60 * 1000)
        doses.push({
            id: `dose-${i + 1}`,
            number: i + 1,
            dateTime: new Date(doseTime),
            taken: false,
        })
    }

    return doses
}

/**
 * Main schedule generator dispatcher.
 */
export function generateSchedule(input: ScheduleInput): Dose[] {
    if (input.durationType === 'days') {
        return generateByDays(input.startDate, input.startTime, input.intervalHours, input.durationValue)
    }
    return generateByQuantity(input.startDate, input.startTime, input.intervalHours, input.durationValue)
}

/**
 * Build an id that is not in use, even after doses were removed from the middle.
 */
export function getNextDoseId(doses: Dose[]): string {
    const highest = doses.reduce((max, dose) => Math.max(max, Number(dose.id.replace('dose-', ''))), 0)
    return `dose-${highest + 1}`
}

/**
 * Remove a dose and renumber the remaining ones so the sequence has no gaps.
 */
export function removeDoseById(doses: Dose[], id: string): Dose[] {
    return doses
        .filter((dose) => dose.id !== id)
        .map((dose, index) => ({ ...dose, number: index + 1 }))
}

/**
 * Get the estimated end date of a schedule configuration.
 */
export function getEstimatedEnd(input: ScheduleInput): Date | null {
    const doses = generateSchedule(input)
    if (doses.length === 0) return null
    return doses[doses.length - 1].dateTime
}
