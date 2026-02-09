import { collection, addDoc, doc, getDoc, getDocs, query, where, orderBy, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { getDb } from './authService'

// Firestore schema
// - categories/{id}: { name, color, department, createdAt }

export async function listAllCategories() {
  const db = assertDb()
  const colRef = collection(db, 'categories')
  try {
    const q1 = query(colRef, orderBy('name', 'asc'))
    const snap = await getDocs(q1)
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (_) {
    const snap = await getDocs(colRef)
    return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => String(a.name||'').localeCompare(String(b.name||'')))
  }
}
// - categories/{id}/questions/{id}: { text, type, correctAnswers, difficulty, createdAt }
// - categories/{id}/questions/{id}/choices/{id}: { label, isCorrect, explanation, imageUrl, orderIndex }

export async function getCategoryFs(id) {
  const db = assertDb()
  const ref = doc(db, 'categories', id)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

function assertDb() {
  const db = getDb()
  if (!db) throw new Error('Firestore is not initialized')
  return db
}

// Categories
export async function listCategoriesByDepartment(department) {
  const db = assertDb()
  const col = collection(db, 'categories')
  try {
    const q1 = query(col, where('department', '==', department), orderBy('name', 'asc'))
    const snap = await getDocs(q1)
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (_) {
    // Fallback: no orderBy (client-sort)
    const q2 = query(col, where('department', '==', department))
    const snap = await getDocs(q2)
    return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => String(a.name||'').localeCompare(String(b.name||'')))
  }
}

export async function addCategoryFs({ name, color = '#5c6ac4', department, difficulties = [] }) {
  const db = assertDb()
  const col = collection(db, 'categories')
  const ref = await addDoc(col, { name, color, department, createdAt: serverTimestamp() })
  // Optionally create provided difficulties for this category
  try {
    const arr = Array.isArray(difficulties) ? difficulties : []
    if (arr.length > 0) {
      const dcol = collection(db, 'categories', ref.id, 'difficulties')
      await Promise.all(arr.map(n => addDoc(dcol, { name: String(n || '').trim(), createdAt: serverTimestamp() })))
    }
  } catch (_) {
    // ignore bootstrap errors; category creation should still succeed
  }
  const docSnap = await getDoc(ref)
  return { id: ref.id, ...docSnap.data() }
}

export async function updateCategoryFs(id, updates) {
  const db = assertDb()
  await updateDoc(doc(db, 'categories', id), { ...updates })
}

export async function deleteCategoryFs(id) {
  const db = assertDb()
  // cascade delete questions subcollection first
  const qCol = collection(db, 'categories', id, 'questions')
  const snap = await getDocs(qCol)
  // delete in small batches to reduce cache churn
  const docs = snap.docs
  const batchSize = 50
  for (let i = 0; i < docs.length; i += batchSize) {
    const slice = docs.slice(i, i + batchSize)
    // Use deleteQuestionFs to ensure choices subcollection is removed
    await Promise.all(slice.map(d => deleteQuestionFs(id, d.id)))
  }
  // cascade delete difficulties subcollection
  try {
    const dCol = collection(db, 'categories', id, 'difficulties')
    const dsnap = await getDocs(dCol)
    await Promise.all(dsnap.docs.map(d => deleteDoc(doc(db, 'categories', id, 'difficulties', d.id))))
  } catch (_) {}
  // delete category document
  await deleteDoc(doc(db, 'categories', id))
}

// Questions
export async function listQuestionsByCategory(categoryId) {
  const db = assertDb()
  const colRef = collection(db, 'categories', categoryId, 'questions')
  let qDocs
  try {
    const q1 = query(colRef, orderBy('text', 'asc'))
    const snap = await getDocs(q1)
    qDocs = snap.docs
  } catch (_) {
    const snap = await getDocs(colRef)
    qDocs = snap.docs.sort((a,b) => String(a.data().text||'').localeCompare(String(b.data().text||'')))
  }
  const results = await Promise.all(qDocs.map(async (qd) => {
    const qdata = qd.data()
    // Fetch normalized choices subcollection
    const choicesCol = collection(db, 'categories', categoryId, 'questions', qd.id, 'choices')
    let choiceDocs
    try {
      const c1 = query(choicesCol, orderBy('orderIndex', 'asc'))
      const csnap = await getDocs(c1)
      choiceDocs = csnap.docs
    } catch (_) {
      const csnap = await getDocs(choicesCol)
      choiceDocs = csnap.docs
    }
    if (choiceDocs && choiceDocs.length > 0) {
      // Build arrays for backward compatibility
      const items = choiceDocs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a,b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
      const choices = items.map(i => i.label)
      const choiceExplanations = items.map(i => i.explanation || '')
      const choiceImageUrls = items.map(i => i.imageUrl || '')
      const correctIndex = Math.max(0, items.findIndex(i => !!i.isCorrect))
      return {
        id: qd.id,
        categoryId,
        text: qdata.text || '',
        type: qdata.type || 'mcq',
        difficulty: qdata.difficulty || '',
        choices,
        correctIndex,
        correctAnswers: Array.isArray(qdata.correctAnswers) ? qdata.correctAnswers : [],
        explanation: qdata.explanation || '',
        choiceExplanations,
        choiceImageUrls,
      }
    }
    // Fallback to legacy embedded arrays
    return { id: qd.id, ...qdata, categoryId }
  }))
  return results
}

export async function addQuestionFs({ categoryId, text, type = 'mcq', choices = [], correctIndex = 0, correctAnswers = [], explanation = '', explanationImageUrl = '', referenceUrl = '', difficulty = '', choiceExplanations = [], choiceImageUrls = [] }) {
  const db = assertDb()
  const colRef = collection(db, 'categories', categoryId, 'questions')
  const payload = {
    text,
    type,
    correctAnswers: Array.isArray(correctAnswers) ? correctAnswers : [],
    explanation: explanation || '',
    explanationImageUrl: explanationImageUrl || '',
    referenceUrl: referenceUrl || '',
    difficulty: difficulty || '',
    createdAt: serverTimestamp(),
  }
  const ref = await addDoc(colRef, payload)
  // Write normalized choices subcollection for MCQ/TF
  if (type === 'mcq' || type === 'tf') {
    const items = (Array.isArray(choices) ? choices : []).map((label, i) => ({
      label,
      isCorrect: i === (Number.isInteger(correctIndex) ? correctIndex : 0),
      explanation: (choiceExplanations[i] || ''),
      imageUrl: (choiceImageUrls[i] || ''),
      orderIndex: i,
    }))
    const ccol = collection(db, 'categories', categoryId, 'questions', ref.id, 'choices')
    await Promise.all(items.map(it => addDoc(ccol, it)))
  }
  const docSnap = await getDoc(ref)
  return { id: ref.id, ...docSnap.data(), categoryId }
}

export async function updateQuestionFs(categoryId, id, updates) {
  const db = assertDb()
  const { text, type, choices, correctIndex, correctAnswers, explanation, explanationImageUrl, referenceUrl, difficulty, choiceExplanations, choiceImageUrls } = updates || {}
  // Update base doc (without legacy arrays)
  const base = {
    ...(text !== undefined ? { text } : {}),
    ...(type !== undefined ? { type } : {}),
    ...(Array.isArray(correctAnswers) ? { correctAnswers } : {}),
    ...(explanation !== undefined ? { explanation } : {}),
    ...(explanationImageUrl !== undefined ? { explanationImageUrl } : {}),
    ...(referenceUrl !== undefined ? { referenceUrl } : {}),
    ...(difficulty !== undefined ? { difficulty } : {}),
  }
  if (Object.keys(base).length > 0) {
    await updateDoc(doc(db, 'categories', categoryId, 'questions', id), base)
  }
  // If choices were provided, replace subcollection
  // Determine effective type: use provided type or existing stored type so edits work even when 'type' isn't sent
  let effectiveType = type
  if (!effectiveType && Array.isArray(choices)) {
    try {
      const qsnap = await getDoc(doc(db, 'categories', categoryId, 'questions', id))
      effectiveType = (qsnap.exists() ? (qsnap.data()?.type || 'mcq') : 'mcq')
    } catch (_) {
      effectiveType = 'mcq'
    }
  }
  if ((effectiveType === 'mcq' || effectiveType === 'tf') && Array.isArray(choices)) {
    const ccol = collection(db, 'categories', categoryId, 'questions', id, 'choices')
    // delete existing choices
    const existing = await getDocs(ccol)
    await Promise.all(existing.docs.map(d => deleteDoc(doc(db, 'categories', categoryId, 'questions', id, 'choices', d.id))))
    // write new choices
    const idx = Number.isInteger(correctIndex) ? correctIndex : 0
    const items = choices.map((label, i) => ({
      label,
      isCorrect: i === idx,
      explanation: Array.isArray(choiceExplanations) ? (choiceExplanations[i] || '') : '',
      imageUrl: Array.isArray(choiceImageUrls) ? (choiceImageUrls[i] || '') : '',
      orderIndex: i,
    }))
    await Promise.all(items.map(it => addDoc(ccol, it)))
  }
}

export async function deleteQuestionFs(categoryId, id) {
  const db = assertDb()
  // First delete choices subcollection
  try {
    const ccol = collection(db, 'categories', categoryId, 'questions', id, 'choices')
    const snap = await getDocs(ccol)
    await Promise.all(snap.docs.map(d => deleteDoc(doc(db, 'categories', categoryId, 'questions', id, 'choices', d.id))))
  } catch (_) {}
  // Then delete question doc
  await deleteDoc(doc(db, 'categories', categoryId, 'questions', id))
}

// Difficulties helpers for a category (subcollection: categories/{id}/difficulties)
export async function listDifficultiesByCategory(categoryId) {
  const db = assertDb()
  const colRef = collection(db, 'categories', categoryId, 'difficulties')
  try {
    const q1 = query(colRef, orderBy('name', 'asc'))
    const snap = await getDocs(q1)
    return snap.docs.map(d => ({ id: d.id, ...d.data(), categoryId }))
  } catch (_) {
    const snap = await getDocs(colRef)
    return snap.docs.map(d => ({ id: d.id, ...d.data(), categoryId })).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')))
  }
}

export async function addDifficultyFs(categoryId, { name }) {
  const db = assertDb()
  const colRef = collection(db, 'categories', categoryId, 'difficulties')
  const ref = await addDoc(colRef, { name, createdAt: serverTimestamp() })
  const snap = await getDoc(ref)
  return { id: ref.id, ...snap.data(), categoryId }
}

export async function deleteDifficultyFs(categoryId, id) {
  const db = assertDb()
  await deleteDoc(doc(db, 'categories', categoryId, 'difficulties', id))
}

// Danger: delete all content (categories and their subcollections)
export async function deleteAllContent() {
  const cats = await listAllCategories()
  for (const c of cats) {
    try { await deleteCategoryFs(c.id) } catch (_) {}
  }
}
