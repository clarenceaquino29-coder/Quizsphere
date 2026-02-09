import React, { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Container from '@mui/material/Container';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MobileStepper from '@mui/material/MobileStepper';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import KeyboardArrowLeft from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRight from '@mui/icons-material/KeyboardArrowRight';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import QuizIcon from '@mui/icons-material/Quiz';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import { getUser } from '../../utils/mockAuth';
// Charts temporarily disabled to avoid runtime issues
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { listAllCategories } from '../../services/contentService'

// Local Error Boundary to avoid full white screen if a child throws
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }
  componentDidCatch(error, info) {
    // You can log to a service here if needed
    // console.error('Progress page error:', error, info)
  }
  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ p: 2 }}>
          <Typography variant="h6" color="error.main" sx={{ mb: 1 }}>Something went wrong on this page.</Typography>
          <Typography variant="body2" color="text.secondary">
            {String(this.state.error)}
          </Typography>
        </Box>
      )
    }
    return this.props.children
  }
}

// Derive progress data from localStorage 'user_attempts'
// Expected attempt shape example:
// { id, categoryName, score: number(0-100), timestamp: ISO string }
function readAttempts() {
  try {
    const raw = localStorage.getItem('user_attempts')
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export default function Progress() {
  const user = getUser()
  const [attemptsVersion, setAttemptsVersion] = useState(0)
  const attempts = useMemo(() => {
    const all = readAttempts()
    if (user?.email) return all.filter(a => (a && a.userEmail) ? a.userEmail === user.email : true)
    return all
  }, [user, attemptsVersion])

  // Load live categories to filter out deleted ones from the "Quizzes by Category" section
  const [categories, setCategories] = useState([])
  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const rows = await listAllCategories()
        if (!alive) return
        setCategories(Array.isArray(rows) ? rows : [])
      } catch (_) {
        if (!alive) return
        setCategories([])
      }
    })()
    return () => { alive = false }
  }, [])

  // Migrate legacy attempts: add categoryId by matching current categories by name; drop entries for deleted/unknown categories
  useEffect(() => {
    try {
      const key = 'user_attempts'
      const raw = localStorage.getItem(key)
      if (!raw) return
      const arr = JSON.parse(raw)
      if (!Array.isArray(arr) || arr.length === 0) return
      const nameToId = new Map((categories || []).map(c => [String(c.name || ''), c.id]))
      let changed = false
      const next = []
      for (const a of arr) {
        if (a && !a.categoryId) {
          const id = nameToId.get(String(a.categoryName || ''))
          if (id) {
            next.push({ ...a, categoryId: id })
            changed = true
          } else {
            // drop attempts for deleted/unknown categories
            changed = true
          }
        } else if (a) {
          next.push(a)
        }
      }
      if (changed) {
        localStorage.setItem(key, JSON.stringify(next))
        setAttemptsVersion(v => v + 1)
      }
    } catch (_) {}
  }, [categories])

  const totalQuizzes = attempts.length
  const averageScore = totalQuizzes
    ? Math.round(attempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0) / totalQuizzes)
    : 0

  // Compute a simple current streak (consecutive days with at least one attempt)
  const currentStreak = useMemo(() => {
    if (attempts.length === 0) return 0
    const days = Array.from(
      new Set(
        attempts
          .map(a => {
            const d = new Date(a.timestamp || a.date || Date.now())
            return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
          })
          .sort((a, b) => b - a)
      )
    )
    let streak = 0
    let cursor = new Date()
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate())
    while (days.includes(cursor.getTime())) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    }
    return streak
  }, [attempts])

  // Weekly last 7 days breakdown
  const weekly = useMemo(() => {
    const labels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
    const now = new Date()
    const byDay = new Map()
    for (let i = 0; i < 7; i++) {
      const d = new Date(now)
      d.setDate(now.getDate() - (6 - i))
      const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
      byDay.set(key, [])
    }
    attempts.forEach(a => {
      const d = new Date(a.timestamp || a.date || Date.now())
      const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
      if (byDay.has(key)) byDay.get(key).push(Number(a.score) || 0)
    })
    return Array.from(byDay.entries()).map(([key, scores]) => {
      const d = new Date(Number(key))
      const day = labels[d.getDay()]
      const score = scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : 0
      return { day, score }
    })
  }, [attempts])

  // By category count (keyed by categoryId)
  const byCategory = useMemo(() => {
    const existingIds = new Set((categories || []).map(c => c.id))
    const counts = new Map()
    const nameById = new Map()
    attempts.forEach(a => {
      const id = a?.categoryId
      if (!id || (existingIds.size > 0 && !existingIds.has(id))) return
      counts.set(id, (counts.get(id) || 0) + 1)
      if (!nameById.has(id) && a?.categoryName) nameById.set(id, String(a.categoryName))
    })
    return Array.from(counts.entries()).map(([categoryId, quizzes]) => {
      const cat = (categories || []).find(c => c.id === categoryId)
      const fallbackName = nameById.get(categoryId) || 'Category'
      return { categoryId, category: cat?.name || fallbackName, quizzes }
    })
  }, [attempts, categories])
  const statCards = [
    {
      title: 'Total Quizzes',
      value: String(totalQuizzes),
      change: totalQuizzes ? 'Great progress!' : 'No attempts yet',
      color: 'success',
      icon: QuizIcon,
      gradient: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)'
    },
    {
      title: 'Average Score',
      value: `${averageScore}%`,
      change: averageScore >= 75 ? 'Nice work!' : 'Keep practicing',
      color: 'primary',
      icon: TrendingUpIcon,
      gradient: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)'
    },
    {
      title: 'Current Streak',
      value: `${currentStreak} day${currentStreak === 1 ? '' : 's'}`,
      change: currentStreak ? 'Keep it up!' : 'Start a streak',
      color: 'warning',
      gradient: 'linear-gradient(45deg, #FF6B6B 30%, #FF8E53 90%)'
    }
  ]

  const [activeStep, setActiveStep] = useState(0);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleNext = () => {
    setActiveStep((prevStep) => (prevStep + 1) % 2);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => (prevStep - 1 + 2) % 2);
  };

  return (
    <ErrorBoundary>
      <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3 }, pb: 4 }}>
        {/* Header Section */}
        <Box sx={{ 
          textAlign: 'center', 
          mb: 4,
          pt: 4,
          color: 'text.primary'
        }}>
          <Typography 
            variant="h3" 
            sx={{ 
              fontWeight: 800, 
              mb: 2,
              fontSize: { xs: '2rem', md: '3rem' },
              color: 'text.primary',
              textShadow: '0 2px 4px rgba(0,0,0,0.08)'
            }}
          >
            Your Progress
          </Typography>
          <Typography 
            variant="h6" 
            sx={{ 
              opacity: 0.9,
              fontWeight: 400,
              maxWidth: 700,
              mx: 'auto',
              mb: 4,
              textShadow: '0 2px 10px rgba(0,0,0,0.1)'
            }}
          >
            Track your learning journey and celebrate your achievements
          </Typography>
        </Box>

        {/* Stats Cards - 1 row, 3 columns (responsive, centered) */}
        <Grid container spacing={3} sx={{ mb: 4, maxWidth: 1000, mx: 'auto' }} justifyContent="center" alignItems="stretch">
          {statCards.map((stat, index) => (
            <Grid item xs={12} sm={4} md={4} key={index}>
              <Card sx={{ 
                height: '100%',
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                borderRadius: 3,
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 6px 24px rgba(0,0,0,0.1)'
                }
              }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Box sx={{ 
                      p: 1.5, 
                      mr: 2, 
                      borderRadius: 2, 
                      background: stat.gradient,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {stat.icon ? <stat.icon sx={{ color: 'white', fontSize: 24 }} /> : null}
                    </Box>
                    <Box>
                      <Typography 
                        variant="overline" 
                        sx={{ 
                          color: 'text.secondary', 
                          fontWeight: 600, 
                          letterSpacing: 0.8,
                          lineHeight: 1.2,
                          display: 'block'
                        }}
                      >
                        {stat.title}
                      </Typography>
                      <Typography 
                        variant="h4" 
                        sx={{ 
                          fontWeight: 800, 
                          color: 'text.primary',
                          lineHeight: 1.2,
                          mt: 0.5
                        }}
                      >
                        {stat.value}
                      </Typography>
                    </Box>
                  </Box>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      color: 'text.secondary',
                      mt: 1,
                      display: 'flex',
                      alignItems: 'center',
                      '& .MuiSvgIcon-root': {
                        fontSize: '1rem',
                        mr: 0.5
                      }
                    }}
                  >
                    {stat.change}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ 
          maxWidth: 1100, 
          mx: 'auto',
          px: { xs: 2, sm: 3 },
          mb: 6
        }}>
          {isMobile ? (
            <Paper sx={{ 
              p: { xs: 2.5, sm: 3 },
              borderRadius: 3,
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(0,0,0,0.05)',
              boxShadow: '0 4px 24px rgba(0,0,0,0.08)'
            }}>
              {activeStep === 0 ? (
                <>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}>
                    Weekly Score Trend
                  </Typography>
                  <Box sx={{ p: 2, border: '1px dashed', borderColor: 'divider', borderRadius: 2, minHeight: 260 }}>
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={weekly} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                        <Tooltip formatter={(v) => [`${v}%`, 'Avg Score']} />
                        <Line type="monotone" dataKey="score" stroke="#667eea" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                </>
              ) : (
                <>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}>
                    Quizzes by Category
                  </Typography>
                  <Box sx={{ p: 2, border: '1px dashed', borderColor: 'divider', borderRadius: 2, minHeight: 260 }}>
                    <Stack spacing={1.5}>
                      {byCategory.map((c) => (
                        <Box key={c.category} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography variant="body2">{c.category}</Typography>
                          <Chip size="small" label={c.quizzes} />
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                </>
              )}
              <MobileStepper
                variant="dots"
                steps={2}
                position="static"
                activeStep={activeStep}
                nextButton={
                  <Button size="small" onClick={handleNext}>
                    Next
                    {theme.direction === 'rtl' ? <KeyboardArrowLeft /> : <KeyboardArrowRight />}
                  </Button>
                }
                backButton={
                  <Button size="small" onClick={handleBack}>
                    {theme.direction === 'rtl' ? <KeyboardArrowRight /> : <KeyboardArrowLeft />}
                    Back
                  </Button>
                }
                sx={{ mt: 2 }}
              />
            </Paper>
          ) : (
            <Grid container spacing={4} justifyContent="center" alignItems="stretch">
              <Grid item xs={12} md={8}>
                <Paper sx={{ p: 4, borderRadius: 3, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 8px 32px rgba(0,0,0,0.06)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main' }}>Weekly Score Trend</Typography>
                    <Chip label="Improving" color="success" size="small" />
                  </Box>
                  <Box sx={{ p: 3, border: '1px dashed', borderColor: 'divider', borderRadius: 2, minHeight: 320 }}>
                    <ResponsiveContainer width="100%" height={260}>
                      <LineChart data={weekly} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                        <Tooltip formatter={(v) => [`${v}%`, 'Avg Score']} />
                        <Line type="monotone" dataKey="score" stroke="#667eea" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 7 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                </Paper>
              </Grid>
              <Grid item xs={12} md={4}>
                <Paper sx={{ p: 4, borderRadius: 3, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 8px 32px rgba(0,0,0,0.06)' }}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}>Quizzes by Category</Typography>
                  <Box sx={{ p: 2, border: '1px dashed', borderColor: 'divider', borderRadius: 2, minHeight: 320 }}>
                    <Stack spacing={1.5}>
                      {byCategory.map((c) => (
                        <Box key={c.category} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography variant="body2">{c.category}</Typography>
                          <Chip size="small" label={c.quizzes} />
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          )}
        </Box>
      </Container>
    </ErrorBoundary>
  );

}
