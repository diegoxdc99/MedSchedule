import { type TFunction } from 'i18next'
import { type Medication } from './medications'

/**
 * Escape user text for ICS values (RFC 5545, section 3.3.11).
 */
function escapeIcsText(text: string): string {
    return text.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n')
}

/**
 * Generate a complete ICS file content for every medication, in the language of `t`.
 */
export function generateIcsContent(
    medications: Medication[],
    patientName: string,
    t: TFunction
): string {
    const createdAt = `${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`

    const events = medications.flatMap(({ id, name, doses }) => doses.map((dose) => {
        const start = formatIcsDate(dose.dateTime)
        const end = formatIcsDate(new Date(dose.dateTime.getTime() + 15 * 60 * 1000))
        const description = [
            t('calendar.medication', { name }),
            ...(patientName ? [t('calendar.patient', { name: patientName })] : []),
            t('calendar.dose', { number: dose.number }),
        ].join('\n')

        return [
            'BEGIN:VEVENT',
            `DTSTAMP:${createdAt}`,
            `DTSTART:${start}`,
            `DTEND:${end}`,
            `SUMMARY:${escapeIcsText(t('calendar.summary', { name, number: dose.number }))}`,
            `DESCRIPTION:${escapeIcsText(description)}`,
            `UID:medschedule-${id}-${dose.id}-${Date.now()}@medschedule`,
            'STATUS:CONFIRMED',
            `BEGIN:VALARM`,
            `TRIGGER:-PT5M`,
            `ACTION:DISPLAY`,
            `DESCRIPTION:${escapeIcsText(t('calendar.reminder', { name }))}`,
            `END:VALARM`,
            'END:VEVENT',
        ].join('\r\n')
    }))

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
 * Download an ICS file, named after the medication when there is only one.
 */
export function downloadIcsFile(
    medications: Medication[],
    patientName: string,
    t: TFunction
): void {
    const content = generateIcsContent(medications, patientName, t)
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = medications.length === 1 ? `${medications[0].name.replace(/\s+/g, '_')}_schedule.ics` : 'schedule.ics'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
}
