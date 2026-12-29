import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import LandingPage from './LandingPage'

describe('LandingPage', () => {
  it('shows SmartCare content and section navigation', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>)
    expect(screen.getAllByText(/SmartCare/i).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: 'How It Works' })[0]).toHaveAttribute('href', '#how-it-works')
  })
})
