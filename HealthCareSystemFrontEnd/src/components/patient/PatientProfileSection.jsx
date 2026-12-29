import { useState } from 'react'

function profileValue(value) {
  if (Array.isArray(value)) return value.length ? value.join(', ') : 'Not provided'
  if (typeof value === 'string') return value.trim() ? value : 'Not provided'
  return value || 'Not provided'
}

function profileDate(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : 'Not provided'
}

function localDateValue(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default function PatientProfileSection({ profile, busy, onSave }) {
  const [editing, setEditing] = useState(false)
  const entries = [
    ['Full name', profile.name],
    ['Email address (login ID)', profile.email],
    ['Date of birth', profileDate(profile.dateOfBirth)],
    ['Phone', profile.phone],
    ['Address', profile.address],
    ['Emergency contact', profile.emergencyContact],
    ['Blood group', profile.bloodGroup],
    ['Allergies', profileValue(profile.allergies)],
    ['Current medications', profileValue(profile.medications)],
    ['Symptoms', profileValue(profile.symptoms)],
    ['Chronic conditions', profileValue(profile.chronicConditions)],
  ]

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    if (await onSave(event)) setEditing(false)
  }

  if (!editing) {
    return (
      <article className="portal-card patient-profile-card">
        <div className="patient-profile-heading">
          <div>
            <h2>Your profile</h2>
            <p>Personal and health details you manage.</p>
          </div>
          <button className="button button-primary" type="button" onClick={() => setEditing(true)}>Edit profile</button>
        </div>
        <dl className="patient-profile-read-grid">
          {entries.map(([label, value]) => {
            const displayValue = profileValue(value)
            return (
              <div key={label}>
                <dt>{label}</dt>
                <dd className={displayValue === 'Not provided' ? 'is-empty' : undefined}>{displayValue}</dd>
              </div>
            )
          })}
        </dl>
      </article>
    )
  }

  return (
    <form className="portal-form portal-card patient-profile-form" onSubmit={submit}>
      <div className="patient-profile-heading">
        <div>
          <h2>Edit your profile</h2>
          <p>Your email is your login ID. Updating it changes the address you use to sign in.</p>
        </div>
      </div>
      <label>Full name<input name="name" autoComplete="name" defaultValue={profile.name || ''} minLength="2" maxLength="100" required /></label>
      <label>Email address (login ID)<input name="email" type="email" autoComplete="email" defaultValue={profile.email || ''} required /></label>
      <label>Date of birth<input name="dateOfBirth" type="date" max={localDateValue()} defaultValue={profileDate(profile.dateOfBirth) === 'Not provided' ? '' : profileDate(profile.dateOfBirth)} /></label>
      <label>Phone<input name="phone" type="tel" maxLength="30" defaultValue={profile.phone || ''} /></label>
      <label>Address<input name="address" maxLength="300" defaultValue={profile.address || ''} /></label>
      <label>Emergency contact<input name="emergencyContact" maxLength="100" defaultValue={profile.emergencyContact || ''} /></label>
      <label>Blood group<input name="bloodGroup" maxLength="10" defaultValue={profile.bloodGroup || ''} /></label>
      <label>Allergies (comma separated)<textarea name="allergies" maxLength="3029" defaultValue={(profile.allergies || []).join(', ')} /></label>
      <label>Current medications (comma separated)<textarea name="medications" maxLength="3029" defaultValue={(profile.medications || []).join(', ')} /></label>
      <label>Symptoms (comma separated)<textarea name="symptoms" maxLength="4529" defaultValue={(profile.symptoms || []).join(', ')} /></label>
      <label>Chronic conditions (comma separated)<textarea name="chronicConditions" maxLength="3029" defaultValue={(profile.chronicConditions || []).join(', ')} /></label>
      <div className="patient-profile-actions">
        <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save profile'}</button>
        <button className="button button-outline" disabled={busy} type="button" onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </form>
  )
}
