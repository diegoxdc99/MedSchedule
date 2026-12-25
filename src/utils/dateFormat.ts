import { format } from 'date-fns'
import { es, enUS } from 'date-fns/locale'

/**
 * Format a date to a localized date string.
 */
export function formatDate(date: Date, language: string): string {
    const locale = language === 'es' ? es : enUS
    return format(date, 'MMM dd, yyyy', { locale })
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
    const locale = language === 'es' ? es : enUS
    return `${format(date, 'MMM dd', { locale })}, ${formatTime(date, use24h)}`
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
