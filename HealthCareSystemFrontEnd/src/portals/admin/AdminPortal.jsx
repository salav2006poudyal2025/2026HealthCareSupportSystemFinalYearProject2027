import { useCallback, useEffect, useState } from 'react'
import { KeyRound, Pencil, Plus, RotateCcw, Trash2, UserRoundPlus } from 'lucide-react'
import api from '../../services/api'
import NotificationCenter from '../../components/shared/NotificationCenter'
import usePortalGuard from '../../hooks/usePortalGuard'
import { signOut } from '../../services/session'
import { portalMessageFrom as messageFrom } from '../../utils/errorMessage'
import { AppShell } from '../../layouts/AppShell'
import { PageHeader } from '../../components/shared/PageHeader'
import StatusBadge from '../../components/shared/StatusBadge'
import AdminDialog from '../../components/admin/AdminDialog'
import AdminRecordList from '../../components/admin/AdminRecordList'
import AdminEmergencyContactForm from '../../components/admin/AdminEmergencyContactForm'

const sections = ['Dashboard', 'Doctors', 'Patients', 'Departments', 'Emergency contacts']

function DoctorForm({ doctor, departments, busy, onSubmit, onCancel }) {
  return (
    <form className="portal-form admin-dialog-form" onSubmit={onSubmit}>
      <label>Name<input name="name" autoComplete="name" defaultValue={doctor?.name || ''} minLength="2" required /></label>
      <label>Username<input name="username" autoComplete="off" defaultValue={doctor?.username || ''} minLength="3" maxLength="30" pattern="[A-Za-z0-9_.-]+" required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" defaultValue={doctor?.email || ''} required /></label>
      <label>Phone number<input name="phone" type="tel" defaultValue={doctor?.phone || ''} minLength="7" maxLength="30" required /></label>
      {!doctor && <label>Temporary password<input name="password" type="password" autoComplete="new-password" minLength="12" required /></label>}
      <label>Department
        <select name="departmentId" defaultValue={doctor?.departmentId || departments.find((item) => item.name === doctor?.department)?.id || ''} required>
          <option value="">Choose department</option>
          {departments.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label>Specialization<input name="specialty" defaultValue={doctor?.specialty || ''} minLength="2" required /></label>
      <div className="admin-dialog-actions">
        <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save doctor'}</button>
        <button className="button button-outline" disabled={busy} onClick={onCancel} type="button">Cancel</button>
      </div>
    </form>
  )
}

function PatientForm({ busy, onSubmit, onCancel }) {
  return (
    <form className="portal-form admin-dialog-form" onSubmit={onSubmit}>
      <label>Name<input name="name" autoComplete="name" minLength="2" maxLength="100" required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Temporary password<input name="password" type="password" autoComplete="new-password" minLength="12" required /></label>
      <div className="admin-dialog-actions">
        <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Create Patient account'}</button>
        <button className="button button-outline" disabled={busy} onClick={onCancel} type="button">Cancel</button>
      </div>
    </form>
  )
}

function PasswordResetForm({ account, busy, onSubmit, onCancel }) {
  return (
    <form className="portal-form admin-dialog-form" onSubmit={onSubmit}>
      <p className="admin-dialog-description">Set a one-time temporary password for {account.name}. Their active sessions will end and they must change it at next sign-in.</p>
      <label>Temporary password<input name="temporaryPassword" type="password" autoComplete="new-password" minLength="12" maxLength="128" required /></label>
      <div className="admin-dialog-actions">
        <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Resetting…' : 'Reset password'}</button>
        <button className="button button-outline" disabled={busy} onClick={onCancel} type="button">Cancel</button>
      </div>
    </form>
  )
}

function DepartmentForm({ department, busy, onSubmit, onCancel }) {
  return (
    <form className="portal-form admin-dialog-form admin-department-form" onSubmit={onSubmit}>
      <div className="admin-department-fields">
        <label>Department name<input name="name" defaultValue={department?.name || ''} minLength="2" maxLength="100" required /></label>
        <label>Description<textarea name="description" rows={4} defaultValue={department?.description || ''} maxLength="500" /></label>
      </div>
      <div className="admin-dialog-actions admin-department-actions">
        <button className="button button-outline" disabled={busy} onClick={onCancel} type="button">Cancel</button>
        <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save department'}</button>
      </div>
    </form>
  )
}

function DoctorAssignmentForm({ availableDoctors, doctorId, onDoctorChange, busy, onSubmit, onCancel }) {
  return (
    <form className="portal-form admin-dialog-form" onSubmit={onSubmit}>
      <p className="admin-dialog-description">
        {availableDoctors.length
          ? 'Assign a Doctor to this active department. A Doctor currently in another department will be moved.'
          : 'All Doctors are already assigned to this department, or there are no Doctors available.'}
      </p>
      <label>Doctor
        <select value={doctorId} onChange={(event) => onDoctorChange(event.target.value)} required disabled={!availableDoctors.length}>
          <option value="">Choose Doctor</option>
          {availableDoctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name} · {doctor.department || 'Unassigned'}</option>)}
        </select>
      </label>
      <div className="admin-dialog-actions">
        <button className="button button-primary" disabled={busy || !doctorId} type="submit">{busy ? 'Assigning…' : 'Assign Doctor'}</button>
        <button className="button button-outline" disabled={busy} onClick={onCancel} type="button">Cancel</button>
      </div>
    </form>
  )
}

function doctorIsInDepartment(doctor, department, departments) {
  return doctor.departmentId === department.id
    || (!doctor.departmentId && doctor.department === department.name)
    || (doctor.departmentId && !departments.some((item) => item.id === doctor.departmentId) && doctor.department === department.name)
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
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [departmentStatusFilter, setDepartmentStatusFilter] = useState('')
  const [contactStatusFilter, setContactStatusFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [sortKey, setSortKey] = useState('name')
  const [sortDirection, setSortDirection] = useState('asc')
  const [page, setPage] = useState(1)
  const [doctorDialog, setDoctorDialog] = useState(null)
  const [patientDialog, setPatientDialog] = useState(false)
  const [passwordResetDialog, setPasswordResetDialog] = useState(null)
  const [departmentDialog, setDepartmentDialog] = useState(null)
  const [assignmentDialog, setAssignmentDialog] = useState(null)
  const [assignmentDoctorId, setAssignmentDoctorId] = useState('')
  const [contactDialog, setContactDialog] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  function changeSection(nextSection) {
    setSection(nextSection)
    setSearchInput('')
    setDepartmentFilter('')
    setDepartmentStatusFilter('')
    setContactStatusFilter('')
    setSortKey('name')
    setSortDirection('asc')
    setPage(1)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (section === 'Dashboard') {
        const { data } = await api.get('/admin/dashboard')
        setStats(data)
      } else if (section === 'Doctors') {
        const [doctorResult, departmentResult] = await Promise.all([
          api.get('/admin/doctors'),
          api.get('/admin/departments'),
        ])
        setDoctors(doctorResult.data)
        setDepartments(departmentResult.data)
      } else if (section === 'Patients') {
        const { data } = await api.get('/admin/patients')
        setPatients(data)
      } else if (section === 'Departments') {
        const [departmentResult, doctorResult] = await Promise.all([
          api.get('/admin/departments'),
          api.get('/admin/doctors'),
        ])
        setDepartments(departmentResult.data)
        setDoctors(doctorResult.data)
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
    } finally {
      setLoading(false)
    }
  }, [section])

  useEffect(() => {
    if (authorized === 'authorized') void Promise.resolve().then(load)
  }, [authorized, load])

  async function submitForm(event, path, method = 'post', successMessage = 'Saved.') {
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
      setNotice(successMessage)
      await load()
      return true
    } catch (requestError) {
      if ([401, 403].includes(requestError.response?.status)) return signOut('/admin/sign-in')
      setError(messageFrom(requestError, 'The change could not be saved.'))
      return false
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
      return true
    } catch (requestError) {
      if ([401, 403].includes(requestError.response?.status)) return signOut('/admin/sign-in')
      setError(messageFrom(requestError, 'The item could not be deactivated.'))
      return false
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
      return true
    } catch (requestError) {
      if ([401, 403].includes(requestError.response?.status)) return signOut('/admin/sign-in')
      setError(messageFrom(requestError, 'The status could not be changed.'))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function assignDoctor(event) {
    event.preventDefault()
    if (busy || !assignmentDialog || !assignmentDoctorId) return
    const doctor = doctors.find((item) => item.id === assignmentDoctorId)
    if (!doctor) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await api.patch(`/admin/doctors/${doctor.id}`, { departmentId: assignmentDialog.id })
      setNotice(`${doctor.name} assigned to ${assignmentDialog.name}.`)
      setAssignmentDialog(null)
      setAssignmentDoctorId('')
      await load()
    } catch (requestError) {
      if ([401, 403].includes(requestError.response?.status)) return signOut('/admin/sign-in')
      setError(messageFrom(requestError, 'The Doctor could not be assigned.'))
    } finally {
      setBusy(false)
    }
  }

  async function resetAccountPassword(event) {
    event.preventDefault()
    if (busy || !passwordResetDialog) return
    const temporaryPassword = new FormData(event.currentTarget).get('temporaryPassword')
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await api.post(`/admin/users/${passwordResetDialog.id}/reset-password`, { temporaryPassword })
      setNotice(`Temporary password reset for ${passwordResetDialog.name}. Share it securely; they must change it at next sign-in.`)
      setPasswordResetDialog(null)
    } catch (requestError) {
      if ([401, 403].includes(requestError.response?.status)) return signOut('/admin/sign-in')
      setError(messageFrom(requestError, 'The password could not be reset.'))
    } finally {
      setBusy(false)
    }
  }

  if (authorized === 'loading') return <p className="portal-loading">Verifying Admin session…</p>
  if (authorized === 'unavailable') return <p className="portal-loading" role="alert">Admin portal could not connect to the backend.</p>

  return (
    <AppShell
      role="admin"
      roleLabel="Administrator"
      sections={sections}
      activeSection={section}
      onSectionChange={changeSection}
      onSignOut={() => signOut('/admin/sign-in')}
    >
      <PageHeader
        className="admin-page-header"
        eyebrow="ADMINISTRATION"
        title={section}
        description="Hospital accounts, departments, and emergency services."
        actions={section === 'Doctors' ? (
          <button className="button button-primary admin-header-add" disabled={loading} onClick={() => setDoctorDialog({ doctor: null })} type="button"><Plus size={16} aria-hidden="true" />Add doctor</button>
        ) : section === 'Patients' ? (
          <button className="button button-primary admin-header-add" disabled={loading} onClick={() => setPatientDialog(true)} type="button"><Plus size={16} aria-hidden="true" />Add patient</button>
        ) : section === 'Departments' ? (
          <button className="button button-primary admin-header-add" disabled={loading} onClick={() => setDepartmentDialog({ department: null })} type="button"><Plus size={16} aria-hidden="true" />Add department</button>
        ) : section === 'Emergency contacts' ? (
          <button className="button button-primary admin-header-add" disabled={loading} onClick={() => setContactDialog({ contact: null })} type="button"><Plus size={16} aria-hidden="true" />Add contact</button>
        ) : null}
      />
          {error && <p className="portal-error" role="alert">{error}</p>}
          {notice && <p className="portal-notice" role="status">{notice}</p>}
          <NotificationCenter signInPath="/admin/sign-in" />
          {section === 'Dashboard' && (
            stats ? (
              <>
                <article className="dashboard-welcome">
                  <div><span>HOSPITAL ADMINISTRATION</span><h2>Manage your care community.</h2><p>Coordinate accounts, departments, and emergency contacts.</p></div>
                  <button className="button button-primary" type="button" onClick={() => setSection('Doctors')}>Manage Doctors</button>
                </article>
                <div className="admin-stat-grid">
                  <article><span>Total doctors</span><strong>{stats.doctors}</strong></article>
                  <article><span>Active doctors</span><strong>{stats.activeDoctors}</strong></article>
                  <article><span>Total patients</span><strong>{stats.patients}</strong></article>
                  <article><span>Active patients</span><strong>{stats.activePatients}</strong></article>
                  <article><span>Hospitals</span><strong>{stats.hospitals}</strong></article>
                </div>
              </>
            ) : <p role="status">Loading hospital overview…</p>
          )}

          {section === 'Doctors' && (
            <>
              <AdminRecordList
                items={doctors.filter((doctor) => !departmentFilter || doctor.departmentId === departmentFilter)}
                columns={[
                  { key: 'name', label: 'Name' },
                  { key: 'email', label: 'Email' },
                  { key: 'username', label: 'Username' },
                  { key: 'phone', label: 'Phone', render: (doctor) => doctor.phone || 'Not provided' },
                  { key: 'specialty', label: 'Specialization', render: (doctor) => doctor.specialty || 'Not provided' },
                  { key: 'department', label: 'Department', render: (doctor) => doctor.department || 'Not assigned' },
                  { key: 'active', label: 'Status', sortValue: (doctor) => Number(doctor.active), render: (doctor) => <span><StatusBadge tone={doctor.active ? 'success' : 'neutral'}>{doctor.active ? 'Active' : 'Inactive'}</StatusBadge>{!doctor.active && doctor.scheduledDeletionAt && <small className="admin-status-detail">Inactive (Scheduled for deletion on {new Date(doctor.scheduledDeletionAt).toLocaleString()})</small>}</span> },
                ]}
                getSearchText={(doctor) => [doctor.name, doctor.email, doctor.username, doctor.phone, doctor.specialty, doctor.department].join(' ')}
                search={searchInput}
                onSearchChange={(value) => { setSearchInput(value); setPage(1) }}
                searchLabel="Search doctors"
                filters={
                  <label>Filter by department
                    <select value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1) }}>
                      <option value="">All departments</option>
                      {departments.map((item) => <option key={item.id} value={item.id}>{item.name}{item.active ? '' : ' (inactive)'}</option>)}
                    </select>
                  </label>
                }
                sortKey={sortKey}
                sortDirection={sortDirection}
                onSortChange={(key, direction) => { setSortKey(key); setSortDirection(direction); setPage(1) }}
                page={page}
                onPageChange={setPage}
                renderActions={(doctor) => (
                  <>
                    <button aria-label={`Edit ${doctor.name}`} className="admin-action-button admin-action-edit" disabled={busy} onClick={() => setDoctorDialog({ doctor })} title="Edit doctor" type="button"><Pencil size={15} aria-hidden="true" /></button>
                    <button aria-label={`Reset password for ${doctor.name}`} className="admin-action-button admin-action-reset" disabled={busy} onClick={() => setPasswordResetDialog({ id: doctor.id, name: doctor.name })} title="Reset password" type="button"><KeyRound size={15} aria-hidden="true" /></button>
                    {doctor.active
                      ? <button aria-label={`Remove ${doctor.name}`} className="admin-action-button admin-action-remove" disabled={busy} onClick={() => setConfirmation({ itemName: doctor.name, message: `Remove ${doctor.name}'s Doctor account? They will be inactive immediately and permanently deleted after seven days unless reactivated.`, action: () => deactivate(`/admin/doctors/${doctor.id}`) })} title="Remove doctor" type="button"><Trash2 size={15} aria-hidden="true" /></button>
                      : <button aria-label={`Reactivate ${doctor.name}`} className="admin-action-button admin-action-reset" disabled={busy} onClick={() => setActive(`/admin/doctors/${doctor.id}`, true)} title="Reactivate doctor" type="button"><RotateCcw size={15} aria-hidden="true" /></button>}
                  </>
                )}
                loading={loading}
                emptyTitle="No doctors in this hospital"
              />
            </>
          )}

          {section === 'Patients' && (
            <>
              <AdminRecordList
                items={patients}
                columns={[
                  { key: 'name', label: 'Name' },
                  { key: 'email', label: 'Email' },
                  { key: 'active', label: 'Status', sortValue: (patient) => Number(patient.active), render: (patient) => <StatusBadge tone={patient.active ? 'success' : 'neutral'}>{patient.active ? 'Active' : 'Inactive'}</StatusBadge> },
                ]}
                getSearchText={(patient) => `${patient.name} ${patient.email}`}
                search={searchInput}
                onSearchChange={(value) => { setSearchInput(value); setPage(1) }}
                searchLabel="Search patients"
                sortKey={sortKey}
                sortDirection={sortDirection}
                onSortChange={(key, direction) => { setSortKey(key); setSortDirection(direction); setPage(1) }}
                page={page}
                onPageChange={setPage}
                renderActions={(patient) => (
                  <>
                    {patient.active && <button aria-label={`Reset password for ${patient.name}`} className="admin-action-button admin-action-reset" disabled={busy} onClick={() => setPasswordResetDialog({ id: patient.id, name: patient.name })} title="Reset password" type="button"><KeyRound size={15} aria-hidden="true" /></button>}
                    {patient.active && <button aria-label={`Remove ${patient.name}`} className="admin-action-button admin-action-remove" disabled={busy} onClick={() => setConfirmation({
                      itemName: patient.name,
                      message: `Permanently delete ${patient.name}'s account and associated profile, records, appointments, shares, and notifications? This action is permanent and cannot be undone.`,
                      action: () => deactivate(`/admin/patients/${patient.id}`),
                    })} title="Remove patient" type="button"><Trash2 size={15} aria-hidden="true" /></button>}
                  </>
                )}
                loading={loading}
                emptyTitle="No patients in this hospital"
              />
            </>
          )}

          {section === 'Departments' && (
            <AdminRecordList
              items={departments.filter((department) => !departmentStatusFilter || String(Boolean(department.active)) === departmentStatusFilter)}
              columns={[
                { key: 'name', label: 'Department' },
                { key: 'description', label: 'Description', render: (department) => department.description || 'No description' },
                {
                  key: 'doctors',
                  label: 'Doctors',
                  sortValue: (department) => doctors.filter((doctor) => doctorIsInDepartment(doctor, department, departments)).length,
                  render: (department) => {
                    const assigned = doctors.filter((doctor) => doctorIsInDepartment(doctor, department, departments))
                    return assigned.length ? assigned.map((doctor) => doctor.name).join(', ') : 'No doctors assigned'
                  },
                },
                { key: 'active', label: 'Status', sortValue: (department) => Number(department.active), render: (department) => <StatusBadge tone={department.active ? 'success' : 'neutral'}>{department.active ? 'Active' : 'Inactive'}</StatusBadge> },
              ]}
              getSearchText={(department) => [
                department.name,
                department.description,
                ...doctors.filter((doctor) => doctorIsInDepartment(doctor, department, departments)).map((doctor) => doctor.name),
              ].join(' ')}
              search={searchInput}
              onSearchChange={(value) => { setSearchInput(value); setPage(1) }}
              searchLabel="Search departments and Doctors"
              filters={
                <label>Status
                  <select value={departmentStatusFilter} onChange={(event) => { setDepartmentStatusFilter(event.target.value); setPage(1) }}>
                    <option value="">All statuses</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
              }
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSortChange={(key, direction) => { setSortKey(key); setSortDirection(direction); setPage(1) }}
              page={page}
              onPageChange={setPage}
              renderActions={(department) => {
                const assignedDoctors = doctors.filter((doctor) => doctorIsInDepartment(doctor, department, departments))
                const activeDoctors = assignedDoctors.filter((doctor) => doctor.active)
                return (
                  <>
                    <button aria-label={`Edit ${department.name}`} className="admin-action-button admin-action-edit" disabled={busy} onClick={() => setDepartmentDialog({ department })} title="Edit department" type="button"><Pencil size={15} aria-hidden="true" /></button>
                    {department.active && <button aria-label={`Assign doctor to ${department.name}`} className="admin-action-button admin-action-edit" disabled={busy} onClick={() => { setAssignmentDialog(department); setAssignmentDoctorId('') }} title="Assign doctor" type="button"><UserRoundPlus size={15} aria-hidden="true" /></button>}
                    {department.active
                      ? <button aria-label={`Remove ${department.name}`} className="admin-action-button admin-action-remove" disabled={busy} onClick={() => setConfirmation({
                          itemName: department.name,
                          message: assignedDoctors.length
                            ? `Remove ${department.name}? Assigned Doctors: ${assignedDoctors.map((doctor) => doctor.name).join(', ')}. Active Doctors must be moved or deactivated first.`
                            : `Remove ${department.name}? It will be deactivated and hidden from Doctor selection.`,
                          blocked: activeDoctors.length > 0,
                          action: () => deactivate(`/admin/departments/${department.id}`),
                        })} title="Remove department" type="button"><Trash2 size={15} aria-hidden="true" /></button>
                      : <button aria-label={`Reactivate ${department.name}`} className="admin-action-button admin-action-reset" disabled={busy} onClick={() => setActive(`/admin/departments/${department.id}`, true)} title="Reactivate department" type="button"><RotateCcw size={15} aria-hidden="true" /></button>}
                  </>
                )
              }}
              loading={loading}
              emptyTitle="No departments configured"
            />
          )}

          {section === 'Emergency contacts' && (
            <AdminRecordList
              items={contacts.filter((contact) => !contactStatusFilter || String(Boolean(contact.active)) === contactStatusFilter)}
              columns={[
                { key: 'label', label: 'Contact label' },
                { key: 'number', label: 'Phone number' },
                { key: 'primary', label: 'Priority', sortValue: (contact) => Number(contact.primary), render: (contact) => contact.primary ? <StatusBadge tone="info">Primary</StatusBadge> : 'Standard' },
                { key: 'active', label: 'Status', sortValue: (contact) => Number(contact.active), render: (contact) => <StatusBadge tone={contact.active ? 'success' : 'neutral'}>{contact.active ? 'Active' : 'Inactive'}</StatusBadge> },
              ]}
              getSearchText={(contact) => `${contact.label} ${contact.number}`}
              search={searchInput}
              onSearchChange={(value) => { setSearchInput(value); setPage(1) }}
              searchLabel="Search emergency contacts"
              filters={
                <label>Status
                  <select value={contactStatusFilter} onChange={(event) => { setContactStatusFilter(event.target.value); setPage(1) }}>
                    <option value="">All statuses</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
              }
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSortChange={(key, direction) => { setSortKey(key); setSortDirection(direction); setPage(1) }}
              page={page}
              onPageChange={setPage}
              renderActions={(contact) => (
                <>
                  <button aria-label={`Edit ${contact.label}`} className="admin-action-button admin-action-edit" disabled={busy} onClick={() => setContactDialog({ contact })} title="Edit contact" type="button"><Pencil size={15} aria-hidden="true" /></button>
                  {contact.active && (
                    <button
                      className="admin-action-button admin-action-remove"
                      aria-label={`Remove ${contact.label}`}
                      disabled={busy}
                      onClick={() => setConfirmation({
                        itemName: contact.label,
                        message: `Remove ${contact.label}? It will be marked inactive and will no longer be offered as an emergency contact.`,
                        action: () => deactivate(`/admin/emergency-contacts/${contact.id}`),
                      })}
                      type="button"
                      title="Remove contact"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  )}
                </>
              )}
              loading={loading}
              emptyTitle="No emergency contacts configured"
            />
          )}
          {doctorDialog && (
            <AdminDialog
              title={doctorDialog.doctor ? `Edit Doctor: ${doctorDialog.doctor.name}` : 'Add Doctor'}
              onClose={() => setDoctorDialog(null)}
            >
              <DoctorForm
                doctor={doctorDialog.doctor}
                departments={departments}
                busy={busy}
                onCancel={() => setDoctorDialog(null)}
                onSubmit={async (event) => {
                  const doctor = doctorDialog.doctor
                  const saved = await submitForm(
                    event,
                    doctor ? `/admin/doctors/${doctor.id}` : '/admin/doctors',
                    doctor ? 'patch' : 'post',
                    doctor ? 'Doctor details updated.' : 'Doctor account created.',
                  )
                  if (saved) setDoctorDialog(null)
                }}
              />
            </AdminDialog>
          )}
          {patientDialog && (
            <AdminDialog title="Add Patient" onClose={() => !busy && setPatientDialog(false)}>
              <PatientForm
                busy={busy}
                onCancel={() => setPatientDialog(false)}
                onSubmit={async (event) => {
                  const saved = await submitForm(event, '/admin/patients', 'post', 'Patient account created.')
                  if (saved) setPatientDialog(false)
                }}
              />
            </AdminDialog>
          )}
          {passwordResetDialog && (
            <AdminDialog title={`Reset password: ${passwordResetDialog.name}`} onClose={() => !busy && setPasswordResetDialog(null)}>
              <PasswordResetForm
                account={passwordResetDialog}
                busy={busy}
                onSubmit={resetAccountPassword}
                onCancel={() => setPasswordResetDialog(null)}
              />
            </AdminDialog>
          )}
          {departmentDialog && (
            <AdminDialog
              title={departmentDialog.department ? `Edit department: ${departmentDialog.department.name}` : 'Add department'}
              onClose={() => !busy && setDepartmentDialog(null)}
            >
              <DepartmentForm
                department={departmentDialog.department}
                busy={busy}
                onCancel={() => setDepartmentDialog(null)}
                onSubmit={async (event) => {
                  const department = departmentDialog.department
                  const saved = await submitForm(
                    event,
                    department ? `/admin/departments/${department.id}` : '/admin/departments',
                    department ? 'patch' : 'post',
                    department ? 'Department updated.' : 'Department created.',
                  )
                  if (saved) setDepartmentDialog(null)
                }}
              />
            </AdminDialog>
          )}
          {assignmentDialog && (
            <AdminDialog title={`Assign Doctors: ${assignmentDialog.name}`} onClose={() => !busy && setAssignmentDialog(null)}>
              <DoctorAssignmentForm
                availableDoctors={doctors.filter((doctor) => doctor.active && !doctorIsInDepartment(doctor, assignmentDialog, departments))}
                doctorId={assignmentDoctorId}
                onDoctorChange={setAssignmentDoctorId}
                busy={busy}
                onSubmit={assignDoctor}
                onCancel={() => setAssignmentDialog(null)}
              />
              <div className="admin-assigned-doctors">
                <h3>Currently assigned</h3>
                {doctors.filter((doctor) => doctorIsInDepartment(doctor, assignmentDialog, departments)).length
                  ? <ul>{doctors.filter((doctor) => doctorIsInDepartment(doctor, assignmentDialog, departments)).map((doctor) => <li key={doctor.id}>{doctor.name}{doctor.active ? '' : ' (inactive)'}</li>)}</ul>
                  : <p>No Doctors are currently assigned.</p>}
              </div>
            </AdminDialog>
          )}
          {contactDialog && (
            <AdminDialog
              title={contactDialog.contact ? `Edit emergency contact: ${contactDialog.contact.label}` : 'Add emergency contact'}
              onClose={() => !busy && setContactDialog(null)}
            >
              <AdminEmergencyContactForm
                contact={contactDialog.contact}
                busy={busy}
                onCancel={() => setContactDialog(null)}
                onSubmit={async (event) => {
                  const contact = contactDialog.contact
                  const saved = await submitForm(
                    event,
                    contact ? `/admin/emergency-contacts/${contact.id}` : '/admin/emergency-contacts',
                    contact ? 'patch' : 'post',
                    contact ? 'Emergency contact updated.' : 'Emergency contact added.',
                  )
                  if (saved) setContactDialog(null)
                }}
              />
            </AdminDialog>
          )}
          {confirmation && (
            <AdminDialog title={`Confirm removal: ${confirmation.itemName}`} onClose={() => !busy && setConfirmation(null)}>
              <div className="admin-confirm-content">
                <p>{confirmation.message}</p>
                {confirmation.blocked && <p className="admin-confirm-warning" role="alert">Move or deactivate the assigned active Doctors before removing this department.</p>}
                <div className="admin-dialog-actions">
                  <button
                    className="button button-emergency"
                    disabled={busy || confirmation.blocked}
                    onClick={async () => {
                      if (await confirmation.action()) setConfirmation(null)
                    }}
                    type="button"
                  >
                    {busy ? 'Removing…' : confirmation.blocked ? 'Reassign Doctors first' : 'Confirm removal'}
                  </button>
                  <button className="button button-outline" disabled={busy} onClick={() => setConfirmation(null)} type="button">{confirmation.blocked ? 'Close' : 'Cancel'}</button>
                </div>
              </div>
            </AdminDialog>
          )}
    </AppShell>
  )
}
