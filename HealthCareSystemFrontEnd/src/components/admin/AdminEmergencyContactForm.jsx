import { useState } from 'react'
import { isValidPhoneNumber } from '../../utils/phoneNumber'

export default function AdminEmergencyContactForm({ contact, busy, onSubmit, onCancel }) {
  const [active, setActive] = useState(contact?.active ?? true)

  function handleSubmit(event) {
    const form = event.currentTarget
    const number = form.elements.number
    number.setCustomValidity(
      isValidPhoneNumber(number.value)
        ? ''
          : 'Enter a phone number containing 3 to 15 digits, with optional +, spaces, parentheses, hyphens, or periods.',
    )
    if (!form.reportValidity()) {
      event.preventDefault()
      return
    }
    if (form.elements.active && !form.elements.active.checked) form.elements.primary.checked = false
    onSubmit(event)
  }

  return (
    <form className="portal-form admin-dialog-form" onSubmit={handleSubmit}>
      <label>Contact label<input name="label" defaultValue={contact?.label || ''} minLength="2" maxLength="80" required /></label>
      <label>Phone number
        <input
          name="number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          defaultValue={contact?.number || ''}
          minLength="3"
          maxLength="40"
          aria-describedby="emergency-number-help"
          required
        />
      </label>
      <small id="emergency-number-help" className="admin-form-help">Use 3–15 digits. Short emergency codes are supported; formatting such as +, spaces, parentheses, hyphens, and periods is allowed.</small>
      <label className="portal-checkbox"><input name="primary" type="checkbox" defaultChecked={contact?.primary || false} /> Primary emergency contact</label>
      {contact ? (
        <label className="admin-switch">
          <input
            name="active"
            type="checkbox"
            checked={active}
            onChange={(event) => {
              setActive(event.target.checked)
              if (!event.target.checked) event.currentTarget.form.elements.primary.checked = false
            }}
          />
          <span className="admin-switch-track" aria-hidden="true" />
          <span>{active ? 'Active contact' : 'Inactive contact'}</span>
        </label>
      ) : <p className="admin-dialog-description">New emergency contacts are active by default.</p>}
      <div className="admin-dialog-actions">
        <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save contact'}</button>
        <button className="button button-outline" disabled={busy} onClick={onCancel} type="button">Cancel</button>
      </div>
    </form>
  )
}
