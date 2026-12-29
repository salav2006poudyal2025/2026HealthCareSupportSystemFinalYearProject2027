import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PaginatedItems from './PaginatedItems'

const records = Array.from({ length: 10 }, (_, index) => ({ id: `page-${index + 1}`, label: `TEST item ${index + 1}` }))

describe('PaginatedItems', () => {
  it('shows a bounded page and moves between pages', () => {
    render(<PaginatedItems items={records} ariaLabel="Test pages" renderItem={(item) => <p key={item.id}>{item.label}</p>} />)

    expect(screen.getByText('TEST item 1')).toBeInTheDocument()
    expect(screen.queryByText('TEST item 9')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('TEST item 9')).toBeInTheDocument()
    expect(screen.queryByText('TEST item 1')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.getByText('TEST item 1')).toBeInTheDocument()
  })
})
