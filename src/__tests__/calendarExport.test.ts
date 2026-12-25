import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
    buildGoogleCalendarUrl,
    generateIcsContent,
    downloadIcsFile,
    openGoogleCalendar,
    buildOutlookUrl,
    openOutlookCalendar,
    exportToPdf,
} from '../utils/calendarExport'
import { type Dose } from '../utils/doseCalculator'

const { mockSave, mockAutoTable } = vi.hoisted(() => ({
    mockSave: vi.fn(),
    mockAutoTable: vi.fn(),
}))

// jsPDF resolves to its Node build under Vitest, where save() writes to disk
vi.mock('jspdf', () => ({
    jsPDF: vi.fn(function () {
        return {
            save: mockSave,
            text: vi.fn(),
            setFillColor: vi.fn(),
            rect: vi.fn(),
            setTextColor: vi.fn(),
            setFontSize: vi.fn(),
            setFont: vi.fn(),
            setPage: vi.fn(),
            getNumberOfPages: () => 1,
            internal: {
                pageSize: { getWidth: () => 210, getHeight: () => 297 },
            },
        }
    }),
}))

vi.mock('jspdf-autotable', () => ({ default: mockAutoTable }))

const makeDose = (id: number, hours: number, taken = false): Dose => ({
    id: `dose-${id}`,
    number: id,
    dateTime: new Date(2024, 0, 15, hours, 0, 0),
    taken,
})

describe('calendarExport', () => {
    describe('buildGoogleCalendarUrl', () => {
        it('should build a valid Google Calendar URL', () => {
            const dose = makeDose(1, 8)
            const url = buildGoogleCalendarUrl(dose, 'Amoxicillin', 'John')
            expect(url).toContain('calendar.google.com')
            expect(url).toContain('TEMPLATE')
            expect(url).toContain('Amoxicillin')
        })

        it('should include patient name in details if provided', () => {
            const dose = makeDose(1, 8)
            const url = buildGoogleCalendarUrl(dose, 'Aspirin', 'Jane Doe')
            expect(url).toContain('Jane')
        })

        it('should work without patient name', () => {
            const dose = makeDose(1, 8)
            const url = buildGoogleCalendarUrl(dose, 'Aspirin', '')
            expect(url).toContain('Aspirin')
            expect(url).not.toContain('Patient')
        })
    })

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

    describe('openGoogleCalendar', () => {
        it('should open window with Google Calendar URL', () => {
            const mockOpen = vi.fn()
            vi.stubGlobal('open', mockOpen)

            const doses = [makeDose(1, 8)]
            openGoogleCalendar(doses, 'Med', 'Pat')

            expect(mockOpen).toHaveBeenCalledWith(
                expect.stringContaining('calendar.google.com'),
                '_blank'
            )

            vi.unstubAllGlobals()
        })

        it('should not open window for empty doses', () => {
            const mockOpen = vi.fn()
            vi.stubGlobal('open', mockOpen)

            openGoogleCalendar([], 'Med', 'Pat')

            expect(mockOpen).not.toHaveBeenCalled()

            vi.unstubAllGlobals()
        })
    })

    describe('buildOutlookUrl', () => {
        it('should build a valid Outlook URL', () => {
            const dose = makeDose(1, 8)
            const url = buildOutlookUrl(dose, 'Amoxicillin', 'John')
            expect(url).toContain('outlook.office.com')
            expect(url).toContain('Amoxicillin')
        })

        it('should work without patient name', () => {
            const dose = makeDose(1, 8)
            const url = buildOutlookUrl(dose, 'Med', '')
            expect(url).toContain('Med')
            expect(url).not.toContain('Patient')
        })
    })

    describe('openOutlookCalendar', () => {
        it('should open window with Outlook URL', () => {
            const mockOpen = vi.fn()
            vi.stubGlobal('open', mockOpen)

            const doses = [makeDose(1, 8)]
            openOutlookCalendar(doses, 'Med', 'Pat')

            expect(mockOpen).toHaveBeenCalledWith(
                expect.stringContaining('outlook.office.com'),
                '_blank'
            )

            vi.unstubAllGlobals()
        })

        it('should not open window for empty doses', () => {
            const mockOpen = vi.fn()
            vi.stubGlobal('open', mockOpen)

            openOutlookCalendar([], 'Med', 'Pat')

            expect(mockOpen).not.toHaveBeenCalled()

            vi.unstubAllGlobals()
        })
    })

    describe('exportToPdf', () => {
        const translations = {
            headerTitle: 'Schedule',
            medication: 'Med',
            patient: 'Patient',
            period: 'Period',
            doseNumber: '#',
            date: 'Date',
            time: 'Time',
            status: 'Status',
            taken: 'Taken',
            pending: 'Pending',
            footer: 'Stay on track!',
        }

        beforeEach(() => {
            mockSave.mockClear()
            mockAutoTable.mockClear()
        })

        it('should save a single table for 1 column', async () => {
            const doses = [makeDose(1, 8), makeDose(2, 16, true)]

            exportToPdf(doses, 'Amoxicillin 500', 'John', 1, false, 'en', translations)

            await vi.waitFor(() =>
                expect(mockSave).toHaveBeenCalledWith('Amoxicillin_500_schedule.pdf')
            )
            expect(mockAutoTable).toHaveBeenCalledTimes(1)
            expect(mockAutoTable.mock.calls[0][1].body).toHaveLength(2)
        })

        it('should split doses into two tables for 2 columns', async () => {
            const doses = [makeDose(1, 8), makeDose(2, 16)]

            exportToPdf(doses, 'Med', '', 2, true, 'es', translations)

            await vi.waitFor(() => expect(mockSave).toHaveBeenCalledWith('Med_schedule.pdf'))
            expect(mockAutoTable).toHaveBeenCalledTimes(2)
        })
    })
})
