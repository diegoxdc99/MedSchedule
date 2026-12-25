import { describe, it, expect, vi } from 'vitest'
import { generateIcsContent, downloadIcsFile } from '../utils/calendarExport'
import { type Dose } from '../utils/doseCalculator'

const makeDose = (id: number, hours: number, taken = false): Dose => ({
    id: `dose-${id}`,
    number: id,
    dateTime: new Date(2024, 0, 15, hours, 0, 0),
    taken,
})

describe('calendarExport', () => {
    describe('generateIcsContent', () => {
        it('should generate valid ICS content', () => {
            const doses = [makeDose(1, 8), makeDose(2, 16)]
            const ics = generateIcsContent(doses, 'Amoxicillin', 'John')
            expect(ics).toContain('BEGIN:VCALENDAR')
            expect(ics).toContain('END:VCALENDAR')
            expect(ics).toContain('BEGIN:VEVENT')
            expect(ics).toContain('END:VEVENT')
            expect(ics).toContain('Amoxicillin')
            expect(ics).toContain('PRODID:-//MedSchedule Pro//EN')
        })

        it('should generate alarm events', () => {
            const doses = [makeDose(1, 8)]
            const ics = generateIcsContent(doses, 'Med', 'Pat')
            expect(ics).toContain('BEGIN:VALARM')
            expect(ics).toContain('TRIGGER:-PT5M')
            expect(ics).toContain('END:VALARM')
        })

        it('should work without patient name', () => {
            const doses = [makeDose(1, 8)]
            const ics = generateIcsContent(doses, 'Med', '')
            expect(ics).toContain('Med')
            expect(ics).not.toContain('Patient')
        })

        it('should include dose numbers', () => {
            const doses = [makeDose(1, 8), makeDose(2, 16)]
            const ics = generateIcsContent(doses, 'Med', '')
            expect(ics).toContain('Dose #1')
            expect(ics).toContain('Dose #2')
        })
    })

    describe('downloadIcsFile', () => {
        it('should create and trigger download', () => {
            const mockClick = vi.fn()
            const mockAppendChild = vi.spyOn(document.body, 'appendChild').mockImplementation(() => document.createElement('a'))
            const mockRemoveChild = vi.spyOn(document.body, 'removeChild').mockImplementation(() => document.createElement('a'))
            const mockCreateObjectURL = vi.fn(() => 'blob:test-url')
            const mockRevokeObjectURL = vi.fn()

            globalThis.URL.createObjectURL = mockCreateObjectURL
            globalThis.URL.revokeObjectURL = mockRevokeObjectURL

            const originalCreateElement = document.createElement.bind(document)
            vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
                const el = originalCreateElement(tag)
                if (tag === 'a') {
                    Object.defineProperty(el, 'click', { value: mockClick })
                }
                return el
            })

            const doses = [makeDose(1, 8)]
            downloadIcsFile(doses, 'Amoxicillin 500mg', 'John')

            expect(mockCreateObjectURL).toHaveBeenCalled()
            expect(mockClick).toHaveBeenCalled()
            expect(mockRevokeObjectURL).toHaveBeenCalled()

            mockAppendChild.mockRestore()
            mockRemoveChild.mockRestore()
            vi.restoreAllMocks()
        })
    })
})
