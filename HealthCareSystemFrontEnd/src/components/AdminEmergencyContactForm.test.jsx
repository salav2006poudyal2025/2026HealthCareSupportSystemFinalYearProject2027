import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AdminEmergencyContactForm from './AdminEmergencyContactForm'

describe('AdminEmergencyContactForm', () => {
  it('accepts short emergency codes without creating an invalid call target', () => {
    const onSubmit = vi.fn((event) => event.preventDefault())
    render(<AdminEmergencyContactForm busy={false} onSubmit={onSubmit} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Contact label'), { target: { value: 'TEST Desk' } })
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '1234' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Save contact' }).closest('form'))

    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('rejects numbers over the shared 15-digit maximum', () => {
    const onSubmit = vi.fn()
    render(<AdminEmergencyContactForm busy={false} onSubmit={onSubmit} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '1234567890123456' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Save contact' }).closest('form'))

    expect(screen.getByLabelText('Phone number').validity.customError).toBe(true)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('clears the primary flag when an active contact is switched off', () => {
    const onSubmit = vi.fn((event) => event.preventDefault())
    render(
      <AdminEmergencyContactForm
        contact={{ label: 'TEST Desk', number: '+977 (1) 555-1234', primary: true, active: true }}
        busy={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByLabelText('Active contact'))
    fireEvent.submit(screen.getByRole('button', { name: 'Save contact' }).closest('form'))

    expect(screen.getByLabelText('Primary emergency contact')).not.toBeChecked()
    expect(onSubmit).toHaveBeenCalledOnce()
  })
})
