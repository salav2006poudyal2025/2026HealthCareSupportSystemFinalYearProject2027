import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import NotificationCenter from './NotificationCenter'
import { signOut, usePortalGuard } from './portalUtils'

const sections = ['Dashboard', 'Doctors', 'Patients', 'Departments', 'Emergency contacts']

function messageFrom(error, fallback) {
  if (error.response?.data?.message) return error.response.data.message
  if (!error.response) return 'Unable to connect to the SmartCare server.'
  return fallback
}

export default function AdminPortal() {
  const authorized = usePortalGuard('/admin/dashboard', '/admin/sign-in')
  const [section, setSection] = useState('Dashboard')
  const [stats, setStats] = useState(null)
  const [doctors, setDoctors] = useState([])
  const [patients, setPatients] = useState([])
  const [departments, setDepartments] = useState([])
  const [contacts, setContacts] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      if (section === 'Dashboard') {
        const { data } = await api.get('/admin/dashboard')
        setStats(data)
      } else if (section === 'Doctors') {
        const params = {
          ...(search ? { search } : {}),
          ...(departmentFilter ? { departmentId: departmentFilter } : {}),
        }
        const [doctorResult, departmentResult] = await Promise.all([
          api.get('/admin/doctors', { params }),
          api.get('/admin/departments'),
        ])
        setDoctors(doctorResult.data)
        setDepartments(departmentResult.data)
      } else if (section === 'Patients') {
        const { data } = await api.get('/admin/patients', { params: search ? { search } : {} })
        setPatients(data)
      } else if (section === 'Departments') {
        const { data } = await api.get('/admin/departments')
        setDepartments(data)
      } else {
        const { data } = await api.get('/admin/emergency-contacts')
        setContacts(data)
      }
      setError('')
    } catch (requestError) {
      if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        signOut('/admin/sign-in')
        return
      }
      setError(messageFrom(requestError, 'Could not load this section.'))
    }
  }, [departmentFilter, search, section])

  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(searchInput.trim()), 250)
    return () => window.clearTimeout(timeout)
  }, [searchInput])

  useEffect(() => {
    if (authorized === 'authorized') void Promise.resolve().then(load)
  }, [authorized, load])

  async function submitForm(event, path, method = 'post') {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    setError('')
    setNotice('')
    const values = Object.fromEntries(new FormData(form))
    form.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
      values[checkbox.name] = checkbox.checked
    })
    setBusy(true)
    try {
      await api[method](path, values)
      if (method === 'post') form.reset()
      setNotice('Saved.')
      await load()
    } catch (requestError) {
      if ([401, 403].includes(requestError.response?.status)) return signOut('/admin/sign-in')
      setError(messageFrom(requestError, 'The change could not be saved.'))
    } finally {
      setBusy(false)
    }
  }

  async function deactivate(path) {
    if (busy) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await api.delete(path)
      setNotice('Deactivated.')
      await load()
    } catch (requestError) {
      if ([401, 403].includes(requestError.response?.status)) return signOut('/admin/sign-in')
      setError(messageFrom(requestError, 'The item could not be deactivated.'))
    } finally {
      setBusy(false)
    }
  }

  async function setActive(path, active) {
    if (busy) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await api.patch(path, { active })
      setNotice(active ? 'Activated.' : 'Deactivated.')
      await load()
    } catch (requestError) {
      if ([401, 403].includes(requestError.response?.status)) return signOut('/admin/sign-in')
      setError(messageFrom(requestError, 'The status could not be changed.'))
    } finally {
      setBusy(false)
    }
  }

  if (authorized === 'loading') return <p className="portal-loading">Verifying Admin session…</p>
  if (authorized === 'unavailable') return <p className="portal-loading" role="alert">Admin portal could not connect to the backend.</p>

  return (
    <main className="portal-page">
      <header className="portal-header">
        <a className="brand" href="/" aria-label="SmartCare home"><span className="brand-mark"><span /></span><span>Smart<span className="brand-accent">Care</span></span></a>
        <span className="portal-role">Admin portal</span>
        <button className="button button-outline" onClick={() => signOut('/admin/sign-in')} type="button">Sign out</button>
      </header>
      <div className="portal-layout">
        <nav className="portal-nav" aria-label="Admin sections">
          {sections.map((item) => (
            <button className={section === item ? 'active' : ''} key={item} onClick={() => setSection(item)} type="button">
              {item}
            </button>
          ))}
        </nav>
        <section className="portal-content">
          <span className="section-kicker">ADMIN PORTAL</span>
          <h1>{section}</h1>
          {error && <p className="portal-error" role="alert">{error}</p>}
          {notice && <p className="portal-notice" role="status">{notice}</p>}
          <NotificationCenter signInPath="/admin/sign-in" />
          {(section === 'Doctors' || section === 'Patients') && (
            <div className="portal-card portal-form">
              <label>Search by name<input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} /></label>
              {section === 'Doctors' && <label>Department<select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}><option value="">All departments</option>{departments.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
            </div>
          )}

          {section === 'Dashboard' && (
            stats ? (
              <div className="admin-stat-grid">
                <article><span>Total doctors</span><strong>{stats.doctors}</strong></article>
                <article><span>Active doctors</span><strong>{stats.activeDoctors}</strong></article>
                <article><span>Total patients</span><strong>{stats.patients}</strong></article>
                <article><span>Active patients</span><strong>{stats.activePatients}</strong></article>
                <article><span>Hospitals</span><strong>{stats.hospitals}</strong></article>
              </div>
            ) : <p role="status">Loading hospital overview…</p>
          )}

          {section === 'Doctors' && (
            <>
              <form className="portal-form portal-card" onSubmit={(event) => submitForm(event, '/admin/doctors')}>
                <h2>Add Doctor</h2>
                <label>Name<input name="name" minLength="2" required /></label>
                <label>Username<input name="username" autoComplete="off" minLength="3" pattern="(?:[A-Za-z0-9_.]|-)+" required /></label>
                <label>Email<input name="email" type="email" required /></label>
                <label>Phone number<input name="phone" type="tel" minLength="7" maxLength="30" required /></label>
                <label>Temporary password<input name="password" type="password" minLength="12" required /></label>
                <label>Department<select name="departmentId" required><option value="">Choose department</option>{departments.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label>Specialty<input name="specialty" minLength="2" required /></label>
                <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Create Doctor account'}</button>
              </form>
              <div className="portal-list">
                {doctors.map((doctor) => (
                  <form className="portal-card portal-list-row" key={doctor.id} onSubmit={(event) => submitForm(event, `/admin/doctors/${doctor.id}`, 'patch')}>
                    <strong>{doctor.email}</strong>
                    <label>Name<input name="name" defaultValue={doctor.name} required /></label>
                    <label>Username<input name="username" autoComplete="off" defaultValue={doctor.username || ''} minLength="3" pattern="(?:[A-Za-z0-9_.]|-)+" /></label>
                    <label>Phone number<input name="phone" type="tel" defaultValue={doctor.phone || ''} minLength="7" maxLength="30" /></label>
                    <label>Department<select name="departmentId" defaultValue={doctor.departmentId || departments.find((item) => item.name === doctor.department)?.id || ''} required>{departments.map((item) => <option disabled={!item.active} key={item.id} value={item.id}>{item.name}{item.active ? '' : ' (inactive)'}</option>)}</select></label>
                    <label>Specialty<input name="specialty" defaultValue={doctor.specialty || ''} required /></label>
                    <label className="portal-checkbox"><input name="active" type="checkbox" defaultChecked={doctor.active} /> Active</label>
                    <button className="button button-soft" disabled={busy} type="submit">Save changes</button>
                    {doctor.active && <button className="button button-outline" disabled={busy} type="button" onClick={() => deactivate(`/admin/doctors/${doctor.id}`)}>Deactivate</button>}
                    {!doctor.active && <button className="button button-outline" disabled={busy} type="button" onClick={() => setActive(`/admin/doctors/${doctor.id}`, true)}>Reactivate</button>}
                  </form>
                ))}
                {!doctors.length && <p className="portal-empty">No doctors in this hospital yet.</p>}
              </div>
            </>
          )}

          {section === 'Patients' && (
            <>
              <form className="portal-form portal-card" onSubmit={(event) => submitForm(event, '/admin/patients')}>
                <h2>Create Patient account</h2>
                <label>Name<input name="name" minLength="2" required /></label>
                <label>Email<input name="email" type="email" required /></label>
                <label>Temporary password<input name="password" type="password" minLength="12" required /></label>
                <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Create Patient account'}</button>
              </form>
              <div className="portal-list">
                {patients.map((patient) => (
                  <article className="portal-card portal-list-row" key={patient.id}>
                    <strong>{patient.name}</strong><span>{patient.email}</span><span>{patient.active ? 'Active' : 'Inactive'}</span>
                      {patient.active
                        ? <button className="button button-outline" disabled={busy} type="button" onClick={() => {
                            if (window.confirm(`Remove ${patient.name}'s account? The account will be deactivated and active record shares revoked.`)) {
                              deactivate(`/admin/patients/${patient.id}`)
                            }
                          }}>Remove account</button>
                        : <button className="button button-outline" disabled={busy} type="button" onClick={() => setActive(`/admin/patients/${patient.id}`, true)}>Reactivate</button>}
                  </article>
                ))}
                {!patients.length && <p className="portal-empty">No patients in this hospital yet.</p>}
              </div>
            </>
          )}

          {section === 'Departments' && (
            <>
              <form className="portal-form portal-card" onSubmit={(event) => submitForm(event, '/admin/departments')}>
                <h2>Add department</h2>
                <label>Department name<input name="name" minLength="2" required /></label>
                <label>Description<textarea name="description" maxLength="500" /></label>
                <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Add department'}</button>
              </form>
              <div className="portal-list">
                {departments.map((department) => (
                  <form className="portal-card portal-list-row" key={department.id} onSubmit={(event) => submitForm(event, `/admin/departments/${department.id}`, 'patch')}>
                    <label>Name<input name="name" defaultValue={department.name} required /></label>
                    <label>Description<textarea name="description" defaultValue={department.description || ''} maxLength="500" /></label>
                    <button className="button button-soft" disabled={busy} type="submit">Save department</button>
                    {department.active && <button className="button button-outline" disabled={busy} type="button" onClick={() => deactivate(`/admin/departments/${department.id}`)}>Deactivate</button>}
                    {!department.active && <button className="button button-outline" disabled={busy} type="button" onClick={() => setActive(`/admin/departments/${department.id}`, true)}>Reactivate</button>}
                  </form>
                ))}
              </div>
            </>
          )}

          {section === 'Emergency contacts' && (
            <>
              <form className="portal-form portal-card" onSubmit={(event) => submitForm(event, '/admin/emergency-contacts')}>
                <h2>Add emergency contact</h2>
                <label>Label<input name="label" required /></label>
                <label>Phone number<input name="number" type="tel" required /></label>
                <label className="portal-checkbox"><input name="primary" type="checkbox" /> Set as primary</label>
                <button className="button button-primary" disabled={busy} type="submit">Add contact</button>
              </form>
              <div className="portal-list">
                {contacts.map((contact) => (
                  <form className="portal-card portal-list-row" key={contact.id} onSubmit={(event) => submitForm(event, `/admin/emergency-contacts/${contact.id}`, 'patch')}>
                    <label>Label<input name="label" defaultValue={contact.label} required /></label>
                    <label>Phone number<input name="number" type="tel" defaultValue={contact.number} required /></label>
                    <label className="portal-checkbox"><input name="primary" type="checkbox" defaultChecked={contact.primary} /> Primary</label>
                    <label className="portal-checkbox"><input name="active" type="checkbox" defaultChecked={contact.active} /> Active</label>
                    <button className="button button-soft" disabled={busy} type="submit">Save changes</button>
                    {contact.active && <button className="button button-outline" disabled={busy} type="button" onClick={() => deactivate(`/admin/emergency-contacts/${contact.id}`)}>Deactivate</button>}
                  </form>
                ))}
                {!contacts.length && <p className="portal-empty">No emergency contacts configured.</p>}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
