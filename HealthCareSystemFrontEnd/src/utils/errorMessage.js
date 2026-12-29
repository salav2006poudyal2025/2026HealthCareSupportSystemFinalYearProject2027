export function messageFrom(error, fallback, { connectionMessage = fallback } = {}) {
  if (error.response?.data?.message) return error.response.data.message
  if (!error.response) return connectionMessage
  return fallback
}

export function portalMessageFrom(error, fallback) {
  return messageFrom(error, fallback, { connectionMessage: 'Unable to connect to the SmartCare server.' })
}
