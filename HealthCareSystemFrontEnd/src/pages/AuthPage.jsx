import { useState } from 'react'
import axios from 'axios'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import api from '../services/api'
import Brand from '../components/shared/Brand'
import Icon from '../components/shared/Icon'
import { roles } from '../data/roles'

export default function AuthPage({ role }) {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mustChangePassword, setMustChangePassword] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [showTerms, setShowTerms] = useState(false)
  const roleName = role.name
  const identifierLabel = role.key === 'doctor' ? 'Username' : 'Email address'
  const signInSchema = z.object({
    identifier: role.key === 'doctor'
      ? z.string().trim().min(3, 'Enter your Doctor username').max(30).regex(/^[A-Za-z0-9_.-]+$/, 'Enter a valid Doctor username')
      : z.string().trim().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
  })
  const passwordSchema = z.object({
    currentPassword: z.string().min(8, 'Enter your current password'),
    newPassword: z.string().min(12, 'New password must be at least 12 characters'),
    confirmPassword: z.string().min(12, 'Confirm your new password'),
  }).refine((values) => values.confirmPassword === values.newPassword, {
    message: 'The new passwords do not match.',
  })
  const { register, handleSubmit } = useForm()

  async function submitSignIn(values) {
    setError('')
    setLoading(true)
    const validation = signInSchema.safeParse(values)
    if (!validation.success) {
      setError(validation.error.issues[0]?.message || 'Enter valid sign-in details.')
      setLoading(false)
      return
    }
    if (role.key === 'patient' && !termsAccepted) {
      setError('Please accept the Terms and Conditions before signing in.')
      setLoading(false)
      return
    }
    const credentials = { ...validation.data, role: role.key.toUpperCase(), ...(role.key === 'patient' ? { termsAccepted } : {}) }

    try {
      const { data } = await api.post('/auth/login', credentials)
      if (data.user?.role !== credentials.role || !data.token) {
        setError('This account is not authorized for the selected portal.')
        return
      }
      sessionStorage.setItem('healthcare-token', data.token)
      if (data.user.mustChangePassword) {
        setMustChangePassword(true)
      } else {
        window.location.assign(`/${role.key}/dashboard`)
      }
    } catch (requestError) {
      if (axios.isAxiosError(requestError) && !requestError.response) {
        setError('Unable to connect to the healthcare server. Check that the backend is running and try again.')
      } else if (requestError.response?.status === 400) {
        setError(`Enter a valid ${identifierLabel.toLowerCase()} and password.`)
      } else if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        setError(`The ${identifierLabel.toLowerCase()} or password is incorrect, or this account does not have access to this portal.`)
      } else if (requestError.response?.status === 429) {
        const retryAfter = Number(requestError.response.headers?.['retry-after'])
        const waitMessage = Number.isFinite(retryAfter) && retryAfter > 0
          ? ` Please try again in about ${Math.ceil(retryAfter / 60)} minute${Math.ceil(retryAfter / 60) === 1 ? '' : 's'}.`
          : ' Please wait before trying again.'
        setError(`${requestError.response.data?.message || 'Too many sign-in attempts.'}${waitMessage}`)
      } else {
        setError(requestError.response?.data?.message || 'Sign-in could not be completed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    setError('')
    const formData = new FormData(event.currentTarget)
    const currentPassword = formData.get('currentPassword')
    const newPassword = formData.get('newPassword')
    const validation = passwordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword: formData.get('confirmPassword'),
    })
    if (!validation.success) {
      setError(validation.error.issues[0]?.message || 'Check your password details.')
      return
    }
    setLoading(true)
    try {
      const { data } = await api.post('/auth/change-password', { currentPassword, newPassword })
      if (data.token) sessionStorage.setItem('healthcare-token', data.token)
      window.location.assign(`/${role.key}/dashboard`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Password change could not be completed. Check the backend connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page min-h-screen care-auth">
      <aside className={`auth-aside care-auth__aside auth-${role.tone}`}>
        <div className="auth-aside-art auth-art-one" />
        <div className="auth-aside-art auth-art-two" />
        <div className="auth-aside-content">
          <Brand light />
          <div className="auth-message">
            <div className="auth-role-badge"><Icon name={role.icon} size={18} /> {roleName} portal</div>
            <h1>Care feels better<br />when it <span>connects.</span></h1>
            <p>A thoughtful space for your health journey. Securely connect to the care and information that matter to you.</p>
            <div className="auth-benefits">
              <div><span><Icon name="check" size={14} /></span> Keep your care in one place</div>
              <div><span><Icon name="check" size={14} /></span> Connect with confidence</div>
              <div><span><Icon name="check" size={14} /></span> Your information, your choice</div>
            </div>
          </div>
          <div className="auth-aside-footer"><Icon name="lock" size={15} /> Your privacy is at the heart of everything.</div>
        </div>
      </aside>
      <section className="auth-main care-auth__main">
        <a className="auth-back" href="/"><Icon name="arrowLeft" size={17} /> Back to home</a>
        <div className="auth-form-wrap">
          <div className="auth-form-heading">
            <span className="auth-form-kicker">{mustChangePassword ? 'SECURE YOUR ACCOUNT' : 'WELCOME BACK'}</span>
            <h2>{mustChangePassword ? 'Change your password' : 'Welcome back'}</h2>
            <p>{mustChangePassword ? 'Set a new password before accessing your portal.' : `Sign in to your ${roleName.toLowerCase()} account to continue.`}</p>
          </div>

          {mustChangePassword ? (
            <form className="auth-form" onSubmit={changePassword}>
              <div className="form-field"><label htmlFor="currentPassword">Current password</label><input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" minLength={8} required /></div>
              <div className="form-field"><label htmlFor="newPassword">New password</label><input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={12} required /></div>
              <div className="form-field"><label htmlFor="confirmPassword">Confirm new password</label><input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required /></div>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="button button-primary auth-submit" type="submit" disabled={loading}>{loading ? 'Updating…' : 'Update password'}</button>
            </form>
          ) : (
            <>
              <form className="auth-form" onSubmit={handleSubmit(submitSignIn)}>
                <div className="form-field"><label htmlFor="identifier">{identifierLabel}</label><input id="identifier" {...register('identifier')} type={role.key === 'doctor' ? 'text' : 'email'} autoComplete="username" placeholder={role.key === 'doctor' ? 'doctor.username' : 'you@example.com'} required /></div>
                <div className="form-field">
                  <div className="label-row"><label htmlFor="password">Password</label></div>
                  <div className="password-input"><input id="password" {...register('password')} type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" minLength={8} required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}><Icon name="eye" size={18} /></button></div>
                </div>
                {role.key === 'patient' && <label className="auth-terms"><input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} /> <span>I have read and agree to the <button className="text-button" onClick={() => setShowTerms(true)} type="button">Terms and Conditions</button></span></label>}
                {error && <p className="auth-error" role="alert">{error}</p>}
                <button className="button button-primary auth-submit" type="submit" disabled={loading || (role.key === 'patient' && !termsAccepted)}>
                  {loading ? 'Signing in…' : 'Sign in'} {!loading && <Icon name="arrow" size={17} />}
                </button>
                <div className="secure-note"><Icon name="lock" size={14} /> Your information is encrypted and secure</div>
              </form>
              <div className="role-switch">
                <span>Looking for a different portal?</span>
                <div>{roles.filter((item) => item.key !== role.key).map((item) => <a href={`/${item.key}/sign-in`} key={item.key}>{item.name}</a>)}</div>
              </div>
            </>
          )}
        </div>
        <p className="auth-disclaimer">SmartCare is not a substitute for emergency services or professional medical advice.</p>
      </section>
      {showTerms && <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowTerms(false) }}><section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="terms-title"><h2 id="terms-title">Terms and Conditions</h2><p>By signing in, you agree to use this healthcare portal responsibly, keep your credentials private, and provide accurate information. The portal supports communication and record access and does not replace emergency services or professional medical advice.</p><div className="admin-dialog-actions"><button className="button button-primary" onClick={() => setShowTerms(false)} type="button">Close</button></div></section></div>}
    </main>
  )
}
