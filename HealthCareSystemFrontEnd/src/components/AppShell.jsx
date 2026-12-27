import { useEffect, useState } from 'react'
import {
  Bell,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import Brand from './Brand'

export function AppShell({
  role,
  roleLabel,
  userName,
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
    <main className={`portal-page app-shell app-shell-${role}`}>
      <aside className={`app-sidebar ${menuOpen ? 'app-sidebar-open' : ''}`} aria-label={`${roleLabel} navigation`}>
        <div className="app-sidebar-brand">
          <Brand />
          <button className="app-sidebar-close" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <div className="app-role-card">
          <span className="app-role-icon"><ShieldCheck size={18} /></span>
          <div><small>SmartCare workspace</small><strong>{roleLabel}</strong></div>
        </div>
        <nav className="portal-nav app-nav" aria-label={`${roleLabel} sections`}>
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
        <button className="app-signout" type="button" onClick={onSignOut}>
          <LogOut size={17} />
          Sign out
        </button>
      </aside>
      {menuOpen && <button className="app-overlay" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="app-workspace">
        <header className="app-topbar">
          <button className="app-menu-button" type="button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}>
            <Menu size={21} />
          </button>
          <div className="app-breadcrumb"><span>SmartCare</span><ChevronRight size={14} /><strong>{activeSection}</strong></div>
          <div className="app-topbar-actions">
            {userName && <span className="app-user-name" title={userName}>{userName}</span>}
            <button
              className="app-notification-icon"
              type="button"
              aria-label="View notifications"
              onClick={() => document.querySelector('.notification-center')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              <Bell size={18} /><i />
            </button>
            <span className="app-user-avatar" aria-label={`${userName || roleLabel} account`}><UserRound size={18} /></span>
          </div>
        </header>
        <section className="app-content">{children}</section>
      </div>
    </main>
  )
}

