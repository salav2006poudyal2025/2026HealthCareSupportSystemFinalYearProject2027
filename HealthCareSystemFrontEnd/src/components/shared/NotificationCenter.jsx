import { useCallback, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import api from '../../services/api'
import { signOut } from '../../services/session'
import { messageFrom } from '../../utils/errorMessage'

export default function NotificationCenter({ signInPath, onNotification }) {
  const [notifications, setNotifications] = useState([])
  const [error, setError] = useState('')
  const [liveError, setLiveError] = useState('')
  const [loading, setLoading] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [notice, setNotice] = useState('')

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
    <section className="portal-card notification-center" aria-label="Notifications">
      <div className="notification-heading">
        <div>
          <h2>Notifications</h2>
          <span>{unreadCount} unread</span>
        </div>
        <div className="notification-actions">
          <button className="button button-outline" disabled={loading} onClick={load} type="button">
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <button className="button button-outline" disabled={!notifications.length || loading || clearing} onClick={clearNotifications} type="button">
            {clearing ? 'Clearing…' : 'Clear'}
          </button>
        </div>
      </div>
      {error && <p className="portal-error" role="alert">{error}</p>}
      {notice && <p className="portal-notice" role="status">{notice}</p>}
      {liveError && <p className="portal-muted" role="status">{liveError}</p>}
      {!notifications.length && !loading && !error && <p className="portal-empty">No notifications yet.</p>}
      <ul className="notification-list">
        {notifications.slice(0, 10).map((notification) => (
          <li className={notification.readAt ? '' : 'notification-unread'} key={notification.id}>
            <div>
              <p>{notification.message}</p>
              <small>{new Date(notification.createdAt).toLocaleString()}</small>
            </div>
            {!notification.readAt && (
              <button className="text-button" onClick={() => markRead(notification)} type="button">Mark read</button>
            )}
          </li>
        ))}
      </ul>
      {notifications.length > 10 && <small className="portal-muted">Showing the latest 10 of {notifications.length} notifications.</small>}
    </section>
  )
}
