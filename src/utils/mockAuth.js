const KEY = 'auth_user'

export function getUser() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch (_) {
    return null
  }
}

export function login({ email, fullName, department, role = 'user' }) {
  const user = { email, fullName, department, role }
  localStorage.setItem(KEY, JSON.stringify(user))
  return user
}

export function logout() {
  localStorage.removeItem(KEY)
}

export function isAdmin() {
  const u = getUser()
  return !!u && u.role === 'admin'
}

export const DEPARTMENTS = [
  { name: 'College of Fisheries', acronym: 'CF', color: '#2cb1bc' },
  { name: 'College of Education', acronym: 'CE', color: '#5c6ac4' },
  { name: 'College of Arts and Sciences', acronym: 'CAS', color: '#10b981' },
  { name: 'College of Agriculture', acronym: 'CA', color: '#f59e0b' },
  { name: 'College of Community Health and Allied Medical Sciences', acronym: 'C-CHAMS', color: '#ef4444' },
]

export const QUIZ_CATEGORIES = [
  { key: 'algorithms', name: 'Algorithms', color: '#5c6ac4' },
  { key: 'databases', name: 'Databases', color: '#2cb1bc' },
  { key: 'networks', name: 'Networks', color: '#f59e0b' },
  { key: 'os', name: 'Operating Systems', color: '#10b981' },
  { key: 'ai', name: 'AI/ML', color: '#ef4444' },
]
