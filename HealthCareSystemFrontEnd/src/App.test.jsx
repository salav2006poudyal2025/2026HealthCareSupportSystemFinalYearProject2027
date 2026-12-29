import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('SmartCare routing', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/')
  })

  it('renders the landing page at the root route', () => {
    render(<App />)
    expect(screen.getAllByText(/SmartCare/i).length).toBeGreaterThan(0)
  })

  it('renders role sign-in routes', () => {
    window.history.pushState({}, '', '/patient/sign-in')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByText(/patient account/i)).toBeInTheDocument()
  })
})
