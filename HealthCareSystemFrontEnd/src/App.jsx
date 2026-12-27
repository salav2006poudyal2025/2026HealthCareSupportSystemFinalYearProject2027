import { lazy, Suspense, useState } from 'react'
import axios from 'axios'
import api from './api'
import './App.css'
import './portals/portal.css'

const AdminPortal = lazy(() => import('./portals/AdminPortal'))
const DoctorPortal = lazy(() => import('./portals/DoctorPortal'))
const PatientPortal = lazy(() => import('./portals/PatientPortal'))
const SharedRecordsPage = lazy(() => import('./portals/SharedRecordsPage'))

const roles = [
  {
    name: 'Patient',
    key: 'patient',
    icon: 'heart',
    description: 'Take an active role in your health, with your records and care in one place.',
    features: ['Private health records', 'AI wellness guidance', 'Appointment requests'],
    tone: 'mint',
  },
  {
    name: 'Doctor',
    key: 'doctor',
    icon: 'stethoscope',
    description: 'Stay connected with patients and access the information they choose to share.',
    features: ['Shared patient records', 'Appointment requests', 'Care team collaboration'],
    tone: 'blue',
  },
  {
    name: 'Admin',
    key: 'admin',
    icon: 'shield',
    description: 'Support a smoother, more connected experience across your care community.',
    features: ['Platform coordination', 'User access management', 'Service overview'],
    tone: 'lavender',
  },
]

const icons = {
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  stethoscope: <><path d="M6 3v5a4 4 0 0 0 8 0V3" /><path d="M6 5H4m10 0h-2m-2 7v2a4 4 0 0 0 8 0v-1" /><circle cx="18" cy="10" r="2" /><path d="M10 16v2a3 3 0 0 0 3 3h2" /></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
  records: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8m-8 4h8" /></>,
  sparkles: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
  arrow: <><path d="M5 12h14m-7-7 7 7-7 7" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 1 1 8 0v4" /></>,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  plus: <><path d="M12 5v14m-7-7h14" /></>,
  arrowLeft: <><path d="M19 12H5m7 7-7-7 7-7" /></>,
}

function Icon({ name, size = 20, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  )
}

function Brand({ light = false }) {
  return (
    <a className={`brand ${light ? 'brand-light' : ''}`} href="/" aria-label="Healthcare System home">
      <span className="brand-mark"><span /></span>
      <span>health<span className="brand-accent">care</span><small className="brand-system">system</small></span>
    </a>
  )
}

function LandingPage() {
  return (
    <main className="min-h-screen">
      <header className="site-header">
        <div className="page-wrap header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#features">Features</a>
            <a href="#roles">For your role</a>
          </nav>
          <a className="button button-outline header-cta" href="#roles">Get started <Icon name="arrow" size={16} /></a>
          <a className="mobile-menu" href="#roles" aria-label="Go to role selection"><Icon name="menu" /></a>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-blob hero-blob-one" />
        <div className="hero-blob hero-blob-two" />
        <div className="page-wrap hero-layout">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> BETTER CARE, TOGETHER</div>
            <h1>Your health journey,<br />all in <span>one place.</span></h1>
            <p className="hero-description">
              A more connected way to manage your health. Keep your records close,
              find guidance, and stay in touch with the people who care for you.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#roles">Explore the platform <Icon name="arrow" size={18} /></a>
              <a className="text-link" href="#how-it-works">See how it works <span>↓</span></a>
            </div>
            <div className="hero-note">
              <span className="note-icon"><Icon name="lock" size={16} /></span>
              <span>Your health information stays yours.</span>
            </div>
          </div>

          <div className="hero-art" aria-label="Illustration of a connected care dashboard">
            <div className="art-orbit orbit-outer" />
            <div className="art-orbit orbit-inner" />
            <div className="float-icon float-heart"><Icon name="heart" size={21} /></div>
            <div className="float-icon float-plus"><Icon name="plus" size={18} /></div>
            <div className="dashboard-card">
              <div className="dashboard-top">
                <div>
                  <span className="card-overline">YOUR HEALTH SNAPSHOT</span>
                  <h3>Good morning, Alex <span>✦</span></h3>
                </div>
                <div className="avatar">A</div>
              </div>
              <div className="wellness-panel">
                <div className="wellness-icon"><Icon name="heart" size={19} /></div>
                <div className="wellness-copy"><span>Wellness check-in</span><strong>How are you feeling today?</strong></div>
                <span className="panel-arrow"><Icon name="arrow" size={16} /></span>
              </div>
              <div className="dashboard-label">YOUR CARE, AT A GLANCE</div>
              <div className="mini-grid">
                <div className="mini-card"><span className="mini-icon records-mini"><Icon name="records" size={17} /></span><strong>Health records</strong><small>All in one place</small></div>
                <div className="mini-card"><span className="mini-icon calendar-mini"><Icon name="calendar" size={17} /></span><strong>Appointments</strong><small>Request a visit</small></div>
              </div>
              <div className="privacy-line"><span /> Your information is private & secure</div>
            </div>
            <div className="art-caption"><span className="caption-pulse" /> Care that feels connected</div>
          </div>
        </div>
        <div className="hero-bottom page-wrap">
          <span>MADE FOR EVERY STEP OF YOUR CARE</span>
          <div className="hero-bottom-line" />
          <span>Thoughtful tools. Human care.</span>
        </div>
      </section>

      <section className="intro-section" id="how-it-works">
        <div className="page-wrap intro-layout">
          <div className="section-kicker">A HEALTHIER WAY FORWARD</div>
          <div className="intro-content">
            <h2>Care is better when<br />everything <span>connects.</span></h2>
            <div className="intro-text">
              <p>Healthcare System brings your care essentials together, so you can spend less time tracking things down and more time focused on feeling your best.</p>
              <a className="inline-link" href="#features">Get to know the platform <Icon name="arrow" size={16} /></a>
            </div>
          </div>
          <div className="trust-strip">
            <div><span className="trust-icon"><Icon name="lock" size={18} /></span><strong>Private by design</strong><small>You choose what to share.</small></div>
            <div><span className="trust-icon"><Icon name="heart" size={18} /></span><strong>Care that connects</strong><small>Keep patients and providers in sync.</small></div>
            <div><span className="trust-icon"><Icon name="sparkles" size={18} /></span><strong>Guidance, not diagnosis</strong><small>Helpful information for next steps.</small></div>
          </div>
        </div>
      </section>

      <section className="features-section" id="features">
        <div className="page-wrap">
          <div className="section-heading">
            <div>
              <div className="section-kicker">ONE PLATFORM, MORE POSSIBILITIES</div>
              <h2>Support for your <span>whole health.</span></h2>
            </div>
            <p>Simple, thoughtful tools to help make your healthcare experience a little easier.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card"><span className="feature-icon feature-teal"><Icon name="records" size={22} /></span><h3>Your records, organized</h3><p>Keep important health information together and share it with a doctor when you choose.</p><span className="feature-index">01</span></article>
            <article className="feature-card"><span className="feature-icon feature-lilac"><Icon name="sparkles" size={22} /></span><h3>Guidance that informs</h3><p>Get AI-powered health information to help you prepare questions and explore next steps—not a diagnosis.</p><span className="feature-index">02</span></article>
            <article className="feature-card"><span className="feature-icon feature-peach"><Icon name="calendar" size={22} /></span><h3>Care on your calendar</h3><p>Request appointments and keep track of the care conversations that matter.</p><span className="feature-index">03</span></article>
            <article className="feature-card"><span className="feature-icon feature-blue"><Icon name="shield" size={22} /></span><h3>There when it matters</h3><p>Find emergency support information quickly and keep your care team in reach.</p><span className="feature-index">04</span></article>
          </div>
        </div>
      </section>

      <section className="roles-section" id="roles">
        <div className="page-wrap">
          <div className="roles-heading">
            <div className="section-kicker">A PLACE FOR EVERYONE</div>
            <h2>How will you use <span>Healthcare?</span></h2>
            <p>Choose your role to get started with the experience made for you.</p>
          </div>
          <div className="role-grid">
            {roles.map((role) => (
              <article className={`role-card role-${role.tone}`} key={role.key}>
                <div className="role-card-top">
                  <span className="role-icon"><Icon name={role.icon} size={23} /></span>
                  <span className="role-number">0{roles.indexOf(role) + 1}</span>
                </div>
                <h3>{role.name}</h3>
                <p className="role-description">{role.description}</p>
                <ul>
                  {role.features.map((feature) => <li key={feature}><span><Icon name="check" size={13} /></span>{feature}</li>)}
                </ul>
                <div className="role-actions">
                  <a className="button button-primary" href={`/${role.key}/sign-in`}>Sign in <Icon name="arrow" size={16} /></a>
                </div>
              </article>
            ))}
          </div>
          <div className="role-help"><span>Not sure where to start?</span> <a href="#how-it-works">Learn how Healthcare System works <Icon name="arrow" size={14} /></a></div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="page-wrap footer-content">
          <div><Brand light /><p>Connected care, made a little simpler.</p></div>
          <div className="footer-links"><a href="#features">Features</a><a href="#roles">Get started</a><a href="#how-it-works">About the platform</a></div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} Healthcare System</span><span>AI guidance is informational and is not a substitute for professional medical advice.</span></div>
        </div>
      </footer>
    </main>
  )
}

function AuthPage({ role }) {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mustChangePassword, setMustChangePassword] = useState(false)
  const roleName = role.name

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    const formData = new FormData(event.currentTarget)
    const credentials = {
      email: formData.get('email'),
      password: formData.get('password'),
      role: role.key.toUpperCase(),
    }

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
        setError('Enter a valid email address and password.')
      } else if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        setError('The email or password is incorrect, or this account does not have access to this portal.')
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
    if (newPassword !== formData.get('confirmPassword')) {
      setError('The new passwords do not match.')
      return
    }
    setLoading(true)
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword })
      window.location.assign(`/${role.key}/dashboard`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Password change could not be completed. Check the backend connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page min-h-screen">
      <aside className={`auth-aside auth-${role.tone}`}>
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
      <section className="auth-main">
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
              <form className="auth-form" onSubmit={handleSubmit}>
                <div className="form-field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="username" placeholder="you@example.com" required /></div>
                <div className="form-field">
                  <div className="label-row"><label htmlFor="password">Password</label></div>
                  <div className="password-input"><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" minLength={8} required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}><Icon name="eye" size={18} /></button></div>
                </div>
                {error && <p className="auth-error" role="alert">{error}</p>}
                <button className="button button-primary auth-submit" type="submit" disabled={loading}>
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
        <p className="auth-disclaimer">Healthcare System is not a substitute for emergency services or professional medical advice.</p>
      </section>
    </main>
  )
}

function App() {
  const [, rolePath, mode] = window.location.pathname.split('/')
  const role = roles.find((item) => item.key === rolePath)

  if (rolePath === 'shared' && mode) {
    return <Suspense fallback={<p className="portal-loading">Loading secure records…</p>}><SharedRecordsPage token={mode} /></Suspense>
  }
  if (role && (mode === 'sign-in' || mode === 'sign-up')) {
    if (role.key === 'admin' && mode === 'sign-up') {
      window.location.replace('/admin/sign-in')
      return null
    }
    return <AuthPage role={role} />
  }
  if (rolePath === 'admin' && mode === 'dashboard') {
    return <Suspense fallback={<p className="portal-loading">Loading Admin portal…</p>}><AdminPortal /></Suspense>
  }
  if (rolePath === 'doctor' && mode === 'dashboard') {
    return <Suspense fallback={<p className="portal-loading">Loading Doctor portal…</p>}><DoctorPortal /></Suspense>
  }
  if (rolePath === 'patient' && mode === 'dashboard') {
    return <Suspense fallback={<p className="portal-loading">Loading Patient portal…</p>}><PatientPortal /></Suspense>
  }

  return <LandingPage />
}

export default App
