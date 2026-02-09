// Maps Firebase Auth error codes to user-friendly messages
// Fallback to a generic message if code is unrecognized
export function mapAuthError(err) {
  const code = String(err?.code || '').toLowerCase()
  const msg = String(err?.message || '')

  const table = {
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/missing-password': 'Please enter your password.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/user-not-found': 'No account found with that email.',
    'auth/user-disabled': 'This account has been disabled. Contact the administrator.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Check your internet connection and try again.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/operation-not-allowed': 'Email/password sign-in is disabled for this project.',
    'auth/email-already-in-use': 'This email is already registered. Try logging in instead.',
    'auth/weak-password': 'Password is too weak. Please choose a stronger password.',
    'app/department-mismatch': 'You can only log in under your registered department. Please select the correct department and try again.',
  }

  if (table[code]) return table[code]

  // Handle common non-Firebase scenarios
  if (msg.toLowerCase().includes('network')) return 'Network error. Please try again.'

  return 'Unable to sign in. Please check your credentials and try again.'
}
