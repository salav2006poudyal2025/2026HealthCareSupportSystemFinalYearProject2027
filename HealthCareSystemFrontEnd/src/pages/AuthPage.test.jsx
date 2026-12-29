import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AuthPage from './AuthPage'
import api from '../services/api'

vi.mock('../services/api', () => ({
  default: {
    post: vi.fn(),
  },
}))

describe('AuthPage', () => {
  it('renders validation fields for Patient sign-in', () => {
    render(<AuthPage role={{ key: 'patient', name: 'Patient', tone: 'patient', icon: 'heart' }} />)
    expect(screen.getByLabelText('Email address')).toBeRequired()
    expect(screen.getByLabelText('Password')).toBeRequired()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeDisabled()
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
  })

  it('uses the Admin-assigned username for Doctor sign-in', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        token: 'doctor-test-token',
        user: { role: 'DOCTOR', mustChangePassword: true },
      },
    })
    render(<AuthPage role={{ key: 'doctor', name: 'Doctor', tone: 'doctor', icon: 'stethoscope' }} />)
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'doctor.test_1' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'TemporaryPass123!' } })
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText('Change your password')).toBeInTheDocument()
    expect(api.post).toHaveBeenCalledWith('/auth/login', {
      identifier: 'doctor.test_1',
      password: 'TemporaryPass123!',
      role: 'DOCTOR',
    })
  })

  it('rejects mismatched password changes with a clear error', async () => {
    render(<AuthPage role={{ key: 'patient', name: 'Patient', tone: 'patient', icon: 'heart' }} />)
    api.post.mockResolvedValueOnce({
      data: {
        token: 'test-token',
        user: { role: 'PATIENT', mustChangePassword: true },
      },
    })
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'patient@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123!' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await screen.findByText('Change your password')
    fireEvent.change(screen.getByLabelText('Current password'), { target: { value: 'Password123!' } })
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'NewPassword123!' } })
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'DifferentPassword123!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('new passwords do not match')
  })
})
