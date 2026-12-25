import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import DoseRow from '../components/DoseRow'
import { useScheduleStore } from '../store/useScheduleStore'
import { buildMedications, resetSchedule } from '../test/schedule'

const medications = buildMedications({ name: 'Amoxicillin' }, { name: 'Ibuprofen' })
const [pending] = medications[1].doses
const props = { dose: pending, medicationId: 'med-2', medicationName: 'Ibuprofen', totalDoses: 3, isMissed: false }

describe('DoseRow', () => {
    beforeEach(() => resetSchedule({ medications }))

    it('should show the time, the position and the medication only when asked', () => {
        const { rerender } = render(<ul><DoseRow {...props} /></ul>)
        expect(screen.getByRole('checkbox', { name: /08:00 AM.*Dose 1 of 3/ })).not.toBeChecked()
        expect(screen.queryByText('Ibuprofen')).not.toBeInTheDocument()

        rerender(<ul><DoseRow {...props} colorClass="bg-red-500" /></ul>)
        expect(screen.getByRole('checkbox', { name: /08:00 AM.*Ibuprofen/ })).toBeInTheDocument()
    })

    it('should tell apart taken and missed doses', () => {
        const { rerender } = render(<ul><DoseRow {...props} isMissed /></ul>)
        expect(screen.getByText('Not marked')).toBeInTheDocument()

        rerender(<ul><DoseRow {...props} dose={{ ...pending, taken: true }} /></ul>)
        expect(screen.getByRole('checkbox')).toBeChecked()
        expect(screen.getByText('Taken')).toBeInTheDocument()
        expect(screen.queryByText('Not marked')).not.toBeInTheDocument()
    })

    it('should mark the dose when any part of the row is clicked', () => {
        render(<ul><DoseRow {...props} /></ul>)
        fireEvent.click(screen.getByText('08:00 AM'))
        const [first, second] = useScheduleStore.getState().medications
        expect([first.doses[0].taken, second.doses[0].taken]).toEqual([false, true])
    })

    it('should remove only its dose', () => {
        render(<ul><DoseRow {...props} /></ul>)
        fireEvent.click(screen.getByRole('button', { name: 'Delete dose 1 of Ibuprofen' }))
        const [first, second] = useScheduleStore.getState().medications
        expect(first.doses).toHaveLength(3)
        expect(second.doses.map(({ id }) => id)).toEqual(['dose-2', 'dose-3'])
    })
})
