import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import NotificationCenter from '../../components/shared/NotificationCenter'
import usePortalGuard from '../../hooks/usePortalGuard'
import { signOut } from '../../services/session'
import { openPrivateDocument } from '../../services/privateDocuments'
import { portalMessageFrom as messageFrom } from '../../utils/errorMessage'
import { AppShell } from '../../layouts/AppShell'
import { PageHeader } from '../../components/shared/PageHeader'
import StatusBadge from '../../components/shared/StatusBadge'
import PaginatedItems from '../../components/shared/PaginatedItems'

const sections = ['Dashboard', 'Shared Patients', 'Appointments', 'Clinical Updates', 'Shared Documents']

export default function DoctorPortal() {
  const authorized = usePortalGuard('/doctor/dashboard', '/doctor/sign-in')
  const [section, setSection] = useState('Dashboard')
  const [stats, setStats] = useState(null)
  const [patients, setPatients] = useState([])
  const [appointments, setAppointments] = useState([])
  const [documents, setDocuments] = useState([])
  const [doctorName, setDoctorName] = useState('')
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [clearingAppointmentId, setClearingAppointmentId] = useState('')
  const [respondingAppointmentId, setRespondingAppointmentId] = useState('')

  const load = useCallback(async () => {
    try {
      const endpoint = {
        Dashboard: '/doctor/dashboard',
        'Shared Patients': '/doctor/patients',
        Appointments: '/doctor/appointments',
        'Clinical Updates': '/doctor/patients',
        'Shared Documents': '/documents',
      }[section]
      const { data } = await api.get(endpoint)
      if (section === 'Dashboard') setStats(data)
      if (section === 'Shared Patients' || section === 'Clinical Updates') setPatients(data)
      if (section === 'Appointments') setAppointments(data)
      if (section === 'Shared Documents') setDocuments(data)
      setError('')
    } catch (requestError) {
      if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        signOut('/doctor/sign-in')
        return
      }
      setError(messageFrom(requestError, 'This section could not be loaded.'))
    }
  }, [section])

  useEffect(() => {
    if (authorized === 'authorized') void Promise.resolve().then(load)
  }, [authorized, load])

  useEffect(() => {
    if (authorized !== 'authorized') return
    api.get('/auth/me')
      .then(({ data }) => setDoctorName(data.name || ''))
      .catch((requestError) => {
        if ([401, 403].includes(requestError.response?.status)) signOut('/doctor/sign-in')
      })
  }, [authorized])

  const handleNotification = useCallback((notification) => {
    setNotice(notification.message)
    void load()
  }, [load])

  async function openProfile(patientId) {
    setError('')
    try {
      const { data } = await api.get(`/doctor/patients/${patientId}/profile`)
      setSelectedProfile(data)
    } catch (requestError) {
      setError(messageFrom(requestError, 'This Patient has not granted profile access.'))
    }
  }

  async function submitClinicalUpdate(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    if (!values.patientId || ![values.note, values.resultSummary, values.prescription].some((value) => value?.trim().length >= 3)) {
      setError('Choose an authorized Patient and add a note, result summary, or text prescription.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.post(`/doctor/patients/${values.patientId}/clinical-updates`, {
        note: values.note || '',
        resultSummary: values.resultSummary || '',
        prescription: values.prescription || '',
      })
      setNotice('Clinical update saved and Patient notified.')
      form.reset()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Clinical update could not be saved.'))
    } finally {
      setBusy(false)
    }
  }

  async function respond(appointmentId, status, form) {
    if (respondingAppointmentId) return
    const values = Object.fromEntries(new FormData(form))
    setRespondingAppointmentId(appointmentId)
    setError('')
    setNotice('')
    try {
      await api.patch(`/doctor/appointments/${appointmentId}/respond`, {
        status,
        responseNote: values.responseNote || '',
        ...(status === 'DECLINED' ? { requestAgainAfter: values.requestAgainAfter } : {}),
      })
      setNotice(status === 'ACCEPTED' ? 'Appointment accepted; Patient notified.' : 'Appointment declined; Patient notified.')
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Appointment response could not be saved.'))
    } finally {
      setRespondingAppointmentId('')
    }
  }

  async function clearAppointment(appointment) {
    if (!['ACCEPTED', 'DECLINED'].includes(appointment.status)) return
    if (!window.confirm('Clear this completed appointment from your list?')) return

    setClearingAppointmentId(appointment.id)
    setError('')
    try {
      await api.patch(`/doctor/appointments/${appointment.id}/clear`)
      setAppointments((current) => current.filter((item) => item.id !== appointment.id))
      setNotice('Appointment cleared from your list.')
    } catch (requestError) {
      setError(messageFrom(requestError, 'Appointment could not be cleared.'))
    } finally {
      setClearingAppointmentId('')
    }
  }

  async function download(documentId) {
    try {
      await openPrivateDocument(`/documents/${documentId}/download`)
    } catch (requestError) {
      setError(messageFrom(requestError, 'Document access is unavailable.'))
    }
  }

  if (authorized === 'loading') return <p className="portal-loading">Verifying Doctor session…</p>
  if (authorized === 'unavailable') return <p className="portal-loading" role="alert">Doctor portal could not connect to the backend.</p>

  return (
    <AppShell
      role="doctor"
      roleLabel="Doctor"
      userName={doctorName}
      sections={sections}
      activeSection={section}
      onSectionChange={setSection}
      onSignOut={() => signOut('/doctor/sign-in')}
    >
      <PageHeader eyebrow="DOCTOR WORKSPACE" title={section} description="Secure, permission-aware care management." />
          {error && <p className="portal-error" role="alert">{error}</p>}
          {notice && <p className="portal-notice" role="status">{notice}</p>}
          <NotificationCenter onNotification={handleNotification} signInPath="/doctor/sign-in" />

          {section === 'Dashboard' && (stats ? (
            <>
              <article className="dashboard-welcome">
                <div><span>CLINICAL WORKSPACE</span><h2>Care at a glance.</h2><p>Review appointments and patients who have granted profile access.</p></div>
                <button className="button button-primary" type="button" onClick={() => setSection('Clinical Updates')}>Write an update</button>
              </article>
              <div className="portal-grid">
                <article className="portal-card"><h2>Pending appointments</h2><strong>{stats.pendingAppointments}</strong></article>
                <article className="portal-card"><h2>Authorized Patients</h2><strong>{stats.sharedPatients}</strong></article>
                <article className="portal-card"><h2>Clinical updates</h2><strong>{stats.clinicalUpdates}</strong></article>
              </div>
            </>
          ) : <p role="status">Loading your overview…</p>)}

          {section === 'Shared Patients' && (
            <div className="portal-grid">
              <PaginatedItems items={patients} ariaLabel="Shared patient pages" renderItem={(profile) => (
                <article className="portal-card" key={profile.patientId?.id}>
                  <h2>{profile.patientId?.name || 'Patient'}</h2>
                  <p>Only information covered by the Patient's active profile permission is shown.</p>
                  <button className="button button-primary" onClick={() => openProfile(profile.patientId?.id)} type="button">View authorized profile</button>
                  {selectedProfile?.patientId?.id === profile.patientId?.id && (
                    <div className="profile-summary">
                      <p>Blood group: {selectedProfile.bloodGroup || 'Not provided'}</p>
                      <p>Allergies: {(selectedProfile.allergies || []).join(', ') || 'None recorded'}</p>
                      <p>Medications: {(selectedProfile.medications || []).join(', ') || 'None recorded'}</p>
                  <p>Symptoms: {(selectedProfile.symptoms || []).join(', ') || 'None recorded'}</p>
                      <p>Conditions: {(selectedProfile.chronicConditions || []).join(', ') || 'None recorded'}</p>
                    </div>
                  )}
                </article>
              )} />
              {!patients.length && <p className="portal-empty">No authorized patients available. Patients must grant profile access before you can create clinical updates.</p>}
            </div>
          )}

          {section === 'Appointments' && (
            <div className="portal-stack">
              <PaginatedItems items={appointments} ariaLabel="Doctor appointment pages" renderItem={(appointment) => (
                <form className="portal-card portal-form" key={appointment.id} onSubmit={(event) => event.preventDefault()}>
                  <h2>{appointment.patientId?.name || 'Patient'}</h2>
                  <StatusBadge tone={appointment.status === 'ACCEPTED' ? 'success' : appointment.status === 'DECLINED' ? 'error' : 'warning'}>{appointment.status}</StatusBadge>
                  <p>{appointment.preferredDay}, {new Date(appointment.preferredDate).toLocaleDateString()} at {appointment.preferredTime}</p>
                  <p>{appointment.patientNotes || 'No Patient notes'}</p>
                  <small>Submitted {new Date(appointment.submittedAt).toLocaleString()}</small>
                  {appointment.status === 'PENDING' && (
                    <>
                      <label>Response / decline reason<textarea name="responseNote" maxLength="1500" /></label>
                      <label>For a decline: when can the Patient request again?<input name="requestAgainAfter" type="date" /></label>
                      <div className="portal-actions">
                        <button className="button button-primary" disabled={Boolean(respondingAppointmentId)} onClick={(event) => respond(appointment.id, 'ACCEPTED', event.currentTarget.form)} type="button">{respondingAppointmentId === appointment.id ? 'Saving…' : 'Accept'}</button>
                        <button className="button button-outline" disabled={Boolean(respondingAppointmentId)} onClick={(event) => {
                          const form = event.currentTarget.form
                          if (!form.elements.responseNote.value.trim() || !form.elements.requestAgainAfter.value) {
                            setError('A decline reason and next-request date are required.')
                            return
                          }
                          respond(appointment.id, 'DECLINED', form)
                        }} type="button">Decline</button>
                      </div>
                    </>
                  )}
                  {appointment.responseNote && <p>{appointment.responseNote}</p>}
                  {appointment.requestAgainAfter && <p>Patient may request again after {new Date(appointment.requestAgainAfter).toLocaleDateString()}.</p>}
                  {['ACCEPTED', 'DECLINED'].includes(appointment.status) && (
                    <div className="portal-actions">
                      <button className="button button-outline" disabled={Boolean(clearingAppointmentId)} onClick={() => clearAppointment(appointment)} type="button">
                        {clearingAppointmentId === appointment.id ? 'Clearing…' : 'Clear'}
                      </button>
                    </div>
                  )}
                </form>
              )} />
              {!appointments.length && <p className="portal-empty">No appointment requests.</p>}
            </div>
          )}

          {section === 'Clinical Updates' && (
            <div className="portal-stack">
              <form className="portal-form portal-card" onSubmit={submitClinicalUpdate}>
                <h2>Write a clinical update</h2>
                <label>Authorized Patient<select name="patientId" required defaultValue=""><option value="">Choose Patient</option>{patients.map((profile) => <option key={profile.patientId?.id || profile.patientId?._id} value={profile.patientId?.id || profile.patientId?._id}>{profile.patientId?.name || 'Patient'}</option>)}</select></label>
                <label>Clinical note<textarea name="note" maxLength="5000" /></label>
                <label>Result summary<textarea name="resultSummary" maxLength="5000" /></label>
                <label>Text prescription<textarea name="prescription" maxLength="5000" /></label>
                {!patients.length && <p className="portal-empty">No authorized patients available. Patients must grant profile access before you can create clinical updates.</p>}
                <button className="button button-primary" type="submit" disabled={busy || !patients.length}>{busy ? 'Saving…' : 'Save and notify Patient'}</button>
              </form>
            </div>
          )}

          {section === 'Shared Documents' && (
            <div className="portal-stack">
              <PaginatedItems items={documents} ariaLabel="Shared document pages" renderItem={(document) => (
                <article className="portal-card portal-list-row" key={document.id}>
                  <div><strong>{document.originalName}</strong><small>{new Date(document.createdAt).toLocaleString()}</small></div>
                  <button className="button button-primary" onClick={() => download(document.id)} type="button">Preview / download</button>
                </article>
              )} />
              {!documents.length && <p className="portal-empty">No active documents have been shared with you.</p>}
            </div>
          )}
    </AppShell>
  )
}
