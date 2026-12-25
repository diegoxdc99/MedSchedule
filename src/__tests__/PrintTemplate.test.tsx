import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PrintTemplate } from '../components/PrintTemplate'
import { type Dose } from '../utils/doseCalculator'

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }),
}))

const doses: Dose[] = Array.from({ length: 5 }, (_, index) => ({
    id: `dose-${index + 1}`,
    number: index + 1,
    dateTime: new Date(2024, 0, 15 + index, 20, 0),
    taken: false,
}))

const props = {
    patientName: 'Ana',
    medicationName: 'Amoxicillin',
    prescriptionDetails: 'Every 24 hours',
    doses,
    use24h: false,
}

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

    it('should fit twice as many doses per page with two columns', () => {
        const { container } = render(<PrintTemplate {...props} layout="2-col" rowsPerPage={2} />)
        expect(container.querySelectorAll('.print-sheet')).toHaveLength(2)
    })
})
