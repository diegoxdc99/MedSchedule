import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PrintTemplate } from '../components/PrintTemplate'
import { type Medication, getTimeline } from '../utils/medications'
import { buildMedications } from '../test/schedule'

vi.mock('react-i18next', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-i18next')>()),
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }),
}))

const toProps = (...medications: Medication[]) => ({
    patientName: 'Ana',
    prescriptions: medications.map(({ id, name }) => ({ id, name, details: 'Every 24 hours' })),
    timeline: getTimeline(medications),
    use24h: false,
})

const daily = { startTime: '20:00', intervalHours: 24, durationValue: 5 }
const props = toProps(...buildMedications({ name: 'Amoxicillin', ...daily }))

describe('PrintTemplate', () => {
    it('should follow the selected time format', () => {
        const { rerender } = render(<PrintTemplate {...props} layout="1-col" rowsPerPage={10} />)
        expect(screen.getAllByText('08:00 PM')).toHaveLength(5)

        rerender(<PrintTemplate {...props} layout="1-col" rowsPerPage={10} use24h />)
        expect(screen.getAllByText('20:00')).toHaveLength(5)
    })

    it('should split doses into pages', () => {
        const { container } = render(<PrintTemplate {...props} layout="1-col" rowsPerPage={2} />)
        expect(container.querySelectorAll('.print-sheet')).toHaveLength(3)
        expect(screen.getByText('print.page 3 / 3')).toBeInTheDocument()
    })

    describe('when it measures the pages', () => {
        const ROW = 52
        const COLUMN_HEADER = 30
        const heightFor = (rows: number) => COLUMN_HEADER + rows * (ROW + 4)
        const several = toProps(...buildMedications({ name: 'Amoxicillin', ...daily }, { name: 'Ibuprofen', ...daily }))

        function measure(first: number, other: number) {
            vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
                return { 'probe-first-page': first, 'probe-other-page': other }[this.dataset.testid ?? ''] ?? 0
            })
            vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
                return this.textContent.startsWith('print.done') ? COLUMN_HEADER : ROW
            })
        }
        const rowsPerSheet = (container: HTMLElement) =>
            [...container.querySelectorAll('.print-sheet')].map((sheet) => sheet.querySelectorAll('.rounded-full.w-5').length)

        afterEach(() => vi.restoreAllMocks())

        it('should fill each page and leave one row free', () => {
            measure(heightFor(4), heightFor(6))
            const { container } = render(<PrintTemplate {...several} layout="1-col" />)
            expect(rowsPerSheet(container)).toEqual([3, 5, 2])
        })

        it('should leave a row out when it misses by one pixel', () => {
            measure(heightFor(4) - 1, heightFor(6) - 1)
            const { container } = render(<PrintTemplate {...several} layout="2-col" />)
            expect(rowsPerSheet(container)).toEqual([4, 6])
        })

        it('should print every dose even if the medications fill the first page', () => {
            measure(0, heightFor(6))
            const { container } = render(<PrintTemplate {...several} layout="2-col" />)
            expect(rowsPerSheet(container)).toEqual([0, 10])
        })
    })

    it('should tell apart long names and list them once', () => {
        const name = 'Amoxicillin and clavulanic acid suspension'
        const several = toProps(...buildMedications({ name: `${name} 875 mg`, ...daily }, { name: `${name} 500 mg`, ...daily }))
        render(<PrintTemplate {...several} layout="1-col" rowsPerPage={4} />)
        expect(screen.getAllByText('print.page', { exact: false })).toHaveLength(3)
        expect(screen.getAllByTestId('print-prescriptions')).toHaveLength(1)
        // Once in the list and once per dose
        expect(screen.getAllByText('A')).toHaveLength(6)
        expect(screen.getAllByText('B')).toHaveLength(6)
    })

    it('should name the medication of each dose only when there are several', () => {
        const { unmount } = render(<PrintTemplate {...props} layout="1-col" rowsPerPage={10} />)
        expect(screen.getAllByText('Amoxicillin')).toHaveLength(1)
        unmount()

        const several = toProps(...buildMedications({ name: 'Amoxicillin', ...daily }, { name: 'Ibuprofen', ...daily }))
        render(<PrintTemplate {...several} layout="1-col" rowsPerPage={20} />)
        // Once in the header and once per dose
        expect(screen.getAllByText(/Amoxicillin/)).toHaveLength(6)
        expect(screen.getAllByText(/Ibuprofen/)).toHaveLength(6)
    })

    it('should fit twice as many doses per page with two columns', () => {
        const { container } = render(<PrintTemplate {...props} layout="2-col" rowsPerPage={2} />)
        expect(container.querySelectorAll('.print-sheet')).toHaveLength(2)
    })
})
