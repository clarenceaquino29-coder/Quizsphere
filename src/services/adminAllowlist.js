// Add admin emails here. Only these will be assigned role 'admin' on login.
export const ADMIN_EMAILS = [
  'dmmmsureviewer@gmail.com',
]

export function isAdminEmail(email) {
  return ADMIN_EMAILS.some(e => e.toLowerCase() === String(email || '').toLowerCase())
}
