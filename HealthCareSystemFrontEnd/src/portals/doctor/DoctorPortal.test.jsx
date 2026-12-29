import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DoctorPortal from './DoctorPortal'
import api from '../../services/api'

vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}))

vi.mock('../../hooks/usePortalGuard', () => ({
  default: () => 'authorized',
}))

vi.mock('../../components/notifications/NotificationBell', () => ({
  default: () => null,
}))

describe('DoctorPortal clinical updates', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads authorized Patient names for the clinical update form', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/doctor/patients') {
        return Promise.resolve({
          data: [{ patientId: { id: 'patient-1', name: 'Alex Patient' } }],
        })
      }
      return Promise.resolve({ data: null })
    })

    render(<DoctorPortal />)
    fireEvent.click(screen.getByRole('button', { name: 'Clinical Updates' }))

    expect(await screen.findByRole('option', { name: 'Alex Patient' })).toBeInTheDocument()
  })

  it('shows an explanation when no Patients have granted profile access', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/doctor/patients') return Promise.resolve({ data: [] })
      return Promise.resolve({ data: null })
    })

    render(<DoctorPortal />)
    fireEvent.click(screen.getByRole('button', { name: 'Clinical Updates' }))

    expect(await screen.findByText(/No authorized patients available/i)).toBeInTheDocument()
  })

  it('submits structured clinical notes for the selected authorized Patient', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/doctor/patients') {
        return Promise.resolve({
          data: [{ patientId: { id: 'patient-1', name: 'Alex Patient' } }],
        })
      }
      return Promise.resolve({ data: null })
    })
    api.post.mockResolvedValue({ data: { id: 'update-1' } })

    render(<DoctorPortal />)
    fireEvent.click(screen.getByRole('button', { name: 'Clinical Updates' }))
    await screen.findByRole('option', { name: 'Alex Patient' })

    fireEvent.change(screen.getByLabelText('Authorized Patient'), { target: { value: 'patient-1' } })
    fireEvent.change(screen.getByLabelText('Clinical note'), { target: { value: 'Follow up in one week.' } })
    fireEvent.change(screen.getByLabelText('Result summary'), { target: { value: 'Results are stable.' } })
    fireEvent.change(screen.getByLabelText('Text prescription'), { target: { value: 'Take one tablet daily.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save and notify Patient' }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/doctor/patients/patient-1/clinical-updates', {
        note: 'Follow up in one week.',
        resultSummary: 'Results are stable.',
        prescription: 'Take one tablet daily.',
      })
    })
  })
})
