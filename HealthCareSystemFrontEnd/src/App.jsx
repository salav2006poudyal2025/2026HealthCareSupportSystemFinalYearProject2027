import { lazy, Suspense } from 'react'
import './App.css'
import './portals/portal.css'
import AuthPage from './pages/AuthPage'
import LandingPage from './pages/LandingPage'
import { roles } from './data/roles'

const AdminPortal = lazy(() => import('./portals/AdminPortal'))
const DoctorPortal = lazy(() => import('./portals/DoctorPortal'))
const PatientPortal = lazy(() => import('./portals/PatientPortal'))
const SharedRecordsPage = lazy(() => import('./portals/SharedRecordsPage'))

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
