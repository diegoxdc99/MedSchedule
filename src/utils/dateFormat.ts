import { format } from 'date-fns'
import { es, enUS } from 'date-fns/locale'

/**
 * Format a day with its weekday. The year is only shown when it is not the current one.
 */
export function formatDay(date: Date, language: string, now: Date): string {
    return new Intl.DateTimeFormat(language, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    }).format(date)
}

/**
 * Format a time to 12h or 24h format.
 */
export function formatTime(date: Date, use24h: boolean): string {
    if (use24h) {
        return format(date, 'HH:mm')
    }
    return format(date, 'hh:mm a')
}

/**
 * Format the estimated end date for display.
 */
export function formatEstimatedEnd(date: Date, language: string, use24h: boolean): string {
    const day = language === 'es' ? format(date, 'd MMM', { locale: es }) : format(date, 'MMM d', { locale: enUS })
    return `${day}, ${formatTime(date, use24h)}`
}

/**
 * Format a date for the value of a date input.
 */
export function toDateValue(date: Date): string {
    return format(date, 'yyyy-MM-dd')
}

/**
 * Format a time for the value of a time input.
 */
export function toTimeValue(date: Date): string {
    return format(date, 'HH:mm')
}
