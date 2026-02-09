import { initializeApp, getApps } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signOut, sendPasswordResetEmail as firebaseSendPasswordResetEmail, reauthenticateWithCredential, EmailAuthProvider, updatePassword } from 'firebase/auth'
import { initializeFirestore, getFirestore, doc, setDoc, getDoc, serverTimestamp, collection, getDocs, query, where, updateDoc, limit, deleteDoc } from 'firebase/firestore'
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig'
import { isAdminEmail } from './adminAllowlist'

const KEY = 'auth_user'
let app = null
let auth = null
let db = null

function ensureInit() {
  if (!isFirebaseConfigured()) return null
  if (!app) {
    // Reuse existing default app if it exists (e.g., initialized by analyticsService or during HMR)
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
    auth = getAuth(app)
    // Use long polling in environments where WebChannel is blocked (proxies, VPNs, strict networks)
    try {
      db = initializeFirestore(app, {
        // Hard force long polling to cover both Listen and Write streams
        experimentalForceLongPolling: true,
        experimentalAutoDetectLongPolling: true,
        useFetchStreams: false,
      })
    } catch (e) {
      // If Firestore was already initialized (e.g., HMR), reuse existing instance
      db = getFirestore(app)
    }
  }
  return auth
}

export function getDb() {
  const a = ensureInit()
  if (!a) return null
  return db
}

function setLocalUser({ email, fullName = '', firstName = '', lastName = '', department = '', role = 'user', nameChangedAtMs = 0 }) {
  const user = { email, fullName, firstName, lastName, department, role, nameChangedAtMs }
  localStorage.setItem(KEY, JSON.stringify(user))
  return user
}

export async function loginWithEmail(email, password) {
  const a = ensureInit()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const selectedDept = localStorage.getItem('selected_department') || ''
  if (!a) {
    // Fallback: local only (mock)
    const role = isAdminEmail(cleanEmail) ? 'admin' : 'user'
    const existingRaw = localStorage.getItem(KEY)
    const existing = existingRaw ? JSON.parse(existingRaw) : {}
    // One-time migration: if no local department yet and a department is selected, set it
    let localDept = existing?.email === cleanEmail ? (existing.department || '') : ''
    if (!localDept && selectedDept) {
      const updated = { ...existing, email: cleanEmail, department: selectedDept }
      localStorage.setItem(KEY, JSON.stringify(updated))
      localDept = selectedDept
    }
    // No department enforcement in local mode
    return setLocalUser({ email: cleanEmail, fullName: existing.fullName || '', firstName: existing.firstName || '', lastName: existing.lastName || '', department: existing.department || '', role })
  }
  const cred = await signInWithEmailAndPassword(a, cleanEmail, password)
  const profile = cred.user
  const role = isAdminEmail(profile.email) ? 'admin' : 'user'
  let fullName = profile.displayName || ''
  let firstName = ''
  let lastName = ''
  let nameChangedAtMs = 0
  // Fetch department from Firestore profile
  let department = ''
  try {
    const snap = await getDoc(doc(db, 'users', profile.uid))
    if (snap.exists()) {
      const data = snap.data() || {}
      department = data.department || ''
      firstName = data.firstName || ''
      lastName = data.lastName || ''
      nameChangedAtMs = data.lastNameChangeAt?.toMillis?.() || 0
      // Derive fullName from first/last if present
      if (firstName || lastName) {
        fullName = `${firstName} ${lastName}`.trim()
      }
    }
  } catch {}
  // Best-effort migration: if profile has no department and a department is selected, set it (do not block on failure)
  if (!department && selectedDept) {
    try {
      await setDoc(doc(db, 'users', profile.uid), { department: selectedDept }, { merge: true })
      department = selectedDept
    } catch {}
  }
  // No department enforcement at login
  return setLocalUser({ email: profile.email, fullName, firstName, lastName, department, role, nameChangedAtMs })
}

export async function signupWithEmail({ firstName, lastName, email, password, department }) {
  const a = ensureInit()
  if (!a) {
    // Fallback local
    const cleanEmail = String(email || '').trim().toLowerCase()
    const combined = `${String(firstName||'').trim()} ${String(lastName||'').trim()}`.trim()
    return setLocalUser({ email: cleanEmail, fullName: combined, firstName: String(firstName||'').trim(), lastName: String(lastName||'').trim(), department, role: 'user' })
  }
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cred = await createUserWithEmailAndPassword(a, cleanEmail, password)
  const combined = `${String(firstName||'').trim()} ${String(lastName||'').trim()}`.trim()
  await updateProfile(cred.user, { displayName: combined })
  // Persist profile to Firestore (department)
  try {
    await setDoc(
      doc(db, 'users', cred.user.uid),
      { email: cleanEmail, firstName: String(firstName||'').trim(), lastName: String(lastName||'').trim(), fullName: combined, department, role: 'user' },
      { merge: true }
    )
  } catch {}
  return setLocalUser({ email: cleanEmail, fullName: combined, firstName: String(firstName||'').trim(), lastName: String(lastName||'').trim(), department, role: 'user' })
}

export async function logoutRemote() {
  const a = ensureInit()
  if (a) await signOut(a)
  localStorage.removeItem(KEY)
}

// Trigger a password reset email if Firebase is configured
export async function requestPasswordReset(email) {
  const a = ensureInit()
  if (!a) {
    // In local/mock mode we can't send emails; simulate success for UX consistency
    return
  }
  await firebaseSendPasswordResetEmail(a, email)
}

// Update the current user's display name in Firebase/Firestore and local cache
export async function updateDisplayNameRemote(input) {
  const a = ensureInit()
  // Support both legacy string and new object form
  const isObj = input && typeof input === 'object'
  const cleanFirst = isObj ? String(input.firstName || '').trim() : ''
  const cleanLast = isObj ? String(input.lastName || '').trim() : ''
  const clean = isObj ? `${cleanFirst} ${cleanLast}`.trim() : String(input || '').trim()
  const existingRaw = localStorage.getItem(KEY)
  const existing = existingRaw ? JSON.parse(existingRaw) : {}
  // Immediate local cooldown gate to prevent rapid successive changes in one session
  try {
    const lastLocal = Number(existing.nameChangedAtMs || 0)
    const now = Date.now()
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000
    if (lastLocal && (lastLocal + sevenDaysMs > now)) {
      const remaining = (lastLocal + sevenDaysMs) - now
      const days = Math.ceil(remaining / (24 * 60 * 60 * 1000))
      throw new Error(`You can change your name again in ${days} day(s).`)
    }
  } catch {}
  if (!a) {
    // Local-only
    return setLocalUser({ email: existing.email || '', fullName: clean, firstName: cleanFirst || existing.firstName || '', lastName: cleanLast || existing.lastName || '', department: existing.department || '', role: existing.role || 'user', nameChangedAtMs: Date.now() })
  }
  const user = getAuth().currentUser
  if (!user) return existing
  // Enforce 7-day cooldown using users.lastNameChangeAt
  try {
    const snap = await getDoc(doc(db, 'users', user.uid))
    const data = snap.exists() ? (snap.data() || {}) : {}
    const lastChangeMs = data.lastNameChangeAt?.toMillis?.() || 0
    const now = Date.now()
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000
    const remaining = lastChangeMs ? (lastChangeMs + sevenDaysMs - now) : 0
    if (remaining > 0) {
      const days = Math.ceil(remaining / (24 * 60 * 60 * 1000))
      throw new Error(`You can change your name again in ${days} day(s).`)
    }
  } catch (e) {
    // If we fail to read, do not block; proceed best-effort
  }
  try {
    await updateProfile(user, { displayName: clean })
  } catch {}
  try {
    if (db) await setDoc(doc(db, 'users', user.uid), { 
      fullName: clean, 
      ...(isObj ? { firstName: cleanFirst, lastName: cleanLast } : {}),
      lastNameChangeAt: serverTimestamp()
    }, { merge: true })
  } catch {}
  // Best-effort: update recent scores documents to reflect new display name in leaderboards
  try {
    if (db && user.email) {
      const col = collection(db, 'scores')
      const q1 = query(col, where('userEmail', '==', user.email), limit(500))
      const snap = await getDocs(q1)
      await Promise.all(snap.docs.map(d => updateDoc(doc(db, 'scores', d.id), { userName: clean })))
    }
  } catch {}
  return setLocalUser({ email: user.email, fullName: clean, firstName: cleanFirst || existing.firstName || '', lastName: cleanLast || existing.lastName || '', department: existing.department || '', role: existing.role || 'user', nameChangedAtMs: Date.now() })
}

// Send a password reset email to the currently logged-in user's email (if available)
export async function requestPasswordResetForCurrent() {
  const existingRaw = localStorage.getItem(KEY)
  const existing = existingRaw ? JSON.parse(existingRaw) : {}
  const email = existing?.email || ''
  if (!email) return
  await requestPasswordReset(email)
}

// Change current user's password by reauthenticating with the old password, then updating to the new password
export async function changePasswordRemote(oldPassword, newPassword) {
  const a = ensureInit()
  if (!a) {
    // Local/mock mode: simulate success
    return true
  }
  const user = getAuth().currentUser
  if (!user || !user.email) throw new Error('Not authenticated')
  const cred = EmailAuthProvider.credential(user.email, String(oldPassword || ''))
  await reauthenticateWithCredential(user, cred)
  await updatePassword(user, String(newPassword || ''))
  return true
}

// Danger: delete ALL user profile documents (does not delete Firebase Auth accounts)
export async function deleteAllUserDocs() {
  const dbi = getDb()
  if (!dbi) throw new Error('Firestore is not initialized')
  const col = collection(dbi, 'users')
  const snap = await getDocs(col)
  const batchSize = 200
  for (let i = 0; i < snap.docs.length; i += batchSize) {
    const slice = snap.docs.slice(i, i + batchSize)
    await Promise.all(slice.map(d => deleteDoc(doc(dbi, 'users', d.id))))
  }
}
