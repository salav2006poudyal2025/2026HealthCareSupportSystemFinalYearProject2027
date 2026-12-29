import { useEffect, useState } from 'react'
import {
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import Brand from '../components/shared/Brand'
import NotificationBell from '../components/notifications/NotificationBell'

export function AppShell({
  role,
  roleLabel,
  userName,
  signInPath,
  onNotification,
  sections,
  activeSection,
  onSectionChange,
  onSignOut,
  children,
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  function chooseSection(section) {
    onSectionChange(section)
    setMenuOpen(false)
  }

  return (
    <main className={`portal-page app-shell care-shell app-shell-${role}`}>
      <a className="care-shell__skip-link" href="#care-shell-content">Skip to main content</a>
      <aside className={`app-sidebar care-shell__sidebar ${menuOpen ? 'app-sidebar-open' : ''}`} aria-label={`${roleLabel} navigation`}>
        <div className="app-sidebar-brand care-shell__brand">
          <Brand />
          <button className="app-sidebar-close" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <div className="app-role-card care-shell__role-card">
          <span className="app-role-icon"><ShieldCheck size={18} /></span>
          <div><small>SmartCare workspace</small><strong>{roleLabel}</strong></div>
        </div>
        <nav className="portal-nav app-nav care-shell__nav" aria-label={`${roleLabel} sections`}>
          {sections.map((item) => (
            <button
              className={activeSection === item ? 'active' : ''}
              key={item}
              onClick={() => chooseSection(item)}
              type="button"
            >
              <LayoutDashboard size={17} />
              <span>{item}</span>
              <ChevronRight className="app-nav-arrow" size={15} />
            </button>
          ))}
        </nav>
        <button className="app-signout care-shell__signout" type="button" onClick={onSignOut}>
          <LogOut size={17} />
          Sign out
        </button>
      </aside>
      {menuOpen && <button className="app-overlay care-shell__overlay" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="app-workspace care-shell__workspace">
        <header className="app-topbar care-shell__topbar">
          <button className="app-menu-button care-shell__menu-button" type="button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}>
            <Menu size={21} />
          </button>
          <div className="app-breadcrumb care-shell__breadcrumb"><span>SmartCare</span><ChevronRight size={14} /><strong>{activeSection}</strong></div>
          <div className="app-topbar-actions care-shell__topbar-actions">
            <NotificationBell signInPath={signInPath} onNotification={onNotification} />
            <span className="app-topbar-divider" aria-hidden="true" />
            <div className="app-profile-cluster" aria-label={`${userName || roleLabel} account`}>
              <span className="app-profile-copy">
                <span className="app-profile-name" title={userName || roleLabel}>{userName || roleLabel}</span>
                {userName && <small className="app-profile-role">{roleLabel}</small>}
              </span>
              <span className="app-user-avatar care-shell__avatar" aria-hidden="true"><UserRound size={18} /></span>
            </div>
          </div>
        </header>
        <section className="app-content care-shell__content" id="care-shell-content" tabIndex="-1">{children}</section>
      </div>
    </main>
  )
}

