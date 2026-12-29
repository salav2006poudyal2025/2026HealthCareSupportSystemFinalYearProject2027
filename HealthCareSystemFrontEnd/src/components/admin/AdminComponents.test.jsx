import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import AdminDialog from './AdminDialog'
import AdminRecordList from './AdminRecordList'

const records = Array.from({ length: 9 }, (_, index) => ({
  id: `test-${index + 1}`,
  name: `TEST Doctor ${index + 1}`,
  email: `doctor${index + 1}@example.test`,
}))

function ListHarness() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState(['name', 'asc'])
  return (
    <AdminRecordList
      items={records}
      columns={[{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }]}
      getSearchText={(record) => `${record.name} ${record.email}`}
      search={search}
      onSearchChange={setSearch}
      sortKey={sort[0]}
      sortDirection={sort[1]}
      onSortChange={(key, direction) => setSort([key, direction])}
      page={page}
      onPageChange={setPage}
      renderActions={() => <button type="button">Edit record</button>}
      emptyTitle="No Doctors"
    />
  )
}

describe('Admin management components', () => {
  it('searches records and paginates the result set', () => {
    render(<ListHarness />)

    expect(screen.getByText('9 records · Page 1 of 2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('9 records · Page 2 of 2')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'doctor 3' } })
    expect(screen.getByText('1 record · Page 1 of 1')).toBeInTheDocument()
    expect(screen.getAllByText('TEST Doctor 3').length).toBeGreaterThan(0)
  })

  it('labels its modal, focuses content, traps Tab, and closes on Escape', () => {
    const onClose = vi.fn()
    render(
      <AdminDialog title="Edit TEST doctor" onClose={onClose}>
        <button type="button">First</button>
        <button type="button">Last</button>
      </AdminDialog>,
    )

    const dialog = screen.getByRole('dialog', { name: 'Edit TEST doctor' })
    expect(dialog).toBeInTheDocument()
    const closeButton = screen.getByRole('button', { name: 'Close dialog' })
    expect(closeButton).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Last' }), { key: 'Tab' })
    expect(closeButton).toHaveFocus()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })
})
