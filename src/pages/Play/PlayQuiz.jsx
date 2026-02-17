import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import CardActions from '@mui/material/CardActions'
import Chip from '@mui/material/Chip'
import TextField from '@mui/material/TextField'
import Radio from '@mui/material/Radio'
import Alert from '@mui/material/Alert'
import LinearProgress from '@mui/material/LinearProgress'
import Collapse from '@mui/material/Collapse'
import IconButton from '@mui/material/IconButton'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import LaunchIcon from '@mui/icons-material/Launch'
import EmojiEmotionsIcon from '@mui/icons-material/EmojiEmotions'
import SpeedIcon from '@mui/icons-material/Speed'
import WhatshotIcon from '@mui/icons-material/Whatshot'
import { getUser } from '../../utils/mockAuth'
import { getCategoryFs, listQuestionsByCategory, listDifficultiesByCategory } from '../../services/contentService'
import { addScoreEvent } from '../../services/scoresService'
import { computePoints } from '../../utils/scoring'
import { getScoringSettings } from '../../utils/dataStore'

const normalizeDifficulty = (d) => {
  const dn = String(d || '').toLowerCase().trim()
  if (dn === 'hard') return 'difficult'
  if (dn === 'difficulty' || dn === 'difficulties') return 'difficult'
  return dn
}

export default function PlayQuiz() {
  const { catId } = useParams()
  const navigate = useNavigate()
  const { state } = useLocation()
  const user = getUser()
  const userEmail = user?.email || ''
  const isRetake = !!(state && state.retake)

  const [category, setCategory] = useState(null)
  const [all, setAll] = useState([]) // full shuffled pool for this category
  const [loading, setLoading] = useState(true)
  const [attempts, setAttempts] = useState([])
  const [difficulty, setDifficulty] = useState('') // dynamic names e.g. 'easy' | 'average' | 'hard'
  const [difficulties, setDifficulties] = useState(['easy','average','difficult'])
  const DIFF_LIMITS = { easy: 10, average: 20, hard: 30, difficult: 30 }
  const orderedDifficulties = useMemo(() => {
    const rank = (d) => {
      const dn = normalizeDifficulty(d)
      if (dn === 'easy') return 0
      if (dn === 'average') return 1
      if (dn === 'difficult') return 2
      return 3
    }
    return [...difficulties].sort((a, b) => {
      const ra = rank(a)
      const rb = rank(b)
      if (ra !== rb) return ra - rb
      return String(a).localeCompare(String(b))
    })
  }, [difficulties])
  const storageKey = useMemo(() => userEmail ? `quiz_state:${userEmail}:${catId}` : '', [userEmail, catId])
  const initialAllRef = useRef([])
  const checksumRef = useRef('')
  const savedDifficultyRef = useRef('')
  const savedResumesRef = useRef({}) // { easy|average|difficult: savedState }
  const [hasSaved, setHasSaved] = useState(false)
  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      try {
        const [cat, qs, diffsRows] = await Promise.all([
          getCategoryFs(catId),
          listQuestionsByCategory(catId),
          listDifficultiesByCategory(catId),
        ])
        if (!alive) return
        // Build a simple checksum of the live question bank so cached resumes are invalidated when admin edits questions/choices
        const makeChecksum = (arr) => {
          try {
            const key = (arr||[]).map(q => [q.id, q.text, q.type, q.difficulty, String(q.correctIndex||0), (q.choices||[]).join('|'), (q.correctAnswers||[]).join('|')].join('~')).join('||')
            let hash = 5381
            for (let i = 0; i < key.length; i++) hash = ((hash << 5) + hash) + key.charCodeAt(i)
            return String(hash >>> 0)
          } catch { return String(Date.now()) }
        }
        const checksum = makeChecksum(qs)
        checksumRef.current = checksum
        // Shuffle helper
        const shuffle = (arr) => {
          const a = [...arr]
          for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            ;[a[i], a[j]] = [a[j], a[i]]
          }
          return a
        }
        // Shuffle questions and per-question choices (maintain correctIndex and aligned explanations/images)
        const shuffledQs = shuffle(qs).map((q) => {
          if (Array.isArray(q.choices) && q.choices.length > 0) {
            const expArr = Array.isArray(q.choiceExplanations) ? q.choiceExplanations : []
            const imgArr = Array.isArray(q.choiceImageUrls) ? q.choiceImageUrls : []
            const pairs = q.choices.map((c, i) => ({
              c,
              i,
              exp: expArr[i] ?? '',
              img: imgArr[i] ?? '',
            }))
            const shuffledPairs = shuffle(pairs)
            const newChoices = shuffledPairs.map(p => p.c)
            const newExps = shuffledPairs.map(p => p.exp)
            const newImgs = shuffledPairs.map(p => p.img)
            const originalCorrect = Number.isInteger(q.correctIndex) ? q.correctIndex : 0
            const newCorrectIndex = Math.max(0, shuffledPairs.findIndex(p => p.i === originalCorrect))
            return {
              ...q,
              choices: newChoices,
              choiceExplanations: newExps,
              choiceImageUrls: newImgs,
              correctIndex: newCorrectIndex,
            }
          }
          return q
        })
        setCategory(cat)
        setAll(shuffledQs)
        initialAllRef.current = shuffledQs
        const diffs = Array.isArray(diffsRows) ? diffsRows.map(d => String(d.name || '').trim()).filter(Boolean) : []
        const effectiveDiffs = diffs.length > 0 ? diffs : ['easy','average','difficult']
        setDifficulties(effectiveDiffs)
        // Resume logic: only if not explicit retake and saved exists
        try {
          if (!isRetake && storageKey) {
            // reset any previous in-memory resumes before scanning localStorage
            savedResumesRef.current = {}
            savedDifficultyRef.current = ''
            setHasSaved(false)
            const raw = localStorage.getItem(storageKey)
            if (raw) {
              const saved = JSON.parse(raw)
              if (saved && Array.isArray(saved.questions) && saved.categoryId === catId && saved.checksum === checksumRef.current) {
                // Do NOT set difficulty here; force user to choose difficulty or Resume explicitly
                savedDifficultyRef.current = saved.difficulty || ''
                // keep a generic saved entry
                if (saved.difficulty) savedResumesRef.current[saved.difficulty] = saved
              } else if (saved && saved.categoryId === catId && saved.checksum !== checksumRef.current) {
                // Underlying bank changed; discard stale resume
                try { localStorage.removeItem(storageKey) } catch (_) {}
              }
            }
            // Also check per-difficulty saves
            for (const d of effectiveDiffs) {
              try {
                const rs = localStorage.getItem(`${storageKey}:${d}`)
                if (rs) {
                  const s = JSON.parse(rs)
                  if (s && s.categoryId === catId && Array.isArray(s.questions) && s.checksum === checksumRef.current) {
                    savedResumesRef.current[d] = s
                  } else if (s && s.categoryId === catId && s.checksum !== checksumRef.current) {
                    try { localStorage.removeItem(`${storageKey}:${d}`) } catch (_) {}
                  }
                }
              } catch (_) {}
            }
            // finalize flag based on actual visible per-difficulty resumes
            try {
              const anyLeft = Object.keys(savedResumesRef.current).length > 0
              setHasSaved(anyLeft)
            } catch (_) {}
          }
        } catch (_) {}
        if (isRetake && storageKey) {
          try { localStorage.removeItem(storageKey) } catch (_) {}
        }
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [catId, userEmail, isRetake])

  const [idx, setIdx] = useState(0)
  const [enumInput, setEnumInput] = useState('')
  const [streak, setStreak] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [lastPoints, setLastPoints] = useState(0)
  const [lastSelectedIndex, setLastSelectedIndex] = useState(-1)
  const [lastWasCorrect, setLastWasCorrect] = useState(false)
  const [answering, setAnswering] = useState(false)
  const [preStartMsg, setPreStartMsg] = useState('')
  const [expOpen, setExpOpen] = useState(true)
  const [lastEnumAnswer, setLastEnumAnswer] = useState('')

  const TIME_LIMIT_MS = Math.max(1, Number(getScoringSettings().timeLimitSeconds || 30) * 1000)
  const startedAtRef = useRef(Date.now())
  const explanationRef = useRef(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  useEffect(() => {
    const t = setInterval(() => {
      const ms = Date.now() - startedAtRef.current
      setElapsedMs(ms)
    }, 100)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    // reset timer on question change
    startedAtRef.current = Date.now()
    setElapsedMs(0)
    setSubmitted(false)
    setEnumInput('')
  }, [idx])

  // Auto-advance on timeout
  useEffect(() => {
    if (!loading && !submitted && all.length > 0 && elapsedMs >= TIME_LIMIT_MS) {
      // Time up: treat as skipped and move on
      skip()
    }
  }, [elapsedMs, loading, submitted, all])

  if (!user) {
    return (
      <Container maxWidth="sm"><Alert severity="warning">You must be logged in to play.</Alert></Container>
    )
  }
  if (!loading && !category) {
    return (
      <Container maxWidth="sm"><Alert severity="error">Category not found.</Alert></Container>
    )
  }

  const limit = DIFF_LIMITS[normalizeDifficulty(difficulty)] || all.length
  const questions = useMemo(() => all.slice(0, Math.min(limit, all.length)), [all, limit])
  const q = questions[idx]
  const total = questions.length
  const allAnswered = attempts.length >= total && total > 0
  const noQuestions = !loading && category && total === 0

  // Keep users on the quiz when using the device/browser back button while a quiz is in progress
  useEffect(() => {
    // Only activate when a difficulty is chosen (i.e., in-quiz), the quiz is loaded, and there are questions
    if (!difficulty || loading || !category || total === 0) return
    if (typeof window === 'undefined' || !window.history) return
    const onPopState = () => {
      try {
        // Immediately push state again to neutralize the back action and stay on the quiz
        window.history.pushState(null, '', window.location.href)
      } catch (_) {}
    }
    // Use replaceState first to avoid growing the history stack on mount
    try { window.history.replaceState(null, '', window.location.href) } catch (_) {}
    window.addEventListener('popstate', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
    }
  }, [difficulty, loading, category, total])

  const persistState = (next) => {
    if (!storageKey) return
    try {
      const payload = {
        categoryId: catId,
        difficulty,
        idx: next?.idx ?? idx,
        attempts: next?.attempts ?? attempts,
        streak: next?.streak ?? streak,
        // persist only the sliced question set to keep order stable
        questions,
        checksum: checksumRef.current,
        lastUpdated: Date.now(),
      }
      localStorage.setItem(storageKey, JSON.stringify(payload))
      if ((next?.difficulty ?? difficulty)) {
        const d = (next?.difficulty ?? difficulty)
        localStorage.setItem(`${storageKey}:${d}`, JSON.stringify(payload))
      }
    } catch (_) {}
  }

  const onAnswer = async (answerIndexOrText) => {
    if (submitted || answering) return
    setAnswering(true)
    const timeTakenMs = Date.now() - startedAtRef.current

    let correct = false
    if (q.type === 'enum') {
      const raw = String(answerIndexOrText || '').trim()
      const normalized = raw.toLowerCase()
      const ok = (Array.isArray(q.correctAnswers) ? q.correctAnswers : []).some(a => String(a).trim().toLowerCase() === normalized)
      correct = ok
      setLastEnumAnswer(raw)
    } else {
      const idx = Number(answerIndexOrText) || 0
      setLastSelectedIndex(idx)
      correct = idx === (q.correctIndex ?? 0)
    }

    // compute and persist score
    const { points, streakAfter } = computePoints({ correct, timeTakenMs, currentStreak: streak })
    setLastPoints(points)
    setStreak(streakAfter)
    setLastWasCorrect(!!correct)
    await addScoreEvent({
      userEmail: user.email,
      userName: user.fullName,
      categoryId: catId,
      categoryName: category?.name || '',
      correct,
      timeTakenMs,
      points,
      streakAfter,
    })

    // record attempt locally for summary
    const makeLabels = () => {
      if (q.type === 'enum') {
        const correctAnswersLabel = (Array.isArray(q.correctAnswers) ? q.correctAnswers : []).join(', ')
        return { userAnswerText: String(answerIndexOrText || ''), correctAnswersLabel }
      } else {
        const idxNum = Number(answerIndexOrText) || 0
        const userAnswerLabel = Array.isArray(q.choices) ? q.choices[idxNum] : ''
        const correctAnswersLabel = Array.isArray(q.choices) ? q.choices[q.correctIndex ?? 0] : ''
        return { userAnswerLabel, correctAnswersLabel }
      }
    }
    const labels = makeLabels()
    setAttempts(prev => {
      const nextAttempts = ([
        ...prev,
        {
        text: q.text,
        type: q.type,
        skipped: false,
        correct,
        points,
        explanation: q.explanation || '',
        explanationImageUrl: q.explanationImageUrl || '',
        referenceUrl: q.referenceUrl || '',
        ...labels,
        timeTakenMs,
      }
      ])
      persistState({ attempts: nextAttempts })
      return nextAttempts
    })

    setSubmitted(true)
    // Scroll to explanations
    try {
      setTimeout(() => {
        if (explanationRef.current) {
          explanationRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }, 0)
    } catch (_) {}
    setAnswering(false)
  }

  const next = () => {
    if (!submitted) return
    if (idx + 1 < total) {
      setIdx(idx + 1)
      try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch (_) {}
    }
    else {
      // Finished attempt: clear only the current difficulty's saved state
      try {
        if (storageKey && difficulty) localStorage.removeItem(`${storageKey}:${difficulty}`)
      } catch (_) {}
      // Conditionally remove the generic key only if it matches this difficulty to avoid nuking other resumes
      try {
        if (storageKey) {
          const raw = localStorage.getItem(storageKey)
          if (raw) {
            const saved = JSON.parse(raw)
            if (saved?.difficulty === difficulty) localStorage.removeItem(storageKey)
          }
        }
      } catch (_) {}
      navigate(`/play/${catId}/summary`, { state: { attempts, category } })
    }
  }

  const skip = () => {
    if (submitted) return
    // record skipped locally
    setAttempts(prev => {
      const nextAttempts = ([
        ...prev,
        {
        text: q.text,
        type: q.type,
        skipped: true,
        correct: false,
        points: 0,
        explanation: q.explanation || '',
        explanationImageUrl: q.explanationImageUrl || '',
        referenceUrl: q.referenceUrl || '',
        correctAnswersLabel: q.type === 'enum'
          ? (Array.isArray(q.correctAnswers) ? q.correctAnswers.join(', ') : '')
          : (Array.isArray(q.choices) ? q.choices[q.correctIndex ?? 0] : ''),
      }
      ])
      persistState({ attempts: nextAttempts })
      return nextAttempts
    })
    // also persist an event so Admin Overview reflects interactions
    try {
      const timeTakenMs = Date.now() - startedAtRef.current
      if (user?.email) {
        addScoreEvent({
          userEmail: user.email,
          userName: user.fullName,
          categoryId: catId,
          categoryName: category?.name || '',
          correct: false,
          timeTakenMs,
          points: 0,
          streakAfter: streak,
        })
      }
    } catch (_) {}
    // advance
    if (idx + 1 < total) {
      setIdx(idx + 1)
      persistState({ idx: idx + 1 })
    } else {
      // Finished via skip path: clear only current difficulty's saved state
      try {
        if (storageKey && difficulty) localStorage.removeItem(`${storageKey}:${difficulty}`)
      } catch (_) {}
      try {
        if (storageKey) {
          const raw = localStorage.getItem(storageKey)
          if (raw) {
            const saved = JSON.parse(raw)
            if (saved?.difficulty === difficulty) localStorage.removeItem(storageKey)
          }
        }
      } catch (_) {}
      navigate(`/play/${catId}/summary`, { state: { attempts: [...attempts, {
        text: q.text, type: q.type, skipped: true, correct: false, points: 0, explanation: q.explanation || '', correctAnswersLabel: q.type === 'enum' ? (Array.isArray(q.correctAnswers) ? q.correctAnswers.join(', ') : '') : (Array.isArray(q.choices) ? q.choices[q.correctIndex ?? 0] : ''),
      }], category } })
    }
  }

  const quit = () => {
    // Freeze quiz: persist current state and navigate away (no summary)
    // If the user already submitted an answer on this question, advance idx for resume
    const resumeIdx = submitted ? Math.min(idx + 1, total) : idx
    persistState({ idx: resumeIdx })
    navigate('/dashboard')
  }

  if (noQuestions) {
    return (
      <Container maxWidth={false} sx={{ px: { xs: 2, md: 4 } }}>
        <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3, maxWidth: 1400, mx: 'auto' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>{category?.name || 'Category'}</Typography>
          <Alert severity="info" sx={{ mb: 2 }}>This category has no questions yet.</Alert>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button variant="contained" onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
          </Box>
        </Paper>
      </Container>
    )
  }

  // Pre-start screen: always present before taking a quiz until a difficulty is chosen
  if (!loading && category && total > 0 && !difficulty) {
    return (
      <Container maxWidth={false} sx={{ px: { xs: 2, md: 4 } }}>
        <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3, maxWidth: 1400, mx: 'auto' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Choose Difficulty</Typography>
          {!!preStartMsg && (
            <Alert severity="info" sx={{ mb: 2 }}>{preStartMsg}</Alert>
          )}
          {hasSaved && (
            <Box sx={{ mb: 2 }}>
              <Alert severity="info" sx={{ mb: 1 }}>You have an in-progress attempt. You can resume or start over with a new difficulty.</Alert>
              <Stack direction="row" spacing={2}>
                <Button variant="text" color="error" onClick={() => { try { localStorage.removeItem(storageKey) } catch (_) {}; for (const d of difficulties) { try { localStorage.removeItem(`${storageKey}:${d}`) } catch (_) {} }; setHasSaved(false); setAttempts([]); setIdx(0); setStreak(0); setDifficulty(''); setAll(initialAllRef.current); savedResumesRef.current = {} }}>Discard All Saved</Button>
              </Stack>
            </Box>
          )}
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr', md: 'repeat(3, 1fr)' },
            gap: 2,
            pb: 1,
          }}>
            {orderedDifficulties.map((d) => {
              const dn = normalizeDifficulty(d)
              const isEasy = dn === 'easy'
              const isAvg = dn.includes('aver') || dn.includes('med')
              const label = dn === 'difficult' ? 'Difficult' : (dn.charAt(0).toUpperCase() + dn.slice(1))
              const Icon = isEasy ? EmojiEmotionsIcon : isAvg ? SpeedIcon : WhatshotIcon
              const saved = savedResumesRef.current[d]
              const totalQ = saved?.questions?.length || 0
              const answered = saved?.attempts ? saved.attempts.filter(a => !a.skipped).length : 0
              return (
                <Box key={d} sx={{ minWidth: 0 }}>
                  <Card sx={{
                    height: 220,
                    borderRadius: 3,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
                    background: isEasy
                      ? 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)'
                      : isAvg
                      ? 'linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)'
                      : 'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      transition: 'transform 200ms ease',
                    },
                  }}>
                    <CardActionArea onClick={() => {
                      const sv = savedResumesRef.current[d]
                      startedAtRef.current = Date.now()
                      const base = initialAllRef.current.filter(q => normalizeDifficulty(q.difficulty) === dn)
                      if (sv && Array.isArray(sv.questions)) {
                        setAll(sv.questions)
                        setDifficulty(d)
                        setIdx(Number.isInteger(sv.idx) ? sv.idx : 0)
                        setAttempts(Array.isArray(sv.attempts) ? sv.attempts : [])
                        setStreak(Number.isInteger(sv.streak) ? sv.streak : 0)
                        setPreStartMsg('')
                      } else if (base.length === 0) {
                        setPreStartMsg(`No questions for ${label} yet. Please choose another difficulty.`)
                      } else {
                        setAll(base)
                        setDifficulty(d)
                        setIdx(0)
                        setAttempts([])
                        setStreak(0)
                        persistState({ idx: 0, attempts: [], streak: 0, difficulty: d })
                        setPreStartMsg('')
                      }
                    }} sx={{ height: '100%' }}>
                      <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Icon color={isEasy ? 'success' : isAvg ? 'primary' : 'warning'} />
                          <Typography variant="h5" sx={{ fontWeight: 900 }}>{label}</Typography>
                          {saved && <Chip size="small" color="secondary" label="Resume available" sx={{ ml: 'auto' }} />}
                        </Box>
                        <Box>
                          {saved ? (
                            <>
                              <Typography variant="body2" sx={{ mb: 0.5 }}>Progress: {Math.min(answered, totalQ)}/{totalQ}</Typography>
                              <LinearProgress variant="determinate" value={totalQ ? (answered / totalQ) * 100 : 0} sx={{ height: 8, borderRadius: 1 }} />
                            </>
                          ) : (
                            <Typography variant="body2" color="text.secondary">Start a new {label.toLowerCase()} run</Typography>
                          )}
                        </Box>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                  {saved && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
                      <Button size="small" color="error" variant="text" onClick={() => {
                        try { if (storageKey) localStorage.removeItem(`${storageKey}:${d}`) } catch (_) {}
                        // remove generic only if it matches this difficulty
                        try {
                          if (storageKey) {
                            const raw = localStorage.getItem(storageKey)
                            if (raw) {
                              const s = JSON.parse(raw)
                              if (s?.difficulty === d) localStorage.removeItem(storageKey)
                            }
                          }
                        } catch (_) {}
                        // update in-memory saved map and hasSaved flag
                        try {
                          delete savedResumesRef.current[d]
                          const anyLeft = Object.keys(savedResumesRef.current).length > 0
                          setHasSaved(anyLeft)
                        } catch (_) {}
                        // also clear any pre-start message
                        setPreStartMsg('')
                      }}>Discard {label} resume</Button>
                    </Box>
                  )}
                </Box>
              )
            })}
          </Box>
          
        </Paper>
      </Container>
    )
  }

  return (
    <Container maxWidth="md">
      <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, boxShadow: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>{category?.name || 'Loading...'}</Typography>
          <Typography variant="body2" color="text.secondary">
            {loading
              ? 'Loading...'
              : (total > 0
                ? (submitted
                  ? `Question ${Math.min(idx + 1, total)} of ${total} · Explanation`
                  : `Question ${Math.min(idx + 1, total)} of ${total} · Time left: ${Math.max(0, Math.ceil((TIME_LIMIT_MS - elapsedMs) / 1000))}s`)
                : 'No questions')}
          </Typography>
        </Stack>
        {!submitted && (
          loading ? (
            <LinearProgress sx={{ mb: 2 }} />
          ) : (
            <LinearProgress
              variant="determinate"
              value={Math.min(100, (elapsedMs / TIME_LIMIT_MS) * 100)}
              color={TIME_LIMIT_MS - elapsedMs <= 10_000 ? 'warning' : 'primary'}
              sx={{ mb: 2 }}
            />
          )
        )}
        <Typography sx={{ fontWeight: 700, mb: 2 }}>{loading ? 'Loading question…' : (q?.text || '—')}</Typography>

        {!loading && !submitted && q?.type === 'enum' ? (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }}>
            <TextField fullWidth size="small" label="Your Answer" value={enumInput} onChange={(e) => setEnumInput(e.target.value)} disabled={submitted || answering} />
            <Button variant="contained" onClick={() => onAnswer(enumInput)} disabled={submitted || answering || !enumInput.trim()}>Submit</Button>
          </Stack>
        ) : !loading && !submitted ? (
          <Stack spacing={1}>
            {q?.choices?.map((c, i) => {
              const color = submitted
                ? (i === q.correctIndex ? 'success' : (i === lastSelectedIndex ? 'error' : 'inherit'))
                : 'primary'
              return (
                <Button 
                  key={i} 
                  onClick={() => onAnswer(i)} 
                  variant="outlined" 
                  color={color}
                  startIcon={<Radio checked={submitted && i === q.correctIndex} />} 
                  disabled={submitted || answering}
                >
                  {c}
                </Button>
              )
            })}
          </Stack>
        ) : !loading && submitted ? (
          <Alert severity="info">Review the explanation below, then click Next.</Alert>
        ) : (
          <Alert severity="info">Loading choices…</Alert>
        )}

        {submitted && (
          <>
            <Alert severity={lastWasCorrect ? 'success' : 'error'} sx={{ mt: 2 }}>
              Scored +{lastPoints} points. Current streak: {streak}
            </Alert>
            <Paper ref={explanationRef} sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, boxShadow: 3, mt: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>Explanation</Typography>
                <IconButton onClick={() => setExpOpen(v => !v)} aria-label={expOpen ? 'Collapse' : 'Expand'}>
                  <ExpandMoreIcon sx={{ transform: expOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 150ms ease' }} />
                </IconButton>
              </Box>
              <Collapse in={expOpen}>
                <Box sx={{ mt: 1 }}>
                  <Box sx={{ mb: 1 }}>
                    <Typography sx={{ fontWeight: 700 }}>Question</Typography>
                    <Typography>{q?.text || ''}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Alert severity={lastWasCorrect ? 'success' : 'error'}>
                      <strong>Your answer:</strong> {q?.type === 'enum' ? lastEnumAnswer : (Array.isArray(q?.choices) ? q.choices[lastSelectedIndex] : '')}
                    </Alert>
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 700, mb: 0.5 }}>Why {lastWasCorrect ? 'this is correct' : 'this is wrong'}</Typography>
                    {q?.type === 'mcq' || q?.type === 'tf' ? (
                      <>
                        <Typography>{(Array.isArray(q?.choiceExplanations) ? q.choiceExplanations[lastSelectedIndex] : '') || q?.explanation || 'No explanation provided.'}</Typography>
                        {/* Optional image reference links per choice */}
                        {Array.isArray(q?.choiceImageUrls) && (
                          <Box sx={{ mt: 1 }}>
                            {lastWasCorrect && q.choiceImageUrls[lastSelectedIndex] && (
                              <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                Reference: <a href={q.choiceImageUrls[lastSelectedIndex]} target="_blank" rel="noopener noreferrer">Open image/link</a>
                                <IconButton size="small" onClick={() => { try { window.open(q.choiceImageUrls[lastSelectedIndex], '_blank', 'noopener,noreferrer') } catch (_) {} }} aria-label="Open reference">
                                  <LaunchIcon fontSize="inherit" />
                                </IconButton>
                              </Typography>
                            )}
                            {!lastWasCorrect && Number.isInteger(q?.correctIndex) && q.choiceImageUrls[q.correctIndex] && (
                              <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                Reference: <a href={q.choiceImageUrls[q.correctIndex]} target="_blank" rel="noopener noreferrer">Open image/link</a>
                                <IconButton size="small" onClick={() => { try { window.open(q.choiceImageUrls[q.correctIndex], '_blank', 'noopener,noreferrer') } catch (_) {} }} aria-label="Open reference">
                                  <LaunchIcon fontSize="inherit" />
                                </IconButton>
                              </Typography>
                            )}
                          </Box>
                        )}
                      </>
                    ) : (
                      <Typography>{q?.explanation || 'No explanation provided.'}</Typography>
                    )}
                  </Box>
                </Box>
              </Collapse>
            </Paper>
          </>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mt: 3, flexWrap: 'wrap' }}>
          <Stack direction="row" spacing={1}>
            <Button color="warning" variant="outlined" onClick={skip} disabled={submitted || answering}>Skip</Button>
            <Button color="error" variant="outlined" onClick={quit} disabled={allAnswered}>Quit</Button>
          </Stack>
          <Button variant="contained" onClick={next} disabled={!submitted}>{idx + 1 < total ? 'Next' : 'Finish'}</Button>
        </Box>
      </Paper>
    </Container>
  )
}
