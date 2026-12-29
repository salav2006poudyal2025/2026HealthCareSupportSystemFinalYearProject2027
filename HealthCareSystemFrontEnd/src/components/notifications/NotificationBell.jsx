import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, BellOff, Check, RefreshCw, Trash2 } from 'lucide-react'
import { io } from 'socket.io-client'
import api from '../../services/api'
import { signOut } from '../../services/session'
import { messageFrom } from '../../utils/errorMessage'

export default function NotificationBell({ signInPath, onNotification }) {
  const [notifications, setNotifications] = useState([])
  const [error, setError] = useState('')
  const [liveError, setLiveError] = useState('')
  const [loading, setLoading] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [notice, setNotice] = useState('')
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/notifications')
      setNotifications(data)
      setError('')
      setNotice('')
    } catch (requestError) {
      if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        signOut(signInPath)
        return
      }
      setError(messageFrom(requestError, 'Notifications could not be loaded.'))
    } finally {
      setLoading(false)
    }
  }, [signInPath])

  useEffect(() => {
    void Promise.resolve().then(load)
    const token = sessionStorage.getItem('healthcare-token')
    if (!token) return undefined
    const base = new URL(import.meta.env.VITE_API_URL || 'http://localhost:5000/api', window.location.origin)
    const socket = io(base.origin, { auth: { token } })
    socket.on('notification', (notification) => {
      onNotification?.(notification)
      void load()
    })
    socket.on('connect', () => setLiveError(''))
    socket.on('connect_error', () => setLiveError('Live updates are unavailable. Refresh to check for new notifications.'))
    return () => socket.disconnect()
  }, [load, onNotification])

  useEffect(() => {
    if (!open) return undefined
    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  async function markRead(notification) {
    try {
      const { data } = await api.patch(`/notifications/${notification.id}/read`)
      setNotifications((current) => current.map((item) => item.id === data.id ? data : item))
      setError('')
    } catch (requestError) {
      if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        signOut(signInPath)
        return
      }
      setError(messageFrom(requestError, 'Notifications could not be loaded.'))
    }
  }

  async function clearNotifications() {
    if (!notifications.length || clearing || !window.confirm('Clear all notifications? This cannot be undone.')) return
    setClearing(true)
    try {
      await api.delete('/notifications')
      setNotifications([])
      setError('')
      setNotice('Notifications cleared.')
    } catch (requestError) {
      if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        signOut(signInPath)
        return
      }
      setError(messageFrom(requestError, 'Notifications could not be loaded.'))
      setNotice('')
    } finally {
      setClearing(false)
    }
  }

  const unreadCount = notifications.filter((notification) => !notification.readAt).length

  return (
    <div className="notification-bell" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        className="notification-bell-trigger"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <Bell size={19} aria-hidden="true" />
        {unreadCount > 0 && <span className="notification-bell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {open && (
        <section aria-label="Notifications" aria-modal="false" className="notification-popover" role="dialog">
          <header className="notification-popover-header">
            <div className="notification-popover-title"><h2>Notifications</h2><span>{unreadCount} unread</span></div>
            <div className="notification-popover-actions">
              <button aria-label="Refresh notifications" disabled={loading} onClick={load} title="Refresh" type="button"><RefreshCw className={loading ? 'notification-refresh-spin' : ''} size={16} /><span>Refresh</span></button>
              <button aria-label="Clear notifications" disabled={!notifications.length || loading || clearing} onClick={clearNotifications} title="Clear" type="button"><Trash2 size={16} /><span>Clear</span></button>
            </div>
          </header>
          {error && <p className="notification-popover-message is-error" role="alert">{error}</p>}
          {notice && <p className="notification-popover-message" role="status">{notice}</p>}
          {liveError && <p className="notification-popover-message" role="status">{liveError}</p>}
          {!notifications.length && loading ? (
            <div className="notification-empty" role="status"><p>Loading notifications…</p></div>
          ) : !notifications.length && !error ? (
            <div className="notification-empty"><BellOff size={21} aria-hidden="true" /><p>You're all caught up — no notifications yet.</p></div>
          ) : (
            <ul className="notification-popover-list">
              {notifications.slice(0, 10).map((notification) => (
                <li className={notification.readAt ? '' : 'notification-popover-unread'} key={notification.id}>
                  <span aria-hidden="true" className={`notification-status-dot${notification.readAt ? ' is-read' : ''}`} />
                  <div className="notification-popover-copy"><p>{notification.message}</p><small>{new Date(notification.createdAt).toLocaleString()}</small></div>
                  {!notification.readAt && <button aria-label="Mark notification as read" className="notification-mark-read" onClick={() => markRead(notification)} title="Mark read" type="button"><Check size={16} /></button>}
                </li>
              ))}
            </ul>
          )}
          {notifications.length > 10 && <small className="notification-popover-footer">Showing the latest 10 of {notifications.length} notifications.</small>}
        </section>
      )}
    </div>
  )
}
