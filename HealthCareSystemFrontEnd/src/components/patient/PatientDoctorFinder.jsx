import { useMemo, useState } from 'react'
import PaginatedItems from '../shared/PaginatedItems'

export default function PatientDoctorFinder({ doctors, onRequestAppointment }) {
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [sortDirection, setSortDirection] = useState('asc')
  const departments = useMemo(
    () => [...new Set(doctors.map((doctor) => doctor.department).filter(Boolean))].sort((left, right) => left.localeCompare(right)),
    [doctors],
  )
  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return doctors
      .filter((doctor) => {
        const matchesSearch = !query
          || doctor.name?.toLocaleLowerCase().includes(query)
          || doctor.specialty?.toLocaleLowerCase().includes(query)
        return matchesSearch && (!department || doctor.department === department)
      })
      .sort((left, right) => {
        const byName = (left.name || '').localeCompare(right.name || '', undefined, { sensitivity: 'base' })
        return sortDirection === 'asc' ? byName : -byName
      })
  }, [department, doctors, search, sortDirection])

  function clearFilters() {
    setSearch('')
    setDepartment('')
    setSortDirection('asc')
  }

  return (
    <section className="doctor-finder" aria-label="Find a doctor">
      <div className="portal-card doctor-finder-filters">
        <label>Search by name or specialization
          <input type="search" placeholder="Search doctors or specialties..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label>Department
          <select value={department} onChange={(event) => setDepartment(event.target.value)}>
            <option value="">All departments</option>
            {departments.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>Sort by name
          <select value={sortDirection} onChange={(event) => setSortDirection(event.target.value)}>
            <option value="asc">A to Z</option>
            <option value="desc">Z to A</option>
          </select>
        </label>
        <button className="button button-outline" type="button" onClick={clearFilters}>Clear filters</button>
      </div>
      <p className="doctor-result-count" role="status">
        {filteredDoctors.length} {filteredDoctors.length === 1 ? 'doctor' : 'doctors'} found
      </p>
      {filteredDoctors.length ? (
        <div className="doctor-results">
          <PaginatedItems items={filteredDoctors} ariaLabel="Doctor result pages" renderItem={(doctor) => (
            <article className="portal-card patient-doctor-card" key={doctor.id}>
              <div>
                <h2>{doctor.name}</h2>
                <p>{doctor.specialty || 'Specialization not listed'}</p>
                <span>{doctor.department || 'Department not listed'}</span>
              </div>
              <button className="button button-primary" onClick={() => onRequestAppointment(doctor.id)} type="button">
                Request appointment
              </button>
            </article>
          )} />
        </div>
      ) : (
        <div className="portal-card doctor-not-found" role="status">
          <h2>Doctor Not Found</h2>
          <p>Try another name, specialization, or department.</p>
        </div>
      )}
    </section>
  )
}
