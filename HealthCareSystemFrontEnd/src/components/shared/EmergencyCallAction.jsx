import { PhoneCall } from 'lucide-react'
import { phoneNumberHref } from '../../utils/phoneNumber'

export default function EmergencyCallAction({ emergency, status, variant = 'compact' }) {
  const callHref = phoneNumberHref(emergency?.emergencyNumber)
  const callLabel = emergency?.emergencyLabel || 'hospital emergency'
  const isPageVariant = variant === 'page'
  const isDashboardVariant = variant === 'dashboard'

  return (
    <div className={`emergency-contact-action${isPageVariant ? ' emergency-contact-banner' : ''}`}>
      {!isDashboardVariant && (
        <div>
          <span className="patient-emergency-label">HOSPITAL EMERGENCY CONTACT</span>
          <h3>{emergency?.emergencyLabel || 'Emergency number'}</h3>
        </div>
      )}
      {callHref ? (
        <a
          className={`button button-emergency emergency-call-link${isDashboardVariant ? ' emergency-dashboard-call' : ''}`}
          href={callHref}
          aria-label={`Call ${callLabel}${isDashboardVariant ? `, ${emergency.emergencyNumber}` : ''}`}
        >
          {isDashboardVariant ? (
            <>Call {callLabel} · {emergency.emergencyNumber}</>
          ) : isPageVariant ? (
            <>
              <PhoneCall size={20} aria-hidden="true" />
              <span><span>Call {emergency?.emergencyLabel || 'hospital emergency'}</span><strong>{emergency.emergencyNumber}</strong></span>
            </>
          ) : (
            <><span>Call {emergency?.emergencyLabel || 'hospital emergency'}</span><strong>{emergency.emergencyNumber}</strong></>
          )}
        </a>
      ) : status === 'loading' ? (
        <p role="status">Loading the hospital emergency contact…</p>
      ) : status === 'error' ? (
        <p role="alert">The hospital emergency contact could not be loaded. Contact your local emergency service directly.</p>
      ) : emergency?.emergencyNumber ? (
        <p role="alert">The configured hospital emergency number could not be verified. Contact the hospital administrator or your local emergency service.</p>
      ) : (
        <p role="status">No hospital emergency number is configured. Contact your local emergency service directly.</p>
      )}
    </div>
  )
}
