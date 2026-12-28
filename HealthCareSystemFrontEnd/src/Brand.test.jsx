import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Brand from './components/Brand'
import LandingPage from './pages/LandingPage'

describe('SmartCare branding', () => {
  it('renders the SmartCare wordmark', () => {
    render(<Brand />)
    expect(screen.getByRole('link', { name: 'SmartCare home' })).toBeInTheDocument()
  })

  it('uses SmartCare copy on the landing page', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>)
    expect(screen.getAllByText(/SmartCare/i).length).toBeGreaterThan(0)
  })
})
