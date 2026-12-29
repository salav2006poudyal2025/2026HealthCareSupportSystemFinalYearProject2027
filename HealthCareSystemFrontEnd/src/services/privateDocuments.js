import api from './api'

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
