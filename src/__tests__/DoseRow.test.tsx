import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import DoseRow from '../components/DoseRow'
import { type Dose } from '../utils/doseCalculator'

// Mock i18next
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => {
            const map: Record<string, string> = {
                'schedule.taken': 'Taken',
                'schedule.pending': 'Pending',
            }
            return map[key] ?? key
        },
    }),
}))

const { mockToggleDoseTaken, mockRemoveDose } = vi.hoisted(() => ({
    mockToggleDoseTaken: vi.fn(),
    mockRemoveDose: vi.fn(),
}))

// Mock the store
vi.mock('../store/useScheduleStore', () => ({
    useScheduleStore: vi.fn((selector) => {
        const state = {
            use24h: false,
            language: 'en',
            toggleDoseTaken: mockToggleDoseTaken,
            removeDose: mockRemoveDose,
        }
        return selector ? selector(state) : state
    }),
}))

describe('DoseRow', () => {
    const pendingDose: Dose = {
        id: 'dose-1',
        number: 1,
        dateTime: new Date(2024, 0, 15, 8, 0, 0),
        taken: false,
    }

    const takenDose: Dose = {
        id: 'dose-2',
        number: 2,
        dateTime: new Date(2024, 0, 15, 16, 0, 0),
        taken: true,
    }

    it('should render pending dose', () => {
        render(<DoseRow medicationId="med-1" medicationName="Amoxicillin" dose={pendingDose} index={0} />)
        expect(screen.getByText('Pending')).toBeInTheDocument()
        expect(screen.getByText('01')).toBeInTheDocument()
    })

    it('should render taken dose', () => {
        render(<DoseRow medicationId="med-1" medicationName="Amoxicillin" dose={takenDose} index={1} />)
        expect(screen.getByText('Taken')).toBeInTheDocument()
        expect(screen.getByText('02')).toBeInTheDocument()
    })

    it('should have checkbox reflecting taken status', () => {
        render(<DoseRow medicationId="med-1" medicationName="Amoxicillin" dose={takenDose} index={0} />)
        const checkbox = screen.getByTestId('dose-checkbox-med-1-2')
        expect(checkbox).toBeChecked()
    })

    it('should have unchecked checkbox for pending dose', () => {
        render(<DoseRow medicationId="med-1" medicationName="Amoxicillin" dose={pendingDose} index={0} />)
        const checkbox = screen.getByTestId('dose-checkbox-med-1-1')
        expect(checkbox).not.toBeChecked()
    })

    it.each([
        [8, 'wb_sunny'],
        [14, 'wb_twilight'],
        [22, 'bedtime'],
        [3, 'bedtime'],
    ])('should show the icon for the time of day at %i:00', (hour, icon) => {
        render(<DoseRow medicationId="med-1" medicationName="Amoxicillin" dose={{ ...pendingDose, dateTime: new Date(2024, 0, 15, hour) }} index={0} />)
        expect(screen.getByText(icon)).toBeInTheDocument()
    })

    it('should toggle the dose when the checkbox is clicked', () => {
        render(<DoseRow medicationId="med-1" medicationName="Amoxicillin" dose={pendingDose} index={0} />)
        fireEvent.click(screen.getByTestId('dose-checkbox-med-1-1'))
        expect(mockToggleDoseTaken).toHaveBeenCalledWith('med-1', 'dose-1')
    })

    it('should remove the dose when the delete button is clicked', () => {
        render(<DoseRow medicationId="med-1" medicationName="Amoxicillin" dose={pendingDose} index={0} />)
        fireEvent.click(screen.getByRole('button', { name: 'schedule.deleteDose' }))
        expect(mockRemoveDose).toHaveBeenCalledWith('med-1', 'dose-1')
    })
})
