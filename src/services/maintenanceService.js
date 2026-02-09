import { clearIndexedDbPersistence } from 'firebase/firestore'
import { getDb } from './authService'

export async function resetFirestoreCache() {
  try {
    const db = getDb()
    if (!db) return
    await clearIndexedDbPersistence(db)
  } catch (_) {
    // ignore; often thrown if persistence not enabled or in use by another tab
  }
}

export function clearLocalAttemptsForCategory(categoryId) {
  try {
    const key = 'user_attempts'
    const raw = localStorage.getItem(key)
    if (!raw) return
    const arr = JSON.parse(raw)
    if (!Array.isArray(arr)) return
    const next = arr.filter(a => a?.categoryId !== categoryId)
    localStorage.setItem(key, JSON.stringify(next))
  } catch {}
}

export function clearAllLocalAttempts() {
  try {
    localStorage.removeItem('user_attempts')
  } catch {}
}
