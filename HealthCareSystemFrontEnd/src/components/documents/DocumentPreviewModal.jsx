import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, X } from 'lucide-react'
import api from '../../services/api'
import { messageFrom } from '../../utils/errorMessage'

export default function DocumentPreviewModal({ document, path, onClose, headers }) {
  const [fileUrl, setFileUrl] = useState('')
  const [contentType, setContentType] = useState(document.contentType || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let objectUrl = ''
    api.get(path, { headers, responseType: 'blob' })
      .then(({ data }) => {
        if (!active) return
        objectUrl = URL.createObjectURL(data)
        setFileUrl(objectUrl)
        setContentType(document.contentType || data.type || '')
      })
      .catch((requestError) => {
        if (active) setError(messageFrom(requestError, 'Document preview is unavailable.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [document.contentType, headers, path])

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  function downloadFile() {
    if (!fileUrl) return
    const link = window.document.createElement('a')
    link.href = fileUrl
    link.download = document.originalName || 'medical-record'
    window.document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const isPdf = contentType === 'application/pdf' || document.originalName?.toLowerCase().endsWith('.pdf')
  const isImage = contentType.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(document.originalName || '')

  return createPortal(
    <div className="document-preview-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section aria-labelledby="document-preview-title" aria-modal="true" className="document-preview-modal" role="dialog">
        <header className="document-preview-header">
          <h2 id="document-preview-title" title={document.originalName}>{document.originalName}</h2>
          <div className="document-preview-header-actions">
            <button className="document-preview-download" disabled={!fileUrl} onClick={downloadFile} type="button"><Download size={16} aria-hidden="true" />Download</button>
            <button aria-label="Close document preview" className="document-preview-close" onClick={onClose} type="button"><X size={20} aria-hidden="true" /></button>
          </div>
        </header>
        <div className="document-preview-content">
          {loading && <p className="document-preview-status" role="status">Loading document preview…</p>}
          {error && <p className="document-preview-error" role="alert">{error}</p>}
          {!loading && !error && isPdf && <iframe title={`Preview of ${document.originalName}`} src={fileUrl} />}
          {!loading && !error && isImage && <img alt={document.originalName} src={fileUrl} />}
          {!loading && !error && !isPdf && !isImage && <p className="document-preview-status">Preview is unavailable for this file type. Use Download to save the file.</p>}
        </div>
      </section>
    </div>
  , window.document.body)
}
