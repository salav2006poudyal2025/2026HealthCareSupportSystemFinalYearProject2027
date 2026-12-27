import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Brand from './components/Brand'
import LandingPage from './pages/LandingPage'

describe('SmartCare branding', () => {
  it('renders the SmartCare wordmark', () => {
    render(<Brand />)
    expect(screen.getByRole('link', { name: 'SmartCare home' })).toBeInTheDocument()
  })

  it('uses SmartCare copy on the landing page', () => {
    render(<LandingPage />)
    expect(screen.getAllByText(/SmartCare/i).length).toBeGreaterThan(0)
  })
})
