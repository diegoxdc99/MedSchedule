import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { ScheduleTable } from '../components/ScheduleTable'
import { type Dose } from '../utils/doseCalculator'

const mockRemoveLastDose = vi.fn()
const mockAddManualDose = vi.fn()
const mockClearSchedule = vi.fn()
const { mockExportPdf, mockDownloadIcs, pdfState } = vi.hoisted(() => ({
    mockExportPdf: vi.fn(),
    mockDownloadIcs: vi.fn(),
    pdfState: { isGenerating: false, error: null as string | null },
}))

const testDoses: Dose[] = [
    { id: 'dose-1', number: 1, dateTime: new Date(2024, 0, 15, 8, 0), taken: false },
    { id: 'dose-2', number: 2, dateTime: new Date(2024, 0, 15, 16, 0), taken: true },
]

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => {
            const map: Record<string, string> = {
                'schedule.heading': 'Medication Schedule',
                'schedule.columnNumber': '#',
                'schedule.columnDate': 'Date',
                'schedule.columnTime': 'Time',
                'schedule.columnStatus': 'Status',
                'schedule.columnActions': 'Actions',
                'schedule.removeLast': 'Remove Last',
                'schedule.addDose': 'Add Dose',
                'schedule.downloadIcs': 'Download ICS',
                'schedule.printPdf': 'Print PDF',
                'config.description': 'Generate your schedule',
                'schedule.forPatient': 'for',
                'config.repeatEvery': 'Every',
                'config.hoursUnit': 'hours',
                'print.title': 'Print Schedule',
                'print.subtitle': 'Print Subtitle',
                'print.patient': 'Print Patient',
                'print.prescription': 'Print Prescription',
                'print.stayHealthy': 'Print Healthy',
                'print.done': 'Print Done',
                'print.date': 'Print Date',
                'print.time': 'Print Time',
                'print.columnNumber': 'Print #',
            }
            return map[key] ?? key
        },
        i18n: { language: 'en' },
    }),
}))

const storeState = {
    doses: testDoses,
    medicationName: 'Amoxicillin',
    patientName: 'John',
    removeLastDose: mockRemoveLastDose,
    addManualDose: mockAddManualDose,
    clearSchedule: mockClearSchedule,
    use24h: false,
    language: 'en',
    toggleDoseTaken: vi.fn(),
    prescriptionDetails: 'Every 8 hours',
    intervalHours: 8,
}

vi.mock('../store/useScheduleStore', () => ({
    useScheduleStore: vi.fn((selector) => {
        return selector ? selector(storeState) : storeState
    }),
}))

vi.mock('../utils/calendarExport', () => ({
    downloadIcsFile: mockDownloadIcs,
}))

vi.mock('../hooks/usePdfExport', () => ({
    usePdfExport: () => ({
        exportPdf: mockExportPdf,
        ...pdfState,
    }),
}))

describe('ScheduleTable', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        storeState.doses = testDoses
        pdfState.isGenerating = false
        pdfState.error = null
    })

    it('should render heading', () => {
        render(<ScheduleTable />)
        expect(screen.getByText('Medication Schedule')).toBeInTheDocument()
    })

    it('should show medication and patient info', () => {
        render(<ScheduleTable />)
        const header = screen.getByTestId('schedule-header')
        expect(within(header).getByText('Amoxicillin')).toBeInTheDocument()
        expect(within(header).getByText(/John/)).toBeInTheDocument()
    })

    it('should render table columns', () => {
        render(<ScheduleTable />)
        expect(screen.getByText('#')).toBeInTheDocument()
        expect(screen.getByText('Date')).toBeInTheDocument()
        expect(screen.getByText('Time')).toBeInTheDocument()
        expect(screen.getByText('Status')).toBeInTheDocument()
    })

    it('should render remove last button', () => {
        render(<ScheduleTable />)
        expect(screen.getByTestId('remove-last')).toBeInTheDocument()
    })

    it('should call removeLastDose when clicked', () => {
        render(<ScheduleTable />)
        fireEvent.click(screen.getByTestId('remove-last'))
        expect(mockRemoveLastDose).toHaveBeenCalled()
    })

    it('should render add dose button', () => {
        render(<ScheduleTable />)
        expect(screen.getByTestId('add-dose')).toBeInTheDocument()
    })

    it('should call addManualDose when add button clicked', () => {
        render(<ScheduleTable />)
        fireEvent.click(screen.getByTestId('add-dose'))
        expect(mockAddManualDose).toHaveBeenCalled()
    })

    it('should not add doses while the interval is not valid', () => {
        storeState.intervalHours = NaN
        render(<ScheduleTable />)
        expect(screen.getByTestId('add-dose')).toBeDisabled()
        storeState.intervalHours = 8
    })

    it('should clear the schedule only after confirmation', () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
        render(<ScheduleTable />)

        fireEvent.click(screen.getByTestId('clear-schedule'))
        expect(mockClearSchedule).not.toHaveBeenCalled()

        fireEvent.click(screen.getByTestId('clear-schedule'))
        expect(mockClearSchedule).toHaveBeenCalledTimes(1)
        confirm.mockRestore()
    })

    it('should show empty state when no doses', () => {
        storeState.doses = []
        render(<ScheduleTable />)
        expect(screen.getByText('Generate your schedule')).toBeInTheDocument()
    })

    it('should render export calendar button', () => {
        render(<ScheduleTable />)
        expect(screen.getByTestId('calendar-export-btn')).toBeInTheDocument()
    })

    it('should render print/pdf button', () => {
        render(<ScheduleTable />)
        expect(screen.getByTestId('print-pdf-btn')).toBeInTheDocument()
    })

    it('should export the PDF with the chosen layout and close the dialog', async () => {
        render(<ScheduleTable />)
        fireEvent.click(screen.getByTestId('print-pdf-btn'))
        fireEvent.click(screen.getByTestId('pdf-2col'))
        fireEvent.click(screen.getByTestId('pdf-export'))

        expect(screen.queryByTestId('print-dialog')).not.toBeInTheDocument()
        await vi.waitFor(() =>
            expect(mockExportPdf).toHaveBeenCalledWith(expect.any(HTMLElement), 'Amoxicillin')
        )
    })

    it('should close the print dialog without exporting', () => {
        render(<ScheduleTable />)
        fireEvent.click(screen.getByTestId('print-pdf-btn'))
        fireEvent.click(screen.getByTestId('pdf-cancel'))
        expect(screen.queryByTestId('print-dialog')).not.toBeInTheDocument()
        expect(mockExportPdf).not.toHaveBeenCalled()
    })

    it('should download the calendar', () => {
        render(<ScheduleTable />)
        fireEvent.click(screen.getByTestId('calendar-export-btn'))
        expect(mockDownloadIcs).toHaveBeenCalledWith(testDoses, 'Amoxicillin', 'John', expect.any(Function))
    })

    it('should block exports while the PDF is being generated', () => {
        pdfState.isGenerating = true
        render(<ScheduleTable />)
        expect(screen.getByText('schedule.generatingPdf')).toBeInTheDocument()
        expect(screen.getByTestId('print-pdf-btn')).toBeDisabled()
    })

    it('should show the PDF error', () => {
        pdfState.error = 'Canvas failed'
        render(<ScheduleTable />)
        expect(screen.getByText('Canvas failed')).toBeInTheDocument()
    })

    it('should render dose rows for each dose', () => {
        render(<ScheduleTable />)
        expect(screen.getByTestId('dose-row-1')).toBeInTheDocument()
        expect(screen.getByTestId('dose-row-2')).toBeInTheDocument()
    })
})
