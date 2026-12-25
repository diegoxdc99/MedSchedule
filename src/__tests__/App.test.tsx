import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import App from '../App'
import { resetSchedule } from '../test/schedule'

describe('App', () => {
    beforeEach(() => resetSchedule())

    it('should create a schedule and follow it', () => {
        render(<App />)
        expect(screen.getByRole('heading', { name: 'MedSchedule' })).toBeInTheDocument()
        fireEvent.change(screen.getByLabelText('Medication'), { target: { value: 'Amoxicillin' } })
        fireEvent.click(screen.getByRole('button', { name: 'Create schedule' }))
        fireEvent.click(screen.getByTestId('dose-checkbox-med-1-1'))
        expect(screen.getByTestId('medication-med-1')).toHaveTextContent('1 of 3 taken')
    })

    it('should change the language and the theme of the page', () => {
        render(<App />)
        expect(document.documentElement.lang).toBe('en')
        fireEvent.click(screen.getByTestId('lang-es'))
        expect(document.documentElement.lang).toBe('es')
        expect(screen.getByRole('button', { name: 'Crear horario' })).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: 'Usar tema oscuro' }))
        expect(document.documentElement).toHaveClass('dark')
    })
})
