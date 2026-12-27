import { useEffect, useState } from 'react'
import api from '../api'

export function signOut(path) {
  sessionStorage.removeItem('healthcare-token')
  window.location.assign(path)
}

export async function openPrivateDocument(path, headers) {
  const tab = window.open('about:blank', '_blank')
  if (!tab) throw new Error('Allow pop-ups to open this document.')
  try {
    const { data } = await api.get(path, { headers, responseType: 'blob' })
    const url = URL.createObjectURL(data)
    tab.location.replace(url)
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (error) {
    tab.close()
    throw error
  }
}

export function usePortalGuard(endpoint, signInPath) {
  const [authorized, setAuthorized] = useState('loading')
  useEffect(() => {
    if (!sessionStorage.getItem('healthcare-token')) {
      window.location.replace(signInPath)
      return
    }
    api.get(endpoint)
      .then(() => setAuthorized('authorized'))
      .catch((error) => {
        if (error.response?.status === 401 || error.response?.status === 403) {
          signOut(signInPath)
          return
        }
        setAuthorized('unavailable')
      })
  }, [endpoint, signInPath])
  return authorized
}
