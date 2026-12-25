import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, render, screen, fireEvent } from '@testing-library/react'
import ConfigPanel from '../components/ConfigPanel'
import { useScheduleStore } from '../store/useScheduleStore'
import { toggleDose } from '../utils/medications'
import { MAX_DOSES } from '../utils/scheduleValidation'
import { buildMedications, resetSchedule } from '../test/schedule'

const store = () => useScheduleStore.getState()
const change = (testId: string, value: string) => fireEvent.change(screen.getByTestId(testId), { target: { value } })
const submit = () => fireEvent.click(screen.getByTestId('generate-btn'))

describe('ConfigPanel', () => {
    beforeEach(() => resetSchedule({ medicationName: 'Amoxicillin', patientName: 'John' }))
    afterEach(() => vi.restoreAllMocks())

    it('should show the stored values', () => {
        render(<ConfigPanel />)
        expect(screen.getByLabelText('Medication')).toHaveValue('Amoxicillin')
        expect(screen.getByLabelText(/Patient/)).toHaveValue('John')
        expect(screen.getByLabelText('First day')).toHaveValue('2024-01-15')
        expect(screen.getByLabelText('First dose')).toHaveValue('08:00')
        expect(screen.getByLabelText('Every how many hours')).toHaveValue(8)
        expect(screen.getByLabelText('For how long')).toHaveValue(3)
    })

    it.each([
        ['medication-name', 'Ibuprofen', 'medicationName', 'Ibuprofen'],
        ['patient-name', 'Jane', 'patientName', 'Jane'],
        ['start-date', '2024-02-01', 'startDate', '2024-02-01'],
        ['start-time', '09:30', 'startTime', '09:30'],
        ['interval-hours', '1.5', 'intervalHours', 1.5],
        ['duration-value', '7', 'durationValue', 7],
    ] as const)('should update the store when %s changes', (testId, value, field, expected) => {
        render(<ConfigPanel />)
        change(testId, value)
        expect(store()[field]).toBe(expected)
    })

    it('should switch the duration type', () => {
        render(<ConfigPanel />)
        fireEvent.click(screen.getByTestId('duration-days'))
        expect(store().durationType).toBe('days')
        expect(screen.getByTestId('duration-days')).toHaveAttribute('aria-pressed', 'true')

        fireEvent.click(screen.getByTestId('duration-quantity'))
        expect(store().durationType).toBe('quantity')
    })

    it('should set a common interval', () => {
        render(<ConfigPanel />)
        fireEvent.click(screen.getByRole('button', { name: 'Every 12 hours' }))
        expect(store().intervalHours).toBe(12)
        expect(screen.getByTestId('interval-12')).toHaveAttribute('aria-pressed', 'true')
    })

    it('should fold on small screens once there is a schedule', () => {
        render(<ConfigPanel />)
        expect(screen.queryByTestId('open-form')).not.toBeInTheDocument()
        submit()

        const open = () => fireEvent.click(screen.getByTestId('open-form'))
        open()
        expect(screen.queryByTestId('open-form')).not.toBeInTheDocument()
        expect(screen.getByLabelText('Medication')).toHaveFocus()

        fireEvent.click(screen.getByTestId('cancel-edit'))
        expect(screen.getByTestId('open-form')).toHaveFocus()

        open()
        change('medication-name', 'Ibuprofen')
        submit()
        expect(screen.getByTestId('open-form')).toHaveFocus()

        act(() => store().editMedication('med-1'))
        expect(screen.queryByTestId('open-form')).not.toBeInTheDocument()
    })

    it('should show the estimated end', () => {
        render(<ConfigPanel />)
        expect(screen.getByText('The last dose is on Jan 16, 12:00 AM')).toBeInTheDocument()
    })

    it('should add several medications', () => {
        render(<ConfigPanel />)
        expect(screen.getByTestId('generate-btn')).toHaveTextContent('Create schedule')
        submit()
        expect(screen.getByTestId('generate-btn')).toHaveTextContent('Add to schedule')
        expect(screen.getByTestId('medication-name')).toHaveValue('')

        change('medication-name', 'Ibuprofen')
        submit()
        expect(store().medications.map(({ name }) => name)).toEqual(['Amoxicillin', 'Ibuprofen'])
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('should ask before adding the same medication twice', () => {
        useScheduleStore.setState({ medications: buildMedications({ name: 'amoxicillin' }) })
        const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
        render(<ConfigPanel />)

        submit()
        expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Amoxicillin is already in the schedule'))
        expect(store()).toMatchObject({ medicationName: 'Amoxicillin', medications: [{}] })

        submit()
        expect(store().medications).toHaveLength(2)
    })

    describe('when editing', () => {
        const confirm = vi.spyOn(window, 'confirm')

        beforeEach(() => {
            const [first, second] = buildMedications({ name: 'Amoxicillin' }, { name: 'Ibuprofen' })
            useScheduleStore.setState({ medications: [toggleDose(first, 'dose-1'), second] })
            vi.spyOn(window, 'confirm').mockImplementation(confirm)
            confirm.mockReset()
            store().editMedication('med-1')
        })

        it('should focus the form and offer to cancel', () => {
            render(<ConfigPanel />)
            expect(screen.getByLabelText('Medication')).toHaveFocus()
            expect(screen.getByTestId('generate-btn')).toHaveTextContent('Save changes')

            fireEvent.click(screen.getByTestId('cancel-edit'))
            expect(store().editingId).toBeNull()
            expect(screen.queryByTestId('cancel-edit')).not.toBeInTheDocument()
        })

        it('should rename without asking or losing progress', () => {
            render(<ConfigPanel />)
            change('medication-name', 'Amoxicillin 500mg')
            submit()
            expect(confirm).not.toHaveBeenCalled()
            expect(store().medications[0]).toMatchObject({ name: 'Amoxicillin 500mg', doses: [{ taken: true }, {}, {}] })
        })

        it('should ask before losing taken doses', () => {
            confirm.mockReturnValueOnce(false).mockReturnValueOnce(true)
            render(<ConfigPanel />)
            change('interval-hours', '6')

            submit()
            expect(confirm).toHaveBeenCalledWith(expect.stringContaining('loses 1 dose marked as taken'))
            expect(store()).toMatchObject({ editingId: 'med-1', medications: [{ intervalHours: 8 }, {}] })

            submit()
            expect(store().medications[0]).toMatchObject({ intervalHours: 6, doses: [{ taken: false }, {}, {}] })
        })

        it('should not ask when no dose was taken', () => {
            store().editMedication('med-2')
            render(<ConfigPanel />)
            change('interval-hours', '6')
            submit()
            expect(confirm).not.toHaveBeenCalled()
            expect(store().medications[1].intervalHours).toBe(6)
        })

        it('should not ask when the form is not valid', () => {
            render(<ConfigPanel />)
            change('interval-hours', '')
            submit()
            expect(confirm).not.toHaveBeenCalled()
            expect(store().editingId).toBe('med-1')
        })
    })

    describe('with invalid values', () => {
        it('should not generate, explain the problem and focus the first invalid field', () => {
            useScheduleStore.setState({ medicationName: ' ', durationValue: 0 })
            render(<ConfigPanel />)
            expect(screen.queryByRole('alert')).not.toBeInTheDocument()

            submit()

            expect(store().medications).toEqual([])
            const name = screen.getByLabelText('Medication')
            expect(name).toHaveFocus()
            expect(name).toBeInvalid()
            expect(name).toHaveAccessibleDescription('Please enter the medication name.')
            expect(screen.getByTestId('duration-value')).toHaveAccessibleDescription(
                'Please enter a whole number greater than 0.'
            )
            expect(screen.getByTestId('interval-hours')).toBeValid()
        })

        it('should clear the message once the value is fixed', () => {
            render(<ConfigPanel />)
            change('medication-name', '')
            submit()
            expect(screen.getByRole('alert')).toBeInTheDocument()

            change('medication-name', 'Ibuprofen')
            expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('should share the dose limit between medications', () => {
            useScheduleStore.setState({
                medications: buildMedications({ name: 'Other', durationValue: MAX_DOSES - 3 }),
            })
            render(<ConfigPanel />)
            change('duration-value', '4')
            submit()
            expect(screen.getByRole('alert')).toHaveTextContent('up to 1000 doses')

            change('duration-value', '3')
            submit()
            expect(store().medications).toHaveLength(2)

            // Renaming must work in a full schedule, even with doses added by hand
            act(() => {
                store().addManualDose('med-1')
                store().editMedication('med-2')
            })
            submit()
            expect(store().editingId).toBeNull()
        })

        it('should not count the edited medication twice in the limit', () => {
            useScheduleStore.setState({ medications: buildMedications({ name: 'Long', durationValue: 600 }) })
            store().editMedication('med-1')
            render(<ConfigPanel />)
            change('duration-value', '700')
            submit()
            expect(store().medications[0].doses).toHaveLength(700)
        })

        it.each([
            { startDate: '' },
            { startTime: '' },
            { intervalHours: NaN },
            { durationValue: 1e9 },
        ])('should hide the estimated end with %o', (values) => {
            useScheduleStore.setState(values)
            render(<ConfigPanel />)
            expect(screen.queryByText(/The last dose is on/)).not.toBeInTheDocument()
        })

        it('should keep emptied number fields empty', () => {
            // jsdom shows NaN as empty too, but React warns about it
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
            render(<ConfigPanel />)
            change('interval-hours', '')
            change('duration-value', '')
            expect(store().intervalHours).toBeNaN()
            expect(store().durationValue).toBeNaN()
            expect(consoleError).not.toHaveBeenCalled()
        })
    })
})
