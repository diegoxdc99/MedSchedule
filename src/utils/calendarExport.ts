import { type Dose } from './doseCalculator'

/**
 * Generate a complete ICS file content for all doses.
 */
export function generateIcsContent(
    doses: Dose[],
    medicationName: string,
    patientName: string
): string {
    const events = doses.map((dose) => {
        const start = formatIcsDate(dose.dateTime)
        const end = formatIcsDate(new Date(dose.dateTime.getTime() + 15 * 60 * 1000))
        const description = patientName
            ? `Medication: ${medicationName}\\nPatient: ${patientName}\\nDose #${dose.number}`
            : `Medication: ${medicationName}\\nDose #${dose.number}`

        return [
            'BEGIN:VEVENT',
            `DTSTART:${start}`,
            `DTEND:${end}`,
            `SUMMARY:💊 ${medicationName} - Dose #${dose.number}`,
            `DESCRIPTION:${description}`,
            `UID:medschedule-${dose.id}-${Date.now()}@medschedule`,
            'STATUS:CONFIRMED',
            `BEGIN:VALARM`,
            `TRIGGER:-PT5M`,
            `ACTION:DISPLAY`,
            `DESCRIPTION:Time to take ${medicationName}`,
            `END:VALARM`,
            'END:VEVENT',
        ].join('\r\n')
    })

    return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//MedSchedule Pro//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        ...events,
        'END:VCALENDAR',
    ].join('\r\n')
}

/**
 * Format Date to ICS format.
 */
function formatIcsDate(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0')
    return (
        date.getFullYear().toString() +
        pad(date.getMonth() + 1) +
        pad(date.getDate()) +
        'T' +
        pad(date.getHours()) +
        pad(date.getMinutes()) +
        pad(date.getSeconds())
    )
}

/**
 * Download an ICS file.
 */
export function downloadIcsFile(
    doses: Dose[],
    medicationName: string,
    patientName: string
): void {
    const content = generateIcsContent(doses, medicationName, patientName)
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${medicationName.replace(/\s+/g, '_')}_schedule.ics`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
}
