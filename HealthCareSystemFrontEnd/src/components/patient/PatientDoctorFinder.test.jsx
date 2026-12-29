import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import PatientDoctorFinder from './PatientDoctorFinder'

const doctors = [
  { id: 'test-doctor-b', name: 'TEST Basanti', specialty: 'Cardiology', department: 'TEST Heart Care' },
  { id: 'test-doctor-a', name: 'TEST Sulav', specialty: 'Family Medicine', department: 'TEST Primary Care' },
]

describe('PatientDoctorFinder', () => {
  it('searches name or specialization, filters departments, and counts matches', () => {
    render(<PatientDoctorFinder doctors={doctors} onRequestAppointment={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Search by name or specialization'), { target: { value: 'cardio' } })
    expect(screen.getByRole('heading', { name: 'TEST Basanti' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'TEST Sulav' })).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('1 doctor found')

    fireEvent.change(screen.getByLabelText('Search by name or specialization'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Department'), { target: { value: 'TEST Primary Care' } })
    expect(screen.getByRole('heading', { name: 'TEST Sulav' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('1 doctor found')
  })

  it('sorts by name, clears filters, and keeps appointment preselection actionable', () => {
    const onRequestAppointment = vi.fn()
    render(<PatientDoctorFinder doctors={doctors} onRequestAppointment={onRequestAppointment} />)

    const getNames = () => screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    expect(getNames()).toEqual(['TEST Basanti', 'TEST Sulav'])
    fireEvent.change(screen.getByLabelText('Sort by name'), { target: { value: 'desc' } })
    expect(getNames()).toEqual(['TEST Sulav', 'TEST Basanti'])

    fireEvent.change(screen.getByLabelText('Search by name or specialization'), { target: { value: 'no match' } })
    expect(screen.getByRole('heading', { name: 'Doctor Not Found' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(getNames()).toEqual(['TEST Basanti', 'TEST Sulav'])

    const firstCard = screen.getByRole('heading', { name: 'TEST Basanti' }).closest('article')
    fireEvent.click(within(firstCard).getByRole('button', { name: 'Request appointment' }))
    expect(onRequestAppointment).toHaveBeenCalledWith('test-doctor-b')
  })
})
