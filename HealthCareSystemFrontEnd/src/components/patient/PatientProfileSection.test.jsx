import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import PatientProfileSection from './PatientProfileSection'

const profile = {
  name: 'TEST Patient',
  email: 'test.patient@example.test',
  phone: '555-0100',
  allergies: ['TEST allergy'],
  medications: [],
  symptoms: ['TEST recurring cough'],
  chronicConditions: [],
}

describe('PatientProfileSection', () => {
  it('starts in view mode and displays account and health details', () => {
    render(<PatientProfileSection profile={profile} onSave={vi.fn()} />)

    expect(screen.getByText('TEST Patient')).toBeInTheDocument()
    expect(screen.getByText('test.patient@example.test')).toBeInTheDocument()
    expect(screen.getByText('TEST allergy')).toBeInTheDocument()
    expect(screen.getByText('TEST recurring cough')).toBeInTheDocument()
    expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
  })

  it('supports cancelling edits without submitting them', async () => {
    const onSave = vi.fn()
    render(<PatientProfileSection profile={profile} onSave={onSave} />)

    fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Unsaved name' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText('TEST Patient')).toBeInTheDocument()
  })

  it('keeps edit mode open when saving fails', async () => {
    const onSave = vi.fn().mockResolvedValue(false)
    render(<PatientProfileSection profile={profile} onSave={onSave} />)

    fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }))

    expect(await screen.findByLabelText('Full name')).toBeInTheDocument()
    expect(onSave).toHaveBeenCalledOnce()
  })
})
