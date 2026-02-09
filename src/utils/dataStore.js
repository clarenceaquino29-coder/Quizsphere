const CAT_KEY = 'admin_categories'
const Q_KEY = 'admin_questions'
const TIPS_KEY = 'admin_exam_tips'
const TIPS_MEDIA_KEY = 'admin_exam_tips_media'
const TOS_KEY = 'admin_table_of_specs'
const FAQS_KEY = 'admin_faqs'
const SCORING_SETTINGS_KEY = 'scoring_settings'
const USER_SCORES_KEY = 'user_scores'

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function getCategories() {
  return read(CAT_KEY, [])
}

export function addCategory({ name, color = '#5c6ac4', department }) {
  const cats = getCategories()
  const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now())
  const newCat = { id, name, color, department }
  write(CAT_KEY, [...cats, newCat])
  return newCat
}

export function updateCategory(id, updates) {
  const cats = getCategories()
  const next = cats.map(c => (c.id === id ? { ...c, ...updates } : c))
  write(CAT_KEY, next)
}

export function deleteCategory(id) {
  const cats = getCategories().filter(c => c.id !== id)
  write(CAT_KEY, cats)
  // also delete its questions
  const restQ = getAllQuestions().filter(q => q.categoryId !== id)
  write(Q_KEY, restQ)
}

export function getQuestionsByCategory(categoryId) {
  const all = read(Q_KEY, [])
  return all.filter(q => q.categoryId === categoryId)
}

export function addQuestion({ categoryId, text, choices = [], correctIndex = 0, explanation = '', type = 'mcq', correctAnswers = [] }) {
  const all = read(Q_KEY, [])
  const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now())
  const normalizedChoices = Array.isArray(choices) && choices.length > 0 ? choices : []
  const safeCorrectIndex = Number.isInteger(correctIndex) ? correctIndex : 0
  const q = { 
    id, 
    categoryId, 
    text, 
    type, 
    choices: normalizedChoices, 
    correctIndex: safeCorrectIndex, 
    correctAnswers: Array.isArray(correctAnswers) ? correctAnswers : [],
    explanation 
  }
  write(Q_KEY, [...all, q])
  return q
}

export function updateQuestion(id, updates) {
  const all = getAllQuestions()
  const next = all.map(q => (q.id === id ? { ...q, ...updates } : q))
  write(Q_KEY, next)
}

export function deleteQuestion(id) {
  const all = getAllQuestions().filter(q => q.id !== id)
  write(Q_KEY, all)
}

export function getAllQuestions() {
  return read(Q_KEY, [])
}

// Exam Tips
export function getExamTips() {
  return read(TIPS_KEY, 'Fisheries Board Exam Tips:\n1) Master core fisheries biology (taxonomy, anatomy, ecology) and fisheries laws (RA 8550 as amended by RA 10654).\n2) Practice computations: stocking density, feed conversion ratio (FCR), growth rates (SGR), DO and salinity conversions.\n3) Memorize hatchery and post-harvest standards: water quality ranges, ice-to-fish ratios, HACCP basics.\n4) Review resource management: MSY/MEY, CPUE analysis, gear selectivity and closed seasons.\n5) Study navigation and oceanography basics: bearings, tides, monsoons, EEZ vs municipal waters limits.\n6) Do timed mock exams, analyze mistakes, and focus on weak topics.\n7) Sleep well before exam day and budget time per section.')
}

export function setExamTips(text) {
  write(TIPS_KEY, text || '')
}

// Exam Tips media helpers
export function getExamTipsMedia() {
  return read(TIPS_MEDIA_KEY, { imageData: '', caption: '' })
}

export function setExamTipsMedia(media) {
  const safe = {
    imageData: typeof media?.imageData === 'string' ? media.imageData : '',
    caption: typeof media?.caption === 'string' ? media.caption : ''
  }
  write(TIPS_MEDIA_KEY, safe)
}

// FAQs
export function getFaqs() {
  return read(FAQS_KEY, [
    { q: 'How do I start a quiz?', a: 'Go to Quizzes, choose a category, then pick a difficulty to begin.' },
    { q: 'Can I resume a quiz later?', a: 'If you leave mid-quiz, your progress may be saved and you can resume from the difficulty screen.' },
    { q: 'How are points calculated?', a: 'Points depend on correctness, speed, and streak bonuses. Admins can adjust scoring settings.' },
  ])
}

export function setFaqs(items) {
  const safe = Array.isArray(items)
    ? items.map(x => ({ q: String(x?.q || ''), a: String(x?.a || '') }))
    : []
  write(FAQS_KEY, safe)
}

// Table of Specifications (array of rows: { topic, items, weight })
export function getTableOfSpecs() {
  return read(TOS_KEY, [
    { topic: 'Fundamentals', items: 10, weight: 30 },
    { topic: 'Applications', items: 8, weight: 40 },
    { topic: 'Analysis', items: 6, weight: 30 },
  ])
}

export function setTableOfSpecs(rows) {
  const safe = Array.isArray(rows) ? rows.map(r => ({
    topic: r.topic || '',
    items: Number.isFinite(+r.items) ? +r.items : 0,
    weight: Number.isFinite(+r.weight) ? +r.weight : 0,
  })) : []
  write(TOS_KEY, safe)
}

// Scoring settings and score logging
export function getScoringSettings() {
  return read(SCORING_SETTINGS_KEY, {
    basePoints: 100,
    timeLimitSeconds: 30,
    timeBonusFactor: 2,
    streakStart: 3,
    streakPerCorrect: 10,
    streakMaxBonus: 50,
    wrongPenalty: 25,
    perQuestionMax: 200,
  })
}

export function setScoringSettings(settings) {
  const s = getScoringSettings()
  const next = { ...s, ...settings }
  // Coerce to numbers where appropriate
  const num = (v, d) => (Number.isFinite(+v) ? +v : d)
  next.basePoints = num(next.basePoints, 100)
  next.timeLimitSeconds = num(next.timeLimitSeconds, 30)
  next.timeBonusFactor = num(next.timeBonusFactor, 2)
  next.streakStart = num(next.streakStart, 3)
  next.streakPerCorrect = num(next.streakPerCorrect, 10)
  next.streakMaxBonus = num(next.streakMaxBonus, 50)
  next.wrongPenalty = num(next.wrongPenalty, 25)
  next.perQuestionMax = num(next.perQuestionMax, 200)
  write(SCORING_SETTINGS_KEY, next)
  return next
}

export function getUserScores() {
  return read(USER_SCORES_KEY, [])
}

export function clearUserScores() { write(USER_SCORES_KEY, []) }

export function appendUserScoreEvent(evt) {
  const all = getUserScores()
  const safe = {
    userEmail: evt.userEmail || '',
    userName: evt.userName || '',
    categoryId: evt.categoryId || '',
    correct: !!evt.correct,
    timeTakenMs: Number.isFinite(+evt.timeTakenMs) ? +evt.timeTakenMs : 0,
    points: Number.isFinite(+evt.points) ? +evt.points : 0,
    streakAfter: Number.isFinite(+evt.streakAfter) ? +evt.streakAfter : 0,
    createdAt: evt.createdAt || new Date().toISOString(),
  }
  write(USER_SCORES_KEY, [...all, safe])
  return safe
}

export function getUserCurrentStreak(userEmail) {
  const all = getUserScores().filter(s => s.userEmail === userEmail)
  if (all.length === 0) return 0
  return all[all.length - 1].streakAfter || 0
}

export function getLeaderboardOverall() {
  const scores = getUserScores()
  const map = new Map() // userEmail -> { totalPoints, userName }
  for (const s of scores) {
    const key = s.userEmail
    const prev = map.get(key) || { totalPoints: 0, userName: s.userName || '' }
    prev.totalPoints += Number(s.points) || 0
    // keep non-empty latest name
    if (!prev.userName && s.userName) prev.userName = s.userName
    map.set(key, prev)
  }
  return Array.from(map.entries())
    .map(([userEmail, data]) => ({ userEmail, userName: data.userName, totalPoints: data.totalPoints }))
    .sort((a, b) => b.totalPoints - a.totalPoints)
}

export function getLeaderboardByCategory() {
  const scores = getUserScores()
  const map = new Map() // categoryId -> Map(userEmail -> { totalPoints, userName })
  for (const s of scores) {
    const cat = s.categoryId || 'uncategorized'
    if (!map.has(cat)) map.set(cat, new Map())
    const inner = map.get(cat)
    const prev = inner.get(s.userEmail) || { totalPoints: 0, userName: s.userName || '' }
    prev.totalPoints += Number(s.points) || 0
    if (!prev.userName && s.userName) prev.userName = s.userName
    inner.set(s.userEmail, prev)
  }
  const result = []
  for (const [categoryId, inner] of map.entries()) {
    const rows = Array.from(inner.entries())
      .map(([userEmail, data]) => ({ userEmail, userName: data.userName, totalPoints: data.totalPoints }))
      .sort((a, b) => b.totalPoints - a.totalPoints)
    result.push({ categoryId, rows })
  }
  return result
}
