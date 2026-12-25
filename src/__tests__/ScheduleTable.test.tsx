import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, render, screen, fireEvent, within } from '@testing-library/react'
import { ScheduleTable } from '../components/ScheduleTable'
import { useScheduleStore } from '../store/useScheduleStore'
import { buildMedications, resetSchedule } from '../test/schedule'

const { mockExportPdf, mockDownloadIcs, pdfState } = vi.hoisted(() => ({
    mockExportPdf: vi.fn(),
    mockDownloadIcs: vi.fn(),
    pdfState: { isGenerating: false, error: null as string | null },
}))

vi.mock('../utils/calendarExport', () => ({ downloadIcsFile: mockDownloadIcs }))
vi.mock('../hooks/usePdfExport', () => ({ usePdfExport: () => ({ exportPdf: mockExportPdf, ...pdfState }) }))

const store = () => useScheduleStore.getState()
const click = (testId: string) => fireEvent.click(screen.getByTestId(testId))
const rows = () => within(screen.getByTestId('dose-list')).queryAllByTestId(/^dose-row-/)

describe('ScheduleTable', () => {
    beforeEach(async () => {
        vi.clearAllMocks()
        Object.assign(pdfState, { isGenerating: false, error: null })
        await resetSchedule({ patientName: 'John', medications: buildMedications({ name: 'Amoxicillin' }) })
    })
    afterEach(() => vi.restoreAllMocks())

    it('should show the patient, the medication and its doses', () => {
        render(<ScheduleTable />)
        expect(screen.getByRole('heading', { name: 'Schedule for John' })).toBeInTheDocument()
        expect(screen.getByTestId('medication-med-1')).toHaveTextContent('Every 8 hours, 0 of 3 taken')
        expect(rows()).toHaveLength(3)
    })

    it('should not repeat the name in every row with a single medication', () => {
        render(<ScheduleTable />)
        expect(rows()[0]).not.toHaveTextContent('Amoxicillin')
    })

    it('should mix several medications by time and name each row', () => {
        useScheduleStore.setState({
            medications: buildMedications({ name: 'Amoxicillin' }, { name: 'Ibuprofen', startTime: '10:00' }),
        })
        render(<ScheduleTable />)
        expect(rows().map((row) => /Amoxicillin|Ibuprofen/.exec(row.textContent)?.[0])).toEqual([
            'Amoxicillin', 'Ibuprofen', 'Amoxicillin', 'Ibuprofen', 'Amoxicillin', 'Ibuprofen',
        ])
    })

    it('should group the doses by day', () => {
        vi.useFakeTimers({ now: new Date(2024, 0, 15, 12), toFake: ['Date'] })
        useScheduleStore.setState({ medications: buildMedications({ name: 'Amoxicillin', durationValue: 6 }) })
        render(<ScheduleTable />)
        const days = screen.getAllByRole('heading', { level: 3 })
        expect(days.map((day) => day.textContent)).toEqual([
            'Today, Monday, January 15', 'Tomorrow, Tuesday, January 16', 'Wednesday, January 17',
        ])
        click('dose-checkbox-med-1-1')
        expect(screen.getByRole('region', { name: /Today/ })).toHaveTextContent('1 of 2 taken')
        vi.useRealTimers()
    })

    it('should not offer to remove the last dose of an unnamed medication', () => {
        useScheduleStore.setState({ medications: buildMedications({ name: 'Amoxicillin' }, { name: 'Ibuprofen' }) })
        render(<ScheduleTable />)
        expect(screen.queryByTestId('remove-last')).not.toBeInTheDocument()
    })

    it('should measure the PDF pages again when the header changes', () => {
        let pageHeight = 1000
        vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => pageHeight)
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(36)
        const { container } = render(<ScheduleTable />)
        expect(container.querySelectorAll('.print-sheet')).toHaveLength(1)

        // Space for a single row per page
        pageHeight = 36 + 2 * 40
        act(() => store().setPatientName('A very long name'))
        expect(container.querySelectorAll('.print-sheet')).toHaveLength(3)
    })

    it('should add a dose to the chosen medication', () => {
        useScheduleStore.setState({ medications: buildMedications({ name: 'Amoxicillin' }, { name: 'Ibuprofen' }) })
        render(<ScheduleTable />)
        fireEvent.click(screen.getByRole('button', { name: /Add dose of Ibuprofen/ }))
        expect(store().medications.map(({ doses }) => doses.length)).toEqual([3, 4])
    })

    it('should allow adding a dose after removing all of them', () => {
        render(<ScheduleTable />)
        for (let i = 0; i < 3; i++) click('remove-last')
        expect(rows()).toHaveLength(0)
        expect(screen.getByTestId('remove-last')).toBeDisabled()
        expect(screen.getByTestId('print-pdf-btn')).toBeDisabled()

        click('add-dose-med-1')
        expect(rows()).toHaveLength(1)
    })

    it('should clear the schedule only after confirmation', () => {
        vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
        render(<ScheduleTable />)

        click('clear-schedule')
        expect(store().medications).toHaveLength(1)

        click('clear-schedule')
        expect(store().medications).toHaveLength(0)
        expect(screen.getByTestId('clear-schedule')).toBeDisabled()
        expect(screen.queryByTestId('medication-list')).not.toBeInTheDocument()
        expect(screen.getByTestId('dose-list')).toHaveTextContent('There are no medications yet')
    })

    it.each([
        ['Amoxicillin_500mg', [{ name: 'Amoxicillin 500mg' }]],
        ['schedule', [{ name: 'Amoxicillin' }, { name: 'Ibuprofen' }]],
    ])('should export the PDF as %s and close the dialog', async (fileName, items) => {
        useScheduleStore.setState({ medications: buildMedications(...items) })
        render(<ScheduleTable />)
        click('print-pdf-btn')
        click('pdf-columns-2')
        click('pdf-export')

        expect(screen.queryByTestId('print-dialog')).not.toBeInTheDocument()
        await vi.waitFor(() => expect(mockExportPdf).toHaveBeenCalledWith(expect.any(HTMLElement), fileName))
    })

    it('should close the print dialog without exporting', () => {
        render(<ScheduleTable />)
        click('print-pdf-btn')
        click('pdf-cancel')
        expect(screen.queryByTestId('print-dialog')).not.toBeInTheDocument()
        expect(mockExportPdf).not.toHaveBeenCalled()
    })

    it('should download the calendar', () => {
        render(<ScheduleTable />)
        click('calendar-export-btn')
        expect(mockDownloadIcs).toHaveBeenCalledWith(store().medications, 'John', expect.any(Function))
    })

    it('should block exports while the PDF is being generated', () => {
        pdfState.isGenerating = true
        render(<ScheduleTable />)
        expect(screen.getByText('Generating...')).toBeInTheDocument()
        expect(screen.getByTestId('print-pdf-btn')).toBeDisabled()
    })

    it('should show the PDF error', () => {
        pdfState.error = 'Canvas failed'
        render(<ScheduleTable />)
        expect(screen.getByRole('alert')).toHaveTextContent('The PDF could not be created: Canvas failed')
    })
})
