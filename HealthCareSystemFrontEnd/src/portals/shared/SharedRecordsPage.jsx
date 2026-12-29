import { useEffect, useState } from 'react'
import api from '../../services/api'
import { openPrivateDocument } from '../../services/privateDocuments'
import Brand from '../../components/shared/Brand'

export default function SharedRecordsPage({ token }) {
  const [accessToken, setAccessToken] = useState('')
  const [documents, setDocuments] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadedToken, setLoadedToken] = useState('')
  const loadingDocuments = Boolean(accessToken && loadedToken !== accessToken)

  useEffect(() => {
    if (!accessToken) return
    let active = true
    api.get('/shared/documents', { headers: { Authorization: `Bearer ${accessToken}` } })
      .then(({ data }) => {
        if (active) setDocuments(data)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Shared records are unavailable.')
      })
      .finally(() => {
        if (active) setLoadedToken(accessToken)
      })
    return () => {
      active = false
    }
  }, [accessToken])

  async function verify(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const accessCode = new FormData(event.currentTarget).get('accessCode')
    try {
      const { data } = await api.post(`/shared/${encodeURIComponent(token)}/verify`, { accessCode })
      setAccessToken(data.token)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'This share link could not be verified.')
    } finally {
      setLoading(false)
    }
  }

  async function download(documentId) {
    try {
      await openPrivateDocument(`/shared/documents/${documentId}/download`, {
        Authorization: `Bearer ${accessToken}`,
      })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'This shared document is unavailable.')
    }
  }

  return (
    <main className="shared-record-page">
      <section className="portal-card">
        <Brand />
        <span className="section-kicker">SECURE RECORD SHARING</span>
        <h1>Shared medical records</h1>
        {!accessToken && (
          <form className="portal-form" onSubmit={verify}>
            <p>Enter the access code provided separately by the Patient.</p>
            <label>Access code<input name="accessCode" type="password" minLength="8" required /></label>
            <button className="button button-primary" disabled={loading} type="submit">{loading ? 'Verifying…' : 'Verify access'}</button>
          </form>
        )}
        {error && <p className="portal-error" role="alert">{error}</p>}
        {accessToken && documents.map((document) => (
          <article className="portal-list-row" key={document.id}>
            <div><strong>{document.originalName}</strong><small>{new Date(document.createdAt).toLocaleString()}</small></div>
            <button className="button button-primary" onClick={() => download(document.id)} type="button">Open document</button>
          </article>
        ))}
        {loadingDocuments && <p role="status">Loading shared records…</p>}
        {accessToken && !loadingDocuments && documents.length === 0 && !error && <p>No documents are available in this share.</p>}
      </section>
    </main>
  )
}
