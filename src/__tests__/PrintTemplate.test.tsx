import { describe, it, expect, vi } from 'vitest'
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

    it('should name the medication of each dose only when there are several', () => {
        const { unmount } = render(<PrintTemplate {...props} layout="1-col" rowsPerPage={10} />)
        expect(screen.getAllByText('Amoxicillin')).toHaveLength(1)
        unmount()

        const several = toProps(...buildMedications({ name: 'Amoxicillin', ...daily }, { name: 'Ibuprofen', ...daily }))
        render(<PrintTemplate {...several} layout="1-col" rowsPerPage={20} />)
        // Once in the header and once per dose
        expect(screen.getAllByText('Amoxicillin')).toHaveLength(6)
        expect(screen.getAllByText('Ibuprofen')).toHaveLength(6)
    })

    it('should fit twice as many doses per page with two columns', () => {
        const { container } = render(<PrintTemplate {...props} layout="2-col" rowsPerPage={2} />)
        expect(container.querySelectorAll('.print-sheet')).toHaveLength(2)
    })
})
