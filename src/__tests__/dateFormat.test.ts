import { describe, it, expect } from 'vitest'
import { formatDay, formatTime, formatEstimatedEnd } from '../utils/dateFormat'

describe('dateFormat', () => {
    const date = new Date(2024, 0, 15, 14, 30, 0) // Jan 15, 2024 2:30 PM

    describe('formatDay', () => {
        it('should show the year only when it is not the current one', () => {
            expect(formatDay(date, 'en', new Date(2024, 5, 1))).toBe('Monday, January 15')
            expect(formatDay(date, 'es', new Date(2024, 5, 1))).toMatch(/^lunes,? 15 de enero$/)
            expect(formatDay(date, 'en', new Date(2025, 5, 1))).toBe('Monday, January 15, 2024')
        })
    })

    describe('formatTime', () => {
        it('should format time in 12h format', () => {
            const result = formatTime(date, false)
            expect(result).toContain('02:30')
            expect(result.toLowerCase()).toContain('pm')
        })

        it('should format time in 24h format', () => {
            const result = formatTime(date, true)
            expect(result).toBe('14:30')
        })

        it('should format AM times correctly in 12h', () => {
            const morning = new Date(2024, 0, 15, 8, 0, 0)
            const result = formatTime(morning, false)
            expect(result).toContain('08:00')
            expect(result.toLowerCase()).toContain('am')
        })
    })

    describe('formatEstimatedEnd', () => {
        it('should format estimated end date in English', () => {
            const result = formatEstimatedEnd(date, 'en', false)
            expect(result).toMatch(/^Jan 15, \d{2}:\d{2} (AM|PM)$/)
        })

        it('should format estimated end date in Spanish', () => {
            const result = formatEstimatedEnd(date, 'es', false)
            expect(result).toContain('ene')
        })

        it('should use the 24h format when selected', () => {
            expect(formatEstimatedEnd(date, 'en', true)).toMatch(/^Jan 15, \d{2}:\d{2}$/)
        })
    })
})
