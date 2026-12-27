import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AuthPage from './pages/AuthPage'
import api from './api'

vi.mock('./api', () => ({
  default: {
    post: vi.fn(),
  },
}))

describe('AuthPage', () => {
  it('renders validation fields for Patient sign-in', () => {
    render(<AuthPage role={{ key: 'patient', name: 'Patient', tone: 'patient', icon: 'heart' }} />)
    expect(screen.getByLabelText('Email address')).toBeRequired()
    expect(screen.getByLabelText('Password')).toBeRequired()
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
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await screen.findByText('Change your password')
    fireEvent.change(screen.getByLabelText('Current password'), { target: { value: 'Password123!' } })
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'NewPassword123!' } })
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'DifferentPassword123!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('new passwords do not match')
  })
})
