import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import NextDose from '../components/NextDose'
import { useScheduleStore } from '../store/useScheduleStore'
import { getTimeline } from '../utils/medications'
import { buildMedications, resetSchedule } from '../test/schedule'

function show(day: number, hour: number) {
    const timeline = getTimeline(useScheduleStore.getState().medications)
    return render(<NextDose timeline={timeline} now={new Date(2024, 0, day, hour)} />)
}

describe('NextDose', () => {
    beforeEach(() => resetSchedule({ medications: buildMedications({ name: 'Amoxicillin', intervalHours: 24 }) }))

    it.each([
        [12, 'Next dose, Monday, January 15'],
        [14, 'Next dose tomorrow'],
        [15, 'Next dose today'],
    ])('should say when it is on January %i', (day, text) => {
        show(day, 7)
        expect(screen.getByTestId('next-dose')).toHaveTextContent(`${text}08:00 AMAmoxicillin`)
        expect(screen.queryByText(/not marked/)).not.toBeInTheDocument()
    })

    it('should mark it as taken and count the ones left behind', () => {
        show(16, 7)
        expect(screen.getByText('1 earlier dose is not marked')).toBeInTheDocument()
        fireEvent.click(screen.getByTestId('take-next'))
        expect(useScheduleStore.getState().medications[0].doses.map(({ taken }) => taken)).toEqual([false, true, false])
    })

    it('should say if anything is missing once the schedule is over', () => {
        const { unmount } = show(20, 7)
        expect(screen.getByTestId('next-dose')).toHaveTextContent('3 earlier doses are not marked')
        expect(screen.queryByTestId('take-next')).not.toBeInTheDocument()
        unmount()

        for (const id of ['dose-1', 'dose-2', 'dose-3']) useScheduleStore.getState().toggleDoseTaken('med-1', id)
        show(20, 7)
        expect(screen.getByTestId('next-dose')).toHaveTextContent('Every dose is marked as taken')
    })
})
