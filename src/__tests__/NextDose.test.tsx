import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, render, screen, fireEvent } from '@testing-library/react'
import { ScheduleTable } from '../components/ScheduleTable'
import { useScheduleStore } from '../store/useScheduleStore'
import { buildMedications, resetSchedule } from '../test/schedule'

const store = () => useScheduleStore.getState()
const taken = () => store().medications.map(({ doses }) => doses.map((dose) => dose.taken))
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const band = () => screen.getByTestId('next-dose')

/** Render the schedule at a time of January 2024, once the button accepts clicks. */
function showAt(day: number, hour: number, minute = 0) {
    vi.setSystemTime(new Date(2024, 0, day, hour, minute))
    render(<ScheduleTable />)
    wait(1000)
}

describe('NextDose', () => {
    beforeEach(async () => {
        await resetSchedule({ medications: buildMedications({ name: 'Amoxicillin' }) }) // 8:00, 16:00, 0:00
        vi.useFakeTimers()
        Element.prototype.scrollIntoView = vi.fn()
    })
    afterEach(() => vi.useRealTimers())

    it.each([
        [12, 'Next dose, Monday, January 15'],
        [14, 'Next dose tomorrow'],
        [15, 'Next dose today'],
    ])('should say when it is on January %i', (day, text) => {
        showAt(day, 6)
        expect(band()).toHaveTextContent(`${text}08:00 AMAmoxicillin`)
        expect(screen.queryByTestId('show-missed')).not.toBeInTheDocument()
    })

    it.each([
        [6, 59, false],
        [7, 0, true],
        [9, 0, true],
        // The next one is at 16:00, and marking it for the one of 8:00 would be a mistake
        [9, 1, false],
    ])('should only offer to mark a dose near its time, at %i:%i', (hour, minute, offered) => {
        showAt(15, hour, minute)
        expect(screen.queryByTestId('take-next') !== null).toBe(offered)
    })

    it('should mark the dose and undo it', () => {
        showAt(15, 8, 5)
        fireEvent.click(screen.getByRole('button', { name: 'Mark Amoxicillin as taken' }))
        expect(taken()).toEqual([[true, false, false]])
        expect(screen.getByRole('status')).toHaveTextContent('Marked 08:00 AM Amoxicillin.')
        expect(screen.getByRole('status')).toHaveFocus()

        fireEvent.click(screen.getByTestId('undo-mark'))
        expect(taken()).toEqual([[false, false, false]])
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('should not mark two doses with a double click', () => {
        useScheduleStore.setState({ medications: buildMedications({ name: 'Amoxicillin' }, { name: 'Ibuprofen' }) })
        showAt(15, 8)
        const click = () => fireEvent.click(screen.getByTestId('take-next'))

        click()
        wait(300)
        click()
        expect(taken()).toEqual([[true, false, false], [false, false, false]])

        wait(800)
        click()
        expect(taken()).toEqual([[true, false, false], [true, false, false]])
    })

    it('should follow the time while the page is open', () => {
        showAt(15, 9)
        expect(band()).toHaveTextContent('08:00 AM')
        expect(screen.queryByText('Not marked')).not.toBeInTheDocument()

        wait(60_000)
        expect(band()).toHaveTextContent('04:00 PM')
        expect(screen.getByText('Not marked')).toBeInTheDocument()
    })

    it('should lead to the first dose that is not marked', () => {
        showAt(15, 18)
        fireEvent.click(screen.getByRole('button', { name: '2 earlier doses are not marked' }))
        expect(screen.getByTestId('dose-checkbox-med-1-1')).toHaveFocus()
    })

    it('should say if anything is missing once the schedule is over', () => {
        showAt(20, 7)
        expect(band()).toHaveTextContent(/^3 earlier doses are not marked$/)

        act(() => ['dose-1', 'dose-2', 'dose-3'].forEach((id) => store().toggleDoseTaken('med-1', id)))
        expect(band()).toHaveTextContent(/^Every dose is marked as taken$/)
    })
})
