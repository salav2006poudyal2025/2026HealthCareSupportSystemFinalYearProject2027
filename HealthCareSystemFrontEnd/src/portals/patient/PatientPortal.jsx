import { useCallback, useEffect, useState } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { ExternalLink, MapPin } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import api from '../../services/api'
import usePortalGuard from '../../hooks/usePortalGuard'
import { signOut } from '../../services/session'
import { messageFrom } from '../../utils/errorMessage'
import { AppShell } from '../../layouts/AppShell'
import { PageHeader } from '../../components/shared/PageHeader'
import StatusBadge from '../../components/shared/StatusBadge'
import EmergencyCallAction from '../../components/shared/EmergencyCallAction'
import PatientProfileSection from '../../components/patient/PatientProfileSection'
import PatientDoctorFinder from '../../components/patient/PatientDoctorFinder'
import PaginatedItems from '../../components/shared/PaginatedItems'
import Icon from '../../components/shared/Icon'
import DocumentPreviewModal from '../../components/documents/DocumentPreviewModal'

const sections = ['Dashboard', 'My Profile', 'AI Health Assistant', 'Medical Records', 'Find Doctors', 'My Appointments', 'Clinical Updates', 'Emergency']
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function distanceInKm(origin, destination) {
  if (!origin || !destination) return null
  const radians = (degrees) => degrees * Math.PI / 180
  const earthRadiusKm = 6371
  const latitudeDistance = radians(destination.latitude - origin.latitude)
  const longitudeDistance = radians(destination.longitude - origin.longitude)
  const a =
    Math.sin(latitudeDistance / 2) ** 2 +
    Math.cos(radians(origin.latitude)) *
      Math.cos(radians(destination.latitude)) *
      Math.sin(longitudeDistance / 2) ** 2
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const triageCategories = {
  HOME_SELF_CARE: { label: 'Home self-care', tone: 'success' },
  NEARBY_PHARMACY_VISIT: { label: 'Nearby pharmacy visit', tone: 'info' },
  DOCTOR_CONSULTATION: { label: 'Doctor consultation', tone: 'warning' },
  IMMEDIATE_HOSPITAL_CARE: { label: 'Immediate hospital care', tone: 'emergency' },
}

export default function PatientPortal() {
  const authorized = usePortalGuard('/patient/profile', '/patient/sign-in')
  const [section, setSection] = useState('Dashboard')
  const [appointmentDoctorId, setAppointmentDoctorId] = useState('')
  const [profile, setProfile] = useState(null)
  const [profileStatus, setProfileStatus] = useState('loading')
  const [profileDoctorId, setProfileDoctorId] = useState('')
  const [doctors, setDoctors] = useState([])
  const [appointments, setAppointments] = useState([])
  const [documents, setDocuments] = useState([])
  const [previewDocument, setPreviewDocument] = useState(null)
  const [selectedDocumentName, setSelectedDocumentName] = useState('')
  const [updates, setUpdates] = useState([])
  const [permissions, setPermissions] = useState([])
  const [documentShares, setDocumentShares] = useState({})
  const [shareLinks, setShareLinks] = useState([])
  const [createdShareUrl, setCreatedShareUrl] = useState('')
  const [emergency, setEmergency] = useState(null)
  const [emergencyStatus, setEmergencyStatus] = useState('loading')
  const [triage, setTriage] = useState(null)
  const [places, setPlaces] = useState([])
  const [location, setLocation] = useState(null)
  const [locationName, setLocationName] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [clearingAppointmentId, setClearingAppointmentId] = useState('')
  const [manualPlace, setManualPlace] = useState('')
  const [regeneratingCode, setRegeneratingCode] = useState(false)

  const load = useCallback(async () => {
    setError('')
    const results = await Promise.allSettled([
      api.get('/patient/profile'),
      api.get('/patient/doctors'),
      api.get('/patient/appointments'),
      api.get('/documents'),
      api.get('/patient/clinical-updates'),
      api.get('/patient/access'),
      api.get('/patient/share-links'),
      api.get('/patient/emergency'),
    ])
    const setters = [
      setProfile,
      (value) => setDoctors(Array.isArray(value) ? value : []),
      setAppointments,
      setDocuments,
      setUpdates,
      setPermissions,
      setShareLinks,
      setEmergency,
    ]
    let firstError
    let unauthorized = false
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        setters[index](result.value.data)
        if (index === 0) setProfileStatus('loaded')
        if (index === 7) setEmergencyStatus('loaded')
      }
      else if ([401, 403].includes(result.reason.response?.status)) unauthorized = true
      else {
        if (index === 0) setProfileStatus('error')
        if (index === 7) setEmergencyStatus('error')
        firstError ||= messageFrom(result.reason, 'Some portal data could not be loaded.')
      }
    })
    if (unauthorized) return signOut('/patient/sign-in')
    if (firstError) setError(firstError)
  }, [])

  useEffect(() => {
    if (authorized === 'authorized') void Promise.resolve().then(load)
  }, [authorized, load])

  const handleNotification = useCallback((notification) => {
    setNotice(notification.message)
    if (notification.type === 'APPOINTMENT_RESPONSE' || notification.type === 'CLINICAL_UPDATE') void load()
  }, [load])

  async function submitProfile(event) {
    event.preventDefault()
    if (busy) return false
    setBusy(true)
    setError('')
    setNotice('')
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const list = (value) => value.split(',').map((item) => item.trim()).filter(Boolean)
    const date = values.dateOfBirth ? new Date(`${values.dateOfBirth}T12:00:00.000Z`).toISOString() : null
    try {
      const { data } = await api.put('/patient/profile', {
        ...values,
        dateOfBirth: date,
        allergies: list(values.allergies || ''),
        medications: list(values.medications || ''),
        symptoms: list(values.symptoms || ''),
        chronicConditions: list(values.chronicConditions || ''),
      })
      setProfile(data)
      setNotice('Your profile was saved.')
      return true
    } catch (requestError) {
      setError(messageFrom(requestError, 'The profile could not be saved.'))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function submitTriage(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setTriage(null)
    const values = Object.fromEntries(new FormData(event.currentTarget))
    try {
      const { data } = await api.post('/patient/triage', values)
      setTriage(data)
    } catch (requestError) {
      setError(messageFrom(requestError, 'AI triage is unavailable. If symptoms are urgent, contact emergency services.'))
    } finally {
      setBusy(false)
    }
  }

  async function submitAppointment(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    setError('')
    setNotice('')
    setBusy(true)
    const values = Object.fromEntries(new FormData(form))
    const selectedDate = new Date(`${values.preferredDate}T12:00:00.000Z`)
    values.preferredDay = weekdays[selectedDate.getUTCDay()]
    try {
      await api.post('/patient/appointments', values)
      setNotice('Appointment request submitted.')
      setAppointmentDoctorId('')
      form.reset()
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Appointment request could not be submitted.'))
    } finally {
      setBusy(false)
    }
  }

  async function clearAppointment(appointment) {
    if (!['ACCEPTED', 'DECLINED'].includes(appointment.status)) return
    if (!window.confirm('Clear this completed appointment from your list?')) return

    setClearingAppointmentId(appointment.id)
    setError('')
    try {
      await api.patch(`/patient/appointments/${appointment.id}/clear`)
      setAppointments((current) => current.filter((item) => item.id !== appointment.id))
      setNotice('Appointment cleared from your list.')
    } catch (requestError) {
      setError(messageFrom(requestError, 'Appointment could not be cleared.'))
    } finally {
      setClearingAppointmentId('')
    }
  }

  async function uploadDocument(event) {
    event.preventDefault()
    const form = event.currentTarget
    const file = form.elements.file.files[0]
    if (!file) {
      setError('Select a PDF or image to upload.')
      return
    }
    if (file.size === 0) {
      setError('The selected file is empty.')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('File exceeds the 15 MB upload limit.')
      return
    }
    if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only PDF, JPEG, PNG, and WebP files are supported.')
      return
    }
    const formData = new FormData(form)
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      setNotice('Document uploaded securely.')
      form.reset()
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Document upload failed.'))
    } finally {
      setBusy(false)
    }
  }

  async function shareDocument(documentId, event) {
    const doctorId = event.currentTarget.form.elements.doctorId.value
    if (!doctorId) {
      setError('Select a Doctor before sharing.')
      return
    }
    try {
      await api.post(`/documents/${documentId}/shares`, { doctorId })
      setNotice('Document shared with the selected Doctor.')
      setError('')
    } catch (requestError) {
      setError(messageFrom(requestError, 'Document access could not be granted.'))
    }
  }

  async function showDocumentShares(documentId) {
    try {
      const { data } = await api.get(`/documents/${documentId}/shares`)
      setDocumentShares((current) => ({ ...current, [documentId]: data }))
      setNotice(data.length ? `Shared with: ${data.map((item) => item.doctorId?.name || 'Doctor').join(', ')}` : 'This document is not shared.')
      setError('')
    } catch (requestError) {
      setError(messageFrom(requestError, 'Share permissions could not be loaded.'))
    }
  }

  async function revokeDocumentShare(documentId, doctorId) {
    try {
      await api.delete(`/documents/${documentId}/shares/${doctorId}`)
      setNotice('Document access revoked.')
      setError('')
      await showDocumentShares(documentId)
    } catch (requestError) {
      setError(messageFrom(requestError, 'Access could not be revoked.'))
    }
  }

  async function deleteDocument(documentId) {
    if (!window.confirm('Permanently delete this document? Active sharing permissions will be revoked.')) return
    if (busy) return
    setBusy(true)
    try {
      await api.delete(`/documents/${documentId}`)
      setNotice('Document permanently deleted and active shares revoked.')
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Document could not be deleted.'))
    } finally {
      setBusy(false)
    }
  }

  async function submitShareLink(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    if (!/^\d{8}$/.test(profile?.recipientAccessCode || '') || values.accessCode !== profile.recipientAccessCode) {
      setError('Your recipient access code is not ready. Reload your profile and try again.')
      return
    }
    values.documentIds = Array.from(form.querySelectorAll('input[name="documentIds"]:checked')).map((input) => input.value)
    values.expiresInHours = Number(values.expiresInHours)
    try {
      const { data } = await api.post('/patient/share-links', values)
      setCreatedShareUrl(data.url)
      setNotice('Private link created. Share the link and access code separately.')
      setError('')
      form.reset()
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Secure link could not be created.'))
    }
  }

  async function regenerateRecipientAccessCode() {
    if (regeneratingCode) return
    setRegeneratingCode(true)
    setError('')
    setNotice('')
    try {
      const { data } = await api.post('/patient/profile/recipient-access-code/regenerate')
      setProfile((current) => current ? { ...current, recipientAccessCode: data.recipientAccessCode } : current)
      setNotice('Recipient access code regenerated. Existing links still require their original code.')
    } catch (requestError) {
      setError(messageFrom(requestError, 'A new recipient access code could not be generated.'))
    } finally {
      setRegeneratingCode(false)
    }
  }

  async function revokeShareLink(id) {
    try {
      await api.delete(`/patient/share-links/${id}`)
      setNotice('Share link revoked.')
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Share link could not be revoked.'))
    }
  }

  async function revokeProfileAccess(doctorId) {
    try {
      await api.delete(`/patient/access/${doctorId}/profile`)
      setNotice('Profile access revoked.')
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Profile access could not be revoked.'))
    }
  }

  async function grantProfileAccess(doctorId) {
    if (!doctorId) {
      setError('Choose a Doctor first.')
      return
    }
    try {
      await api.post(`/patient/access/${doctorId}/profile`)
      setNotice('Profile access granted.')
      setError('')
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Access could not be granted.'))
    }
  }

  async function setUpdateState(id, patch) {
    try {
      await api.patch(`/patient/clinical-updates/${id}/state`, patch)
      await load()
    } catch (requestError) {
      setError(messageFrom(requestError, 'Clinical update could not be changed.'))
    }
  }

  async function findNearby(kind = 'all', overrides = null, useExistingLocation = false) {
    if (useExistingLocation && location) overrides = location
    setError('')
    setNotice('')
    setLocationName('')
    setPlaces([])
    if (!navigator.geolocation && !overrides) {
      setError('Location is not available in this browser.')
      return
    }
    setBusy(true)
    if (overrides) {
      const nextLocation = {
        latitude: Number(overrides.latitude),
        longitude: Number(overrides.longitude),
      }
      if (!Number.isFinite(nextLocation.latitude) || !Number.isFinite(nextLocation.longitude)) {
        setBusy(false)
        setError('Enter valid latitude and longitude values.')
        return
      }
      setLocation(nextLocation)
      try {
        const [placesResult, addressResult] = await Promise.allSettled([
          api.get('/patient/places', { params: { ...nextLocation, kind, radius: 5000 } }),
          api.get('/patient/reverse-geocode', { params: nextLocation }),
        ])
        if (placesResult.status === 'fulfilled') setPlaces(placesResult.value.data)
        else setError(messageFrom(placesResult.reason, 'Nearby facilities could not be loaded.'))
        if (addressResult.status === 'fulfilled') setLocationName(addressResult.value.data.displayName || '')
        else setError(messageFrom(addressResult.reason, 'Your location name could not be loaded.'))
      } finally {
        setBusy(false)
      }
      return
    }
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const nextLocation = { latitude: coords.latitude, longitude: coords.longitude }
      setLocation(nextLocation)
      try {
        const [placesResult, addressResult] = await Promise.allSettled([
          api.get('/patient/places', { params: { ...nextLocation, kind, radius: 5000 } }),
          api.get('/patient/reverse-geocode', { params: nextLocation }),
        ])
        const errors = []
        if (placesResult.status === 'fulfilled') setPlaces(placesResult.value.data)
        else errors.push(messageFrom(placesResult.reason, 'Nearby facilities could not be loaded.'))
        if (addressResult.status === 'fulfilled') setLocationName(addressResult.value.data.displayName || '')
        else errors.push(messageFrom(addressResult.reason, 'Your location name could not be loaded.'))
        if (errors.length) setError(errors.join(' '))
      } finally {
        setBusy(false)
      }
    }, (geoError) => {
      setBusy(false)
      if (geoError.code === 1) {
        setError('Location access was denied. You can search for a location manually.')
      } else if (geoError.code === 3) {
        setError('The location request timed out. Retry or search by place name.')
      } else {
        setError('Your location is unavailable. Retry or search by place name.')
      }
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 })
  }

  async function searchPlace(event) {
    event.preventDefault()
    const query = manualPlace.trim()
    if (query.length < 2) {
      setError('Enter a city, area, address, or place name.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    setPlaces([])
    try {
      const { data } = await api.get('/patient/geocode', { params: { query } })
      if (!data.length) {
        setError('No matching place was found. Try a nearby city or a more specific address.')
        return
      }
      const place = data[0]
      setLocation(place)
      setLocationName(place.displayName)
      await findNearby('all', place)
    } catch (requestError) {
      setError(messageFrom(requestError, 'Place search is unavailable. Try again or use the map search option.'))
    } finally {
      setBusy(false)
    }
  }

  if (authorized === 'loading') return <p className="portal-loading">Verifying Patient session…</p>
  if (authorized === 'unavailable') return <p className="portal-loading" role="alert">The Patient portal could not connect to the backend.</p>

  return (
    <AppShell
      role="patient"
      roleLabel="Patient"
      signInPath="/patient/sign-in"
      sections={sections}
      activeSection={section}
      userName={profile?.name}
      onSectionChange={setSection}
      onNotification={handleNotification}
      onSignOut={() => signOut('/patient/sign-in')}
    >
      <PageHeader eyebrow="PATIENT WORKSPACE" title={section} description="Keep your care, records, and support in one place." />
          {error && <p className="portal-error" role="alert">{error}</p>}
          {notice && <p className="portal-notice" role="status">{notice}</p>}
          {section === 'Dashboard' && (
            <>
              <article className="dashboard-welcome">
                <div>
                  <span>PERSONAL HEALTH WORKSPACE</span>
                  <h2>{profile?.name ? `Good to see you, ${profile.name}.` : 'Good to see you.'}</h2>
                  <p>Review your care information and continue where you left off.</p>
                </div>
                <button className="button button-primary" type="button" onClick={() => setSection('AI Health Assistant')}>Start symptom guidance</button>
              </article>
              <article className="patient-emergency-banner">
                <div>
                  <span className="patient-emergency-label">URGENT SUPPORT</span>
                  <h2>Need help now?</h2>
                  <p>Immediate emergency assistance is available 24/7.</p>
                </div>
                <div className="patient-emergency-banner-actions">
                  <EmergencyCallAction emergency={emergency} status={emergencyStatus} variant="dashboard" />
                  <button className="button button-outline" type="button" onClick={() => setSection('Emergency')}>Nearby emergency support</button>
                </div>
              </article>
              <div className="quick-actions" aria-label="Patient quick actions">
                <button type="button" onClick={() => setSection('Medical Records')}><strong>Upload record</strong><span>Add a private document</span></button>
                <button type="button" onClick={() => setSection('My Appointments')}><strong>Request appointment</strong><span>Choose a care provider</span></button>
                <button type="button" onClick={() => setSection('Clinical Updates')}><strong>Clinical updates</strong><span>Review care team notes</span></button>
                <button type="button" onClick={() => setSection('Emergency')}><strong>Emergency support</strong><span>Find urgent help nearby</span></button>
              </div>
              <div className="portal-grid patient-dashboard-stats">
                <article className="portal-card"><h2>Appointments</h2><strong>{appointments.length}</strong><p>Requests and responses</p></article>
                <article className="portal-card"><h2>Medical records</h2><strong>{documents.length}</strong><p>Your uploaded documents</p></article>
                <article className="portal-card"><h2>Clinical updates</h2><strong>{updates.length}</strong><p>Notes shared by your care team</p></article>
              </div>
            </>
          )}

          {section === 'My Profile' && (
            <div className="portal-stack">
              {profile ? (
                <PatientProfileSection profile={profile} busy={busy} onSave={submitProfile} />
              ) : (
                <p className={profileStatus === 'error' ? 'portal-error' : 'portal-loading'} role={profileStatus === 'error' ? 'alert' : 'status'}>
                  {profileStatus === 'error' ? 'Your profile could not be loaded.' : 'Loading your profile…'}
                </p>
              )}
              <article className="portal-card portal-stack">
                <h2>Doctors with profile access</h2>
                {permissions.map((permission) => (
                  <div className="portal-list-row" key={permission.id}>
                    <span>{permission.doctorId?.name || 'Doctor'}</span>
                    <button className="button button-outline" disabled={!permission.doctorId?.id} onClick={() => revokeProfileAccess(permission.doctorId.id)} type="button">Revoke access</button>
                  </div>
                ))}
                {!permissions.length && <p className="portal-empty">No Doctors currently have access to your profile.</p>}
                <div className="profile-access-grant">
                  <label className="profile-access-label" htmlFor="profile-doctor-select">Grant profile access to a hospital doctor</label>
                  <div className="profile-access-controls">
                  <select id="profile-doctor-select" className="profile-access-select" value={profileDoctorId} onChange={(event) => setProfileDoctorId(event.target.value)}>
                    <option value="">Choose a doctor...</option>
                    {doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name} — {doctor.department}</option>)}
                  </select>
                    <button className={`button profile-access-button${profileDoctorId ? ' button-primary is-selected' : ''}`} disabled={!profileDoctorId} onClick={() => grantProfileAccess(profileDoctorId)} type="button">Grant profile access</button>
                  </div>
                </div>
              </article>
            </div>
          )}

          {section === 'AI Health Assistant' && (
            <div className="portal-stack">
              <form className="portal-form portal-card" onSubmit={submitTriage}>
                <label>Symptoms<textarea name="symptoms" minLength="3" maxLength="1500" required /></label>
                <label>How long have you had them?<input name="duration" maxLength="100" /></label>
                <label>Severity<select name="severity" defaultValue="moderate"><option value="mild">Mild</option><option value="moderate">Moderate</option><option value="severe">Severe</option></select></label>
                <label>Other health concerns<textarea name="healthConcerns" maxLength="1000" /></label>
                <p>Guidance is informational, not a diagnosis or prescription. Documents are never sent for AI analysis.</p>
                <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Reviewing…' : 'Get guidance'}</button>
              </form>
              {triage && (
                <article className="portal-card">
                  <div className={`triage-result triage-${triageCategories[triage.recommendation]?.tone || 'info'}`}>
                    <span>GUIDANCE CATEGORY</span>
                    <h2>{triageCategories[triage.recommendation]?.label || 'General guidance'}</h2>
                  </div>
                  <p>{triage.explanation}</p>
                  <h3>Next steps</h3><ul>{triage.nextSteps.map((step, index) => <li key={`${step}-${index}`}>{step}</li>)}</ul>
                  <h3>Warning signs</h3><ul>{triage.warningSigns.map((warning, index) => <li key={`${warning}-${index}`}>{warning}</li>)}</ul>
                  {triage.followUpQuestions?.length > 0 && <><h3>Follow-up questions</h3><ul>{triage.followUpQuestions.map((question, index) => <li key={`${question}-${index}`}>{question}</li>)}</ul></>}
                  {triage.recommendation === 'NEARBY_PHARMACY_VISIT' && (
                    <button className="button button-primary" disabled={busy} onClick={() => { setSection('Emergency'); void findNearby('pharmacy') }} type="button">Find nearby pharmacies</button>
                  )}
                  {triage.recommendation === 'DOCTOR_CONSULTATION' && (
                    <div className="triage-doctor-results">
                      <h3>Doctors in your hospital</h3>
                      {doctors.length ? doctors.map((doctor) => (
                        <div className="portal-list-row" key={doctor.id}>
                          <span><strong>{doctor.name}</strong><small>{doctor.specialty || 'Specialization not listed'} · {doctor.department || 'Department not listed'}</small></span>
                          <button className="button button-soft" onClick={() => { setAppointmentDoctorId(doctor.id); setSection('My Appointments') }} type="button">Request appointment</button>
                        </div>
                      )) : <p className="portal-empty">Doctor Not Found</p>}
                    </div>
                  )}
                  {triage.recommendation === 'IMMEDIATE_HOSPITAL_CARE' && (
                    <div className="portal-stack triage-emergency-actions">
                      <h3>SOS emergency choices</h3>
                      <EmergencyCallAction emergency={emergency} status={emergencyStatus} />
                      <button className="button button-emergency" disabled={busy} onClick={() => { setSection('Emergency'); void findNearby('hospital') }} type="button">Find hospitals using my location</button>
                    </div>
                  )}
                </article>
              )}
            </div>
          )}

          {section === 'Medical Records' && (
            <div className="portal-stack">
              <form className="portal-form portal-card medical-upload-card" encType="multipart/form-data" onSubmit={uploadDocument}>
                <h2>Upload a private record</h2>
                <label className="medical-upload-dropzone">
                  <Icon name="upload" size={26} />
                  <strong>{selectedDocumentName || 'Choose a PDF or image'}</strong>
                  <small>Maximum 15 MB. Documents are stored privately and are not analyzed by AI.</small>
                  <input name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required onChange={(event) => setSelectedDocumentName(event.target.files?.[0]?.name || '')} />
                </label>
                <div className="medical-upload-footer">
                  <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Upload document'}</button>
                </div>
              </form>
              <PaginatedItems items={documents} ariaLabel="Medical record pages" renderItem={(document) => (
                <article className="portal-card medical-record-card" key={document.id}>
                  <div className="medical-record-top-row">
                    <div className="medical-record-info">
                      <span className="medical-record-icon"><Icon name="records" size={21} /></span>
                      <div><strong>{document.originalName}</strong><small>{new Date(document.createdAt).toLocaleString()} · {Math.ceil(document.bytes / 1024)} KB</small></div>
                    </div>
                    <div className="medical-record-actions">
                      <button className="button button-outline" onClick={() => setPreviewDocument(document)} type="button">View / download</button>
                      <button className="button medical-record-delete" disabled={busy} onClick={() => deleteDocument(document.id)} type="button">Delete</button>
                    </div>
                  </div>
                  <div className="medical-record-sharing">
                    <div className="medical-record-sharing-controls">
                      <form className="medical-record-share-form" onSubmit={(event) => event.preventDefault()}>
                        <select aria-label="Share with Doctor" name="doctorId" defaultValue=""><option value="">Share with Doctor</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</select>
                        <button className="button button-primary" onClick={(event) => shareDocument(document.id, event)} type="button">Share</button>
                      </form>
                      <button className="button button-outline" onClick={() => showDocumentShares(document.id)} type="button">Show shares</button>
                    </div>
                    {!!(documentShares[document.id] || []).length && <div className="medical-record-share-list" aria-label="Doctors with access">
                      {(documentShares[document.id] || []).map((share) => <span className="medical-record-share-chip" key={share.id}>{share.doctorId?.name || 'Doctor'}<button aria-label={`Revoke access for ${share.doctorId?.name || 'Doctor'}`} onClick={() => revokeDocumentShare(document.id, share.doctorId?.id)} type="button">Revoke</button></span>)}
                    </div>}
                  </div>
                </article>
              )} />
              {!documents.length && <p className="portal-empty">No records uploaded yet.</p>}
              <form className="portal-form portal-card" onSubmit={submitShareLink}>
                <h2>External secure link</h2>
                <p>Share only selected files. Give the recipient the access code separately.</p>
                {!documents.length && <p className="portal-muted">Upload a record before creating an external share link.</p>}
                {documents.map((document) => <label className="portal-checkbox" key={document.id}><input name="documentIds" type="checkbox" value={document.id} />{document.originalName}</label>)}
                <label>Recipient access code
                  <span className="recipient-code-field">
                    <input name="accessCode" type="text" inputMode="numeric" pattern="[0-9]{8}" minLength="8" maxLength="8" value={profile?.recipientAccessCode || ''} readOnly required aria-describedby="recipient-code-help" />
                    <button className="button button-soft" type="button" disabled={!profile?.recipientAccessCode} onClick={async () => { try { await navigator.clipboard.writeText(profile.recipientAccessCode); setNotice('Recipient access code copied.') } catch { setError('Could not copy the access code. Please copy it manually.') } }}>Copy code</button>
                    <button className="recipient-code-refresh" type="button" aria-label="Generate new code" title="Generate new code" disabled={!profile?.recipientAccessCode || regeneratingCode} onClick={regenerateRecipientAccessCode}>
                      <Icon name="refresh" size={18} className={regeneratingCode ? 'recipient-code-refresh-icon is-spinning' : 'recipient-code-refresh-icon'} />
                    </button>
                  </span>
                </label>
                <small id="recipient-code-help">This saved code will be required to open the secure link.</small>
                <label>Expires in hours<input name="expiresInHours" type="number" min="1" max="168" defaultValue="24" required /></label>
                <button className="button button-primary" disabled={!documents.length} type="submit">Create secure link</button>
                {createdShareUrl && <p className="portal-share-url"><a href={createdShareUrl} rel="noreferrer" target="_blank">{createdShareUrl}</a></p>}
                {shareLinks.map((link) => <div className="portal-list-row" key={link.id}><span>Expires {new Date(link.expiresAt).toLocaleString()}</span>{!link.revokedAt && <button className="button button-outline" onClick={() => revokeShareLink(link.id)} type="button">Revoke link</button>}</div>)}
              </form>
            </div>
          )}

          {section === 'Find Doctors' && (
            <PatientDoctorFinder
              doctors={doctors}
              onRequestAppointment={(doctorId) => {
                setAppointmentDoctorId(doctorId)
                setSection('My Appointments')
              }}
            />
          )}

          {section === 'My Appointments' && (
            <div className="portal-stack">
              <form className="portal-form portal-card" onSubmit={submitAppointment}>
                <h2>Request an appointment</h2>
                <label>Doctor<select name="doctorId" value={appointmentDoctorId} onChange={(event) => setAppointmentDoctorId(event.target.value)} required><option value="">Choose Doctor</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name} — {doctor.department}</option>)}</select></label>
                <label>Preferred date<input name="preferredDate" type="date" min={new Date().toISOString().slice(0, 10)} required /></label>
                <label>Preferred time<input name="preferredTime" type="time" required /></label>
                <label>Notes<textarea name="patientNotes" minLength="3" maxLength="1500" required /></label>
                <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Sending request…' : 'Send request'}</button>
              </form>
              <PaginatedItems items={appointments} ariaLabel="Appointment pages" renderItem={(appointment) => (
                <article className="portal-card" key={appointment.id}>
                  <h3>{appointment.doctorId?.name || 'Doctor'}</h3>
                  <StatusBadge tone={appointment.status === 'ACCEPTED' ? 'success' : appointment.status === 'DECLINED' ? 'error' : 'warning'}>{appointment.status}</StatusBadge>
                  <p>{appointment.preferredDay}, {new Date(appointment.preferredDate).toLocaleDateString()} at {appointment.preferredTime}</p>
                  <p>Requested {new Date(appointment.submittedAt).toLocaleString()}</p>
                  {appointment.responseNote && <p>{appointment.responseNote}</p>}
                  {appointment.requestAgainAfter && <p>You may request again after {new Date(appointment.requestAgainAfter).toLocaleDateString()}.</p>}
                  {['ACCEPTED', 'DECLINED'].includes(appointment.status) && (
                    <div className="portal-actions">
                      <button className="button button-outline" disabled={Boolean(clearingAppointmentId)} onClick={() => clearAppointment(appointment)} type="button">
                        {clearingAppointmentId === appointment.id ? 'Clearing…' : 'Clear'}
                      </button>
                    </div>
                  )}
                </article>
              )} />
              {!appointments.length && <p className="portal-empty">No appointment requests yet.</p>}
            </div>
          )}

          {section === 'Clinical Updates' && (
            <div className="portal-stack">
              <PaginatedItems items={updates} ariaLabel="Clinical update pages" renderItem={(update) => (
                <article className="portal-card" key={update.id}>
                  <h2>Update from {update.doctorId?.name || 'Doctor'}</h2>
                  <p>{update.content}</p>
                  <small>{update.day || new Date(update.createdAt).toLocaleDateString(undefined, { weekday: 'long' })} · {new Date(update.createdAt).toLocaleString()}</small>
                  {update.note && <p><strong>Clinical note:</strong> {update.note}</p>}
                  {update.resultSummary && <p><strong>Result summary:</strong> {update.resultSummary}</p>}
                  {update.prescription && <p><strong>Text prescription:</strong> {update.prescription}</p>}
                  <div className="portal-actions">
                    <button className="button button-outline" onClick={() => setUpdateState(update.id, { hidden: true })} type="button">Hide from my view</button>
                  </div>
                </article>
              )} />
              {!updates.length && <p className="portal-empty">No clinical updates have been shared with you.</p>}
            </div>
          )}

          {section === 'Emergency' && (
            <div className="portal-stack">
              <article className="portal-card emergency-actions">
                <h2>Emergency support</h2>
                <p>If you may be experiencing a medical emergency, seek immediate professional help.</p>
                <EmergencyCallAction emergency={emergency} status={emergencyStatus} variant="page" />
                <div className="emergency-quick-actions">
                  <button className="button button-primary" onClick={() => findNearby('all')} type="button" disabled={busy}>{busy ? 'Finding…' : 'Use my current location'}</button>
                  <button className="button button-outline" onClick={() => findNearby('hospital', null, true)} type="button" disabled={busy}>Find nearby hospitals</button>
                  <button className="button button-outline" onClick={() => findNearby('pharmacy', null, true)} type="button" disabled={busy}>Find nearby pharmacies</button>
                </div>
                <section className="emergency-place-search">
                  <h3>Search for a place</h3>
                  <form className="portal-form emergency-place-search-form" onSubmit={searchPlace}>
                    <label>City, area, address, or place name<input type="text" value={manualPlace} onChange={(event) => setManualPlace(event.target.value)} minLength="2" maxLength="300" placeholder="e.g. Kathmandu, Nepal" required /></label>
                    <button className="button button-outline emergency-search-submit" type="submit" disabled={busy}>Search this place</button>
                  </form>
                </section>
                {locationName && <p className="emergency-detected-location"><MapPin size={16} aria-hidden="true" /><span>{locationName}</span></p>}
              </article>
              {location && (
                <div className="emergency-map-shell">
                  <MapContainer className="portal-map" center={[location.latitude, location.longitude]} key={`${location.latitude}:${location.longitude}`} zoom={14} scrollWheelZoom>
                    <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <CircleMarker center={[location.latitude, location.longitude]} radius={9}><Popup>Your location</Popup></CircleMarker>
                    {places.map((place) => (
                      <CircleMarker center={[place.latitude, place.longitude]} key={`${place.type}-${place.id}`} radius={7}>
                        <Popup>{place.name} ({place.type})</Popup>
                      </CircleMarker>
                    ))}
                  </MapContainer>
                </div>
              )}
              {location && !places.length && <p className="portal-empty">No nearby facilities were returned by OpenStreetMap.</p>}
              <PaginatedItems items={[...places].sort((left, right) => (distanceInKm(location, left) ?? Infinity) - (distanceInKm(location, right) ?? Infinity))} ariaLabel="Nearby facility pages" renderItem={(place) => (
                <article className="emergency-result-card" key={`${place.type}-${place.id}`}>
                  <div className="emergency-result-info">
                    <strong>{place.name}</strong>
                    <div className="emergency-result-meta">
                      <span className="emergency-result-type">{place.type === 'hospital' ? 'Hospital' : 'Pharmacy'}</span>
                      {distanceInKm(location, place) !== null && <span className="emergency-result-distance">{distanceInKm(location, place).toFixed(1)} km away</span>}
                    </div>
                  </div>
                  <a className="emergency-directions-link" href={`https://www.openstreetmap.org/?mlat=${place.latitude}&mlon=${place.longitude}#map=17/${place.latitude}/${place.longitude}`} target="_blank" rel="noreferrer">Directions <ExternalLink size={15} aria-hidden="true" /></a>
                </article>
              )} />
            </div>
          )}
      {previewDocument && <DocumentPreviewModal key={previewDocument.id} document={previewDocument} path={`/documents/${previewDocument.id}/download`} onClose={() => setPreviewDocument(null)} />}
    </AppShell>
  )
}
