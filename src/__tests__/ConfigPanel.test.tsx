import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ConfigPanel from '../components/ConfigPanel'
import { type Dose, generateByQuantity } from '../utils/doseCalculator'

const mockGenerateDoses = vi.fn()
const mockSetMedicationName = vi.fn()
const mockSetPatientName = vi.fn()
const mockSetStartDate = vi.fn()
const mockSetStartTime = vi.fn()
const mockSetIntervalHours = vi.fn()
const mockSetDurationType = vi.fn()
const mockSetDurationValue = vi.fn()

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: { count?: number }) => {
            const map: Record<string, string> = {
                'config.heading': 'Configure Schedule',
                'config.description': 'Define the medication parameters.',
                'config.sectionPatient': 'Patient & Drug',
                'config.sectionFrequency': 'Frequency',
                'config.sectionDuration': 'Duration',
                'config.medicationName': 'Medication Name',
                'config.medicationPlaceholder': 'e.g. Amoxicillin',
                'config.patientName': 'Patient Name',
                'config.patientOptional': '(Optional)',
                'config.patientPlaceholder': 'e.g. John',
                'config.startDate': 'Start Date',
                'config.startTime': 'Start Time',
                'config.repeatEvery': 'Repeat Every',
                'config.hoursUnit': 'Hours',
                'config.byDays': 'By Days',
                'config.byQuantity': 'By Quantity',
                'config.daysTotal': 'Days total',
                'config.dosesTotal': 'Doses total',
                'config.generateSchedule': 'Generate Schedule',
                'config.estimatedEnd': 'Estimated End',
            }
            return map[key] ?? (options?.count === undefined ? key : `${key} ${options.count}`)
        },
    }),
}))

const storeState: {
    medicationName: string
    setMedicationName: typeof mockSetMedicationName
    patientName: string
    setPatientName: typeof mockSetPatientName
    startDate: string
    setStartDate: typeof mockSetStartDate
    startTime: string
    setStartTime: typeof mockSetStartTime
    intervalHours: number
    setIntervalHours: typeof mockSetIntervalHours
    durationType: 'days' | 'quantity'
    setDurationType: typeof mockSetDurationType
    durationValue: number
    setDurationValue: typeof mockSetDurationValue
    doses: Dose[]
    showFormErrors: boolean
    setShowFormErrors: (show: boolean) => void
    generateDoses: typeof mockGenerateDoses
    language: string
} = {
    medicationName: 'Amoxicillin',
    setMedicationName: mockSetMedicationName,
    patientName: 'John',
    setPatientName: mockSetPatientName,
    startDate: '2024-01-15',
    setStartDate: mockSetStartDate,
    startTime: '08:00',
    setStartTime: mockSetStartTime,
    intervalHours: 8,
    setIntervalHours: mockSetIntervalHours,
    durationType: 'days' as const,
    setDurationType: mockSetDurationType,
    durationValue: 5,
    setDurationValue: mockSetDurationValue,
    doses: [],
    showFormErrors: false,
    setShowFormErrors: (show) => { storeState.showFormErrors = show },
    generateDoses: mockGenerateDoses,
    language: 'en',
}

vi.mock('../store/useScheduleStore', () => ({
    useScheduleStore: vi.fn((selector) => {
        return selector ? selector(storeState) : storeState
    }),
}))

describe('ConfigPanel', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        storeState.showFormErrors = false
    })

    it('should render form with all sections', () => {
        render(<ConfigPanel />)
        expect(screen.getByText('Configure Schedule')).toBeInTheDocument()
        expect(screen.getByText('Patient & Drug')).toBeInTheDocument()
        expect(screen.getByText('Frequency')).toBeInTheDocument()
        expect(screen.getByText('Duration')).toBeInTheDocument()
    })

    it('should render medication input with value', () => {
        render(<ConfigPanel />)
        const input = screen.getByTestId('medication-name') as HTMLInputElement
        expect(input.value).toBe('Amoxicillin')
    })

    it('should call setMedicationName on input change', () => {
        render(<ConfigPanel />)
        fireEvent.change(screen.getByTestId('medication-name'), { target: { value: 'Ibuprofen' } })
        expect(mockSetMedicationName).toHaveBeenCalledWith('Ibuprofen')
    })

    it.each([
        ['patient-name', 'Jane', mockSetPatientName, 'Jane'],
        ['start-date', '2024-02-01', mockSetStartDate, '2024-02-01'],
        ['start-time', '09:30', mockSetStartTime, '09:30'],
        ['interval-hours', '12', mockSetIntervalHours, 12],
        ['duration-value', '7', mockSetDurationValue, 7],
    ])('should update the store when %s changes', (testId, value, setter, expected) => {
        render(<ConfigPanel />)
        fireEvent.change(screen.getByTestId(testId), { target: { value } })
        expect(setter).toHaveBeenCalledWith(expected)
    })

    it('should switch the duration type', () => {
        render(<ConfigPanel />)
        fireEvent.click(screen.getByTestId('duration-quantity'))
        expect(mockSetDurationType).toHaveBeenCalledWith('quantity')
    })

    it('should render patient input with value', () => {
        render(<ConfigPanel />)
        const input = screen.getByTestId('patient-name') as HTMLInputElement
        expect(input.value).toBe('John')
    })

    it('should render date and time inputs', () => {
        render(<ConfigPanel />)
        expect(screen.getByTestId('start-date')).toBeInTheDocument()
        expect(screen.getByTestId('start-time')).toBeInTheDocument()
    })

    it('should render interval input', () => {
        render(<ConfigPanel />)
        const input = screen.getByTestId('interval-hours') as HTMLInputElement
        expect(input.value).toBe('8')
    })

    it('should render duration type radio buttons', () => {
        render(<ConfigPanel />)
        expect(screen.getByTestId('duration-days')).toBeInTheDocument()
        expect(screen.getByTestId('duration-quantity')).toBeInTheDocument()
    })

    it('should call generateDoses on button click', () => {
        render(<ConfigPanel />)
        fireEvent.click(screen.getByTestId('generate-btn'))
        expect(mockGenerateDoses).toHaveBeenCalled()
    })

    describe('with a generated schedule', () => {
        const pending = generateByQuantity('2024-01-15', '08:00', 8, 3)
        const confirm = vi.spyOn(window, 'confirm')
        afterEach(() => {
            storeState.doses = []
            storeState.medicationName = 'Amoxicillin'
        })

        it('should regenerate without asking when no dose was taken', () => {
            storeState.doses = pending
            render(<ConfigPanel />)
            fireEvent.click(screen.getByTestId('generate-btn'))
            expect(confirm).not.toHaveBeenCalled()
            expect(mockGenerateDoses).toHaveBeenCalledTimes(1)
        })

        it('should ask before losing taken doses', () => {
            storeState.doses = pending.map((dose, index) => ({ ...dose, taken: index === 0 }))
            confirm.mockReturnValueOnce(false).mockReturnValueOnce(true)
            render(<ConfigPanel />)

            fireEvent.click(screen.getByTestId('generate-btn'))
            expect(mockGenerateDoses).not.toHaveBeenCalled()
            expect(confirm).toHaveBeenCalledWith('config.regenerateConfirm 1')

            fireEvent.click(screen.getByTestId('generate-btn'))
            expect(confirm).toHaveBeenCalledTimes(2)
            expect(mockGenerateDoses).toHaveBeenCalledTimes(1)
        })

        it('should not ask when the form is not valid', () => {
            storeState.doses = pending.map((dose) => ({ ...dose, taken: true }))
            storeState.medicationName = ''
            render(<ConfigPanel />)
            fireEvent.click(screen.getByTestId('generate-btn'))
            expect(confirm).not.toHaveBeenCalled()
            expect(mockGenerateDoses).not.toHaveBeenCalled()
        })
    })

    describe('with invalid values', () => {
        const validState = { ...storeState }
        afterEach(() => Object.assign(storeState, validState))

        it('should not generate, explain the problem and focus the first invalid field', () => {
            Object.assign(storeState, { medicationName: ' ', durationValue: 0 })
            const { rerender } = render(<ConfigPanel />)
            expect(screen.queryByRole('alert')).not.toBeInTheDocument()

            fireEvent.click(screen.getByTestId('generate-btn'))
            rerender(<ConfigPanel />)

            expect(mockGenerateDoses).not.toHaveBeenCalled()
            const name = screen.getByLabelText('Medication Name')
            expect(name).toHaveFocus()
            expect(name).toBeInvalid()
            expect(name).toHaveAccessibleDescription('validation.medicationRequired')
            expect(screen.getByTestId('duration-value')).toHaveAccessibleDescription('validation.invalidDuration')
            expect(screen.getByTestId('interval-hours')).toBeValid()
        })

        it('should clear the message once the value is fixed', () => {
            storeState.medicationName = ''
            const { rerender } = render(<ConfigPanel />)
            fireEvent.click(screen.getByTestId('generate-btn'))
            rerender(<ConfigPanel />)
            expect(screen.getByRole('alert')).toBeInTheDocument()

            storeState.medicationName = 'Ibuprofen'
            rerender(<ConfigPanel />)
            expect(screen.queryByRole('alert')).not.toBeInTheDocument()

            fireEvent.click(screen.getByTestId('generate-btn'))
            expect(mockGenerateDoses).toHaveBeenCalledTimes(1)
        })

        it.each([
            { startDate: '', durationType: 'quantity' },
            { startTime: '' },
            { intervalHours: NaN },
            { durationValue: 1e9 },
        ])('should hide the estimated end with %o', (values) => {
            Object.assign(storeState, values)
            render(<ConfigPanel />)
            expect(screen.queryByText('Estimated End:')).not.toBeInTheDocument()
        })

        it('should keep an emptied number field empty', () => {
            render(<ConfigPanel />)
            fireEvent.change(screen.getByTestId('interval-hours'), { target: { value: '' } })
            expect(mockSetIntervalHours).toHaveBeenCalledWith(NaN)

            // jsdom shows NaN as empty too, but React warns about it
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
            Object.assign(storeState, { durationValue: NaN, intervalHours: NaN })
            render(<ConfigPanel />)
            expect(consoleError).not.toHaveBeenCalled()
            consoleError.mockRestore()
        })
    })

    it('should show estimated end', () => {
        render(<ConfigPanel />)
        expect(screen.getByText('Estimated End:')).toBeInTheDocument()
    })

    it('should show dosesTotal when quantity mode', () => {
        storeState.durationType = 'quantity'
        render(<ConfigPanel />)
        expect(screen.getByText('Doses total')).toBeInTheDocument()
        storeState.durationType = 'days'
    })
})
