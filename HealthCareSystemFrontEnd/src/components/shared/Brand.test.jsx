import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Brand from './Brand'

describe('SmartCare branding', () => {
  it('renders the SmartCare wordmark', () => {
    render(<MemoryRouter><Brand /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'SmartCare home' })).toBeInTheDocument()
  })
})
