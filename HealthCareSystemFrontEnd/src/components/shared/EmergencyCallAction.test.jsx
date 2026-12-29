import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import EmergencyCallAction from './EmergencyCallAction'

describe('EmergencyCallAction', () => {
  it('offers a tap-to-call link for a verified contact and shows its label', () => {
    render(<EmergencyCallAction emergency={{ emergencyNumber: '+977 (1) 555-1234', emergencyLabel: 'Urgent desk' }} status="loaded" />)

    expect(screen.getByRole('link', { name: 'Call Urgent desk' })).toHaveAttribute('href', 'tel:+97715551234')
    expect(screen.getByText('Urgent desk')).toBeInTheDocument()
  })

  it('keeps a short emergency code callable', () => {
    render(<EmergencyCallAction emergency={{ emergencyNumber: '1234' }} status="loaded" />)

    expect(screen.getByRole('link', { name: 'Call hospital emergency' })).toHaveAttribute('href', 'tel:1234')
  })

  it('explains when a saved number cannot be verified instead of claiming none is configured', () => {
    render(<EmergencyCallAction emergency={{ emergencyNumber: '12345678901234567890', emergencyLabel: 'Urgent desk' }} status="loaded" />)

    expect(screen.getByRole('alert')).toHaveTextContent('configured hospital emergency number could not be verified')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('distinguishes missing contact from a failed load', () => {
    const { rerender } = render(<EmergencyCallAction emergency={{ emergencyNumber: null }} status="loaded" />)
    expect(screen.getByRole('status')).toHaveTextContent('No hospital emergency number is configured')

    rerender(<EmergencyCallAction emergency={null} status="error" />)
    expect(screen.getByRole('alert')).toHaveTextContent('could not be loaded')
  })
})
