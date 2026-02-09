import { collection, addDoc, getDocs, query, where, orderBy, serverTimestamp, deleteDoc, doc, Timestamp } from 'firebase/firestore'
import { getDb } from './authService'

// Firestore schema:
// - scores/{id}: { userEmail, userName, categoryId, categoryName, correct, timeTakenMs, points, streakAfter, createdAt }

// Return list of distinct users active within the last N minutes (based on 'scores' events)
export async function getActiveUsers({ sinceMinutes = 60 } = {}) {
  const db = assertDb()
  const col = collection(db, 'scores')
  const sinceMs = Date.now() - Math.max(1, sinceMinutes) * 60 * 1000
  let snap
  try {
    const q = query(col, where('createdAt', '>=', Timestamp.fromMillis(sinceMs)))
    snap = await getDocs(q)
  } catch (_) {
    // Fallback when no index for createdAt: fetch all and filter client-side (less efficient)
    snap = await getDocs(col)
  }
  const map = new Map()
  for (const d of snap.docs) {
    const s = d.data()
    const created = s.createdAt?.toMillis?.() || 0
    if (created >= sinceMs) {
      const key = s.userEmail || 'unknown'
      if (!map.has(key)) {
        map.set(key, { userEmail: key, userName: s.userName || '' })
      } else if (!map.get(key).userName && s.userName) {
        // prefer any available userName
        map.get(key).userName = s.userName
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => (a.userName || a.userEmail).localeCompare(b.userName || b.userEmail))
}
// - attempt_summaries/{id}: { userEmail, categoryId, categoryName, scorePercent, totalQuestions, correctCount, pointsTotal, createdAt }

// Simple system performance metrics for Admin Overview
export async function getSystemPerformance() {
  const db = assertDb()
  const col = collection(db, 'scores')
  const snap = await getDocs(col)
  const totalEvents = snap.size
  const users = new Set()
  let totalPoints = 0
  for (const d of snap.docs) {
    const s = d.data()
    if (s.userEmail) users.add(s.userEmail)
    totalPoints += Number(s.points) || 0
  }
  const avgPoints = totalEvents ? Math.round((totalPoints / totalEvents) * 10) / 10 : 0
  return {
    activeUsers: users.size,
    events: totalEvents,
    avgPointsPerAnswer: avgPoints,
  }
}

export async function getAttemptSummaryCount() {
  const db = assertDb()
  const col = collection(db, 'attempt_summaries')
  const snap = await getDocs(col)
  return snap.size
}

export async function getScoresCount() {
  const db = assertDb()
  const col = collection(db, 'scores')
  const snap = await getDocs(col)
  return snap.size
}

export async function getAttemptSummaryStats() {
  const db = assertDb()
  const col = collection(db, 'attempt_summaries')
  const snap = await getDocs(col)
  const count = snap.size
  let sumScore = 0
  for (const d of snap.docs) {
    const r = d.data()
    sumScore += Number(r.scorePercent) || 0
  }
  const avgScorePercent = count ? Math.round((sumScore / count) * 10) / 10 : 0
  return { count, avgScorePercent }
}

export async function getUserStreakByCategory(userEmail, categoryId) {
  const db = assertDb()
  const col = collection(db, 'scores')
  try {
    const q = query(col, where('userEmail', '==', userEmail), where('categoryId', '==', categoryId), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    if (snap.empty) return 0
    const latest = snap.docs[0].data()
    return latest.streakAfter || 0
  } catch (_) {
    // fallback: no orderBy index
    const q = query(col, where('userEmail', '==', userEmail), where('categoryId', '==', categoryId))
    const snap = await getDocs(q)
    if (snap.empty) return 0
    const all = snap.docs.map(d => d.data())
    all.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() || 0
      const tb = b.createdAt?.toMillis?.() || 0
      return tb - ta
    })
    return all[0]?.streakAfter || 0
  }
}

function assertDb() {
  const db = getDb()
  if (!db) throw new Error('Firestore is not initialized')
  return db
}

export async function addScoreEvent({ userEmail, userName, categoryId, categoryName, correct, timeTakenMs, points, streakAfter }) {
  const db = assertDb()
  const col = collection(db, 'scores')
  const payload = {
    userEmail: userEmail || '',
    userName: userName || '',
    categoryId: categoryId || '',
    categoryName: categoryName || '',
    correct: !!correct,
    timeTakenMs: Number.isFinite(+timeTakenMs) ? +timeTakenMs : 0,
    points: Number.isFinite(+points) ? +points : 0,
    streakAfter: Number.isFinite(+streakAfter) ? +streakAfter : 0,
    createdAt: serverTimestamp(),
  }
  await addDoc(col, payload)
}

export async function getOverallLeaderboard() {
  const db = assertDb()
  const col = collection(db, 'scores')
  const snap = await getDocs(col)
  
  const map = new Map() // userEmail -> { totalPoints, userName }
  for (const docSnap of snap.docs) {
    const s = docSnap.data()
    const key = s.userEmail
    const prev = map.get(key) || { totalPoints: 0, userName: s.userName || '' }
    prev.totalPoints += Number(s.points) || 0
    if (!prev.userName && s.userName) prev.userName = s.userName
    map.set(key, prev)
  }

  // Build rows
  const rows = Array.from(map.entries())
    .map(([userEmail, data]) => ({ userEmail, userName: data.userName, totalPoints: data.totalPoints }))
    .sort((a, b) => b.totalPoints - a.totalPoints)

  // Override names with the current ones from users collection (best-effort)
  try {
    const nameMap = await getCurrentNamesForEmails(rows.map(r => r.userEmail))
    for (const r of rows) {
      const n = nameMap.get(r.userEmail)
      if (n) r.userName = n
    }
  } catch (_) {}
  return rows
}

export async function getLeaderboardByCategory() {
  const db = assertDb()
  const col = collection(db, 'scores')
  const snap = await getDocs(col)
  
  const map = new Map() // categoryId -> { categoryName, users: Map(userEmail -> { totalPoints, userName }) }
  for (const docSnap of snap.docs) {
    const s = docSnap.data()
    const cat = s.categoryId || 'uncategorized'
    if (!map.has(cat)) {
      map.set(cat, { categoryName: s.categoryName || cat, users: new Map() })
    }
    const catData = map.get(cat)
    const inner = catData.users
    const prev = inner.get(s.userEmail) || { totalPoints: 0, userName: s.userName || '' }
    prev.totalPoints += Number(s.points) || 0
    if (!prev.userName && s.userName) prev.userName = s.userName
    inner.set(s.userEmail, prev)
  }
  const result = []
  for (const [categoryId, catData] of map.entries()) {
    const rows = Array.from(catData.users.entries())
      .map(([userEmail, data]) => ({ userEmail, userName: data.userName, totalPoints: data.totalPoints }))
      .sort((a, b) => b.totalPoints - a.totalPoints)
    result.push({ categoryId, categoryName: catData.categoryName, rows })
  }
  // Override names with current ones from users collection (best-effort)
  try {
    const allEmails = Array.from(new Set(result.flatMap(g => g.rows.map(r => r.userEmail))))
    const nameMap = await getCurrentNamesForEmails(allEmails)
    for (const g of result) {
      for (const r of g.rows) {
        const n = nameMap.get(r.userEmail)
        if (n) r.userName = n
      }
    }
  } catch (_) {}
  return result
}

// Resolve current names from users collection for a set of emails.
// Returns a Map(email -> currentDisplayName). Best-effort; missing entries are simply absent.
async function getCurrentNamesForEmails(emails) {
  const db = assertDb()
  const usersCol = collection(db, 'users')
  const unique = Array.from(new Set((emails || []).filter(Boolean)))
  const map = new Map()
  for (const email of unique) {
    try {
      const q1 = query(usersCol, where('email', '==', email))
      const snap = await getDocs(q1)
      if (!snap.empty) {
        const u = snap.docs[0].data() || {}
        const combined = `${String(u.firstName||'').trim()} ${String(u.lastName||'').trim()}`.trim()
        const name = combined || (u.fullName || '')
        if (name) map.set(email, name)
      }
    } catch (_) {}
  }
  return map
}

export async function getUserCurrentStreak(userEmail) {
  const db = assertDb()
  const col = collection(db, 'scores')
  try {
    const q = query(col, where('userEmail', '==', userEmail), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    if (snap.empty) return 0
    const latest = snap.docs[0].data()
    return latest.streakAfter || 0
  } catch (_) {
    // fallback: no orderBy
    const snap = await getDocs(query(col, where('userEmail', '==', userEmail)))
    if (snap.empty) return 0
    const all = snap.docs.map(d => d.data())
    // sort by createdAt client-side (if available)
    all.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() || 0
      const tb = b.createdAt?.toMillis?.() || 0
      return tb - ta
    })
    return all[0]?.streakAfter || 0
  }
}

export async function deleteScoresByCategory(categoryId) {
  const db = assertDb()
  const col = collection(db, 'scores')
  const q = query(col, where('categoryId', '==', categoryId))
  const snap = await getDocs(q)
  const deletes = snap.docs.map(d => deleteDoc(doc(db, 'scores', d.id)))
  await Promise.all(deletes)
}

export async function deleteAttemptSummariesByCategory(categoryId) {
  const db = assertDb()
  const col = collection(db, 'attempt_summaries')
  const q = query(col, where('categoryId', '==', categoryId))
  const snap = await getDocs(q)
  const deletes = snap.docs.map(d => deleteDoc(doc(db, 'attempt_summaries', d.id)))
  await Promise.all(deletes)
}

export async function deleteAllScores() {
  const db = assertDb()
  const col = collection(db, 'scores')
  const snap = await getDocs(col)
  // batch in chunks
  const batchSize = 200
  for (let i = 0; i < snap.docs.length; i += batchSize) {
    const slice = snap.docs.slice(i, i + batchSize)
    await Promise.all(slice.map(d => deleteDoc(doc(db, 'scores', d.id))))
  }
}

export async function deleteAllAttemptSummaries() {
  const db = assertDb()
  const col = collection(db, 'attempt_summaries')
  const snap = await getDocs(col)
  const batchSize = 200
  for (let i = 0; i < snap.docs.length; i += batchSize) {
    const slice = snap.docs.slice(i, i + batchSize)
    await Promise.all(slice.map(d => deleteDoc(doc(db, 'attempt_summaries', d.id))))
  }
}

// Attempt summaries (per-account progress)
export async function addAttemptSummary({ userEmail, categoryId, categoryName, scorePercent, totalQuestions, correctCount, pointsTotal }) {
  const db = assertDb()
  const col = collection(db, 'attempt_summaries')
  const payload = {
    userEmail: userEmail || '',
    categoryId: categoryId || '',
    categoryName: categoryName || '',
    scorePercent: Number.isFinite(+scorePercent) ? +scorePercent : 0,
    totalQuestions: Number.isFinite(+totalQuestions) ? +totalQuestions : 0,
    correctCount: Number.isFinite(+correctCount) ? +correctCount : 0,
    pointsTotal: Number.isFinite(+pointsTotal) ? +pointsTotal : 0,
    createdAt: serverTimestamp(),
  }
  await addDoc(col, payload)
}

export async function getUserAttemptSummaries(userEmail) {
  const db = assertDb()
  const col = collection(db, 'attempt_summaries')
  try {
    const q1 = query(col, where('userEmail', '==', userEmail), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q1)
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (_) {
    const q2 = query(col, where('userEmail', '==', userEmail))
    const snap = await getDocs(q2)
    const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    rows.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() || 0
      const tb = b.createdAt?.toMillis?.() || 0
      return tb - ta
    })
    return rows
  }
}
