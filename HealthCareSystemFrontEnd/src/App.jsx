import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import './styles/application.css'
import './styles/portals.css'
import AuthPage from './pages/AuthPage'
import LandingPage from './pages/LandingPage'
import EmergencyPage from './pages/EmergencyPage'
import { roles } from './data/roles'

const AdminPortal = lazy(() => import('./portals/admin/AdminPortal'))
const DoctorPortal = lazy(() => import('./portals/doctor/DoctorPortal'))
const PatientPortal = lazy(() => import('./portals/patient/PatientPortal'))
const SharedRecordsPage = lazy(() => import('./portals/shared/SharedRecordsPage'))

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/emergency" element={<EmergencyPage />} />
        <Route path="/:role/sign-in" element={<RoleAuth />} />
        <Route path="/:role/sign-up" element={<RoleSignUpRedirect />} />
        <Route path="/admin/dashboard" element={<Suspense fallback={<p className="portal-loading">Loading Admin portal…</p>}><AdminPortal /></Suspense>} />
        <Route path="/doctor/dashboard" element={<Suspense fallback={<p className="portal-loading">Loading Doctor portal…</p>}><DoctorPortal /></Suspense>} />
        <Route path="/patient/dashboard" element={<Suspense fallback={<p className="portal-loading">Loading Patient portal…</p>}><PatientPortal /></Suspense>} />
        <Route path="/shared/:token" element={<SharedRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

function RoleAuth() {
  const { role: roleKey } = useParams()
  const role = roles.find((item) => item.key === roleKey)
  return role ? <AuthPage role={role} /> : <Navigate to="/" replace />
}

function RoleSignUpRedirect() {
  const { role: roleKey } = useParams()
  return roles.some((item) => item.key === roleKey)
    ? <Navigate to={`/${roleKey}/sign-in`} replace />
    : <Navigate to="/" replace />
}

function SharedRoute() {
  const { token } = useParams()
  return (
    <Suspense fallback={<p className="portal-loading">Loading secure records…</p>}>
      <SharedRecordsPage token={token} />
    </Suspense>
  )
}

export default App
