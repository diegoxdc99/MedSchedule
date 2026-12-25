import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import MedicationList from '../components/MedicationList'
import { useScheduleStore } from '../store/useScheduleStore'
import { toggleDose } from '../utils/medications'
import { buildMedications, resetSchedule } from '../test/schedule'

const [first, second] = buildMedications({ name: 'Amoxicillin' }, { name: 'Ibuprofen', intervalHours: 1 })
const medications = [toggleDose(first, 'dose-2'), second]

describe('MedicationList', () => {
    beforeEach(() => resetSchedule({ medications }))
    afterEach(() => vi.restoreAllMocks())

    it('should show the frequency and progress of each medication', () => {
        render(<MedicationList medications={medications} />)
        expect(screen.getByTestId('medication-med-1')).toHaveTextContent('Every 8 hours · 1/3 taken')
        expect(screen.getByTestId('medication-med-2')).toHaveTextContent('Every 1 hour · 0/3 taken')
    })

    it('should start editing a medication', () => {
        render(<MedicationList medications={medications} />)
        fireEvent.click(screen.getByRole('button', { name: 'Edit Ibuprofen' }))
        expect(useScheduleStore.getState().editingId).toBe('med-2')
    })

    it('should remove a medication only after confirmation', () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
        render(<MedicationList medications={medications} />)
        const remove = screen.getByRole('button', { name: 'Remove Amoxicillin' })

        fireEvent.click(remove)
        expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Amoxicillin'))
        expect(useScheduleStore.getState().medications).toHaveLength(2)

        fireEvent.click(remove)
        expect(useScheduleStore.getState().medications).toEqual([medications[1]])
    })
})
