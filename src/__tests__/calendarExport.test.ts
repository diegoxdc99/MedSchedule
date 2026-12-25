import { describe, it, expect, vi } from 'vitest'
import { generateIcsContent, downloadIcsFile } from '../utils/calendarExport'
import { type Dose } from '../utils/doseCalculator'
import { type Medication } from '../utils/medications'
import { buildMedications, scheduleInput } from '../test/schedule'
import i18n from '../i18n'

const en = i18n.getFixedT('en')
const es = i18n.getFixedT('es')

const makeDose = (id: number, hours: number, taken = false): Dose => ({
    id: `dose-${id}`,
    number: id,
    dateTime: new Date(2024, 0, 15, hours, 0, 0),
    taken,
})

const withDoses = (name: string, ...doses: Dose[]): Medication[] => [{ ...scheduleInput, id: 'med-1', name, doses }]

describe('calendarExport', () => {
    describe('generateIcsContent', () => {
        it('should generate valid ICS content', () => {
            const doses = [makeDose(1, 8), makeDose(2, 16)]
            const ics = generateIcsContent(withDoses('Amoxicillin', ...doses), 'John', en)
            expect(ics).toContain('BEGIN:VCALENDAR')
            expect(ics).toContain('END:VCALENDAR')
            expect(ics).toContain('BEGIN:VEVENT')
            expect(ics).toContain('END:VEVENT')
            expect(ics).toContain('Amoxicillin')
            expect(ics).toContain('PRODID:-//MedSchedule Pro//EN')
        })

        it('should generate alarm events', () => {
            const doses = [makeDose(1, 8)]
            const ics = generateIcsContent(withDoses('Med', ...doses), 'Pat', en)
            expect(ics).toContain('BEGIN:VALARM')
            expect(ics).toContain('TRIGGER:-PT5M')
            expect(ics).toContain('END:VALARM')
        })

        it('should work without patient name', () => {
            const doses = [makeDose(1, 8)]
            const ics = generateIcsContent(withDoses('Med', ...doses), '', en)
            expect(ics).toContain('Med')
            expect(ics).not.toContain('Patient')
        })

        it('should include dose numbers', () => {
            const doses = [makeDose(1, 8), makeDose(2, 16)]
            const ics = generateIcsContent(withDoses('Med', ...doses), '', en)
            expect(ics).toContain('Dose #1')
            expect(ics).toContain('Dose #2')
        })

        it('should escape special characters in user text', () => {
            const ics = generateIcsContent(withDoses('Vitamin B1, B6; B12\\x', makeDose(1, 8)), 'Ana\nEND:VEVENT', en)
            expect(ics).toContain('SUMMARY:💊 Vitamin B1\\, B6\\; B12\\\\x - Dose #1')
            expect(ics).toContain('Patient: Ana\\nEND:VEVENT\\nDose #1')
            expect(ics.split('\r\n').filter((line) => line === 'END:VEVENT')).toHaveLength(1)
        })

        it('should write every text in the given language', () => {
            const ics = generateIcsContent(withDoses('Amoxicilina', makeDose(2, 8)), 'Ana', es)
            expect(ics).toContain('SUMMARY:💊 Amoxicilina - Dosis n.º 2')
            expect(ics).toContain('DESCRIPTION:Medicamento: Amoxicilina\\nPaciente: Ana\\nDosis n.º 2')
            expect(ics).toContain('DESCRIPTION:Hora de tomar Amoxicilina')
            expect(ics).not.toMatch(/Dose|Patient|Medication|Time to take/)
        })

        it('should keep names that look like translation syntax', () => {
            const name = '$t(app.title) {{number}} $& $1'
            const ics = generateIcsContent(withDoses(name, makeDose(1, 8)), '', en)
            expect(ics).toContain(`SUMMARY:💊 ${name} - Dose #1`)
        })

        it('should include every medication with unique event ids', () => {
            const ics = generateIcsContent(buildMedications({ name: 'Amoxicillin' }, { name: 'Ibuprofen' }), '', en)
            expect(ics).toContain('SUMMARY:💊 Amoxicillin - Dose #1')
            expect(ics).toContain('SUMMARY:💊 Ibuprofen - Dose #1')
            expect(new Set(ics.match(/^UID:.*$/gm)).size).toBe(6)
        })

        it('should timestamp every event in UTC', () => {
            const ics = generateIcsContent(withDoses('Med', makeDose(1, 8), makeDose(2, 16)), '', en)
            expect(ics.match(/^DTSTAMP:\d{8}T\d{6}Z\r$/gm)).toHaveLength(2)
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
            downloadIcsFile(withDoses('Amoxicillin 500mg', ...doses), 'John', en)

            expect(mockCreateObjectURL).toHaveBeenCalled()
            expect(mockClick).toHaveBeenCalled()
            expect(mockRevokeObjectURL).toHaveBeenCalled()

            mockAppendChild.mockRestore()
            mockRemoveChild.mockRestore()
            vi.restoreAllMocks()
        })
    })
})
