export function isValidPhoneNumber(value) {
  const phone = String(value || '').trim()
  if (!/^\+?[0-9\s().-]+$/.test(phone)) return false
  const digits = phone.replace(/\D/g, '').length
  return digits >= 3 && digits <= 15
}

export function phoneNumberHref(value) {
  if (!isValidPhoneNumber(value)) return null
  return `tel:${String(value).trim().replace(/[^\d+]/g, '')}`
}
