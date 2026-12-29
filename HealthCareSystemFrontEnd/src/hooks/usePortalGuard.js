import { useEffect, useState } from 'react'
import api from '../services/api'
import { signOut } from '../services/session'

export default function usePortalGuard(endpoint, signInPath) {
  const [authorized, setAuthorized] = useState('loading')

  useEffect(() => {
    if (!sessionStorage.getItem('healthcare-token')) {
      window.location.replace(signInPath)
      return
    }

    api.get(endpoint)
      .then(() => setAuthorized('authorized'))
      .catch((error) => {
        if ([401, 403].includes(error.response?.status)) {
          signOut(signInPath)
          return
        }
        setAuthorized('unavailable')
      })
  }, [endpoint, signInPath])

  return authorized
}
