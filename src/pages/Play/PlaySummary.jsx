import { useLocation, useNavigate, useParams } from 'react-router-dom'
import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import ListItemButton from '@mui/material/ListItemButton'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import { useEffect, useMemo, useState } from 'react'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { getUser } from '../../utils/mockAuth'
import { addAttemptSummary } from '../../services/scoresService'

export default function PlaySummary() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { catId } = useParams()
  const attempts = state?.attempts || []
  const category = state?.category || null
  const user = getUser()

  const answeredAttempts = useMemo(() => attempts.filter(a => !a.skipped), [attempts])
  const [openIdx, setOpenIdx] = useState(-1)
  const openItem = openIdx >= 0 ? answeredAttempts[openIdx] : null

  const totals = useMemo(() => {
    const answered = answeredAttempts
    const correct = answered.filter(a => a.correct).length
    const points = answered.reduce((s, a) => s + (a.points || 0), 0)
    return { answered: answered.length, correct, total: answered.length, points }
  }, [answeredAttempts])

  // Persist a compact attempt result to localStorage for Progress page
  useEffect(() => {
    try {
      const key = 'user_attempts'
      const raw = localStorage.getItem(key)
      const arr = raw ? JSON.parse(raw) : []
      const percent = totals.total > 0 ? Math.round((totals.correct / totals.total) * 100) : 0
      const entry = {
        id: `${catId}-${Date.now()}`,
        categoryId: catId,
        categoryName: category?.name || 'Quiz',
        score: percent,
        timestamp: new Date().toISOString(),
        userEmail: user?.email || ''
      }
      const next = Array.isArray(arr) ? [...arr, entry] : [entry]
      localStorage.setItem(key, JSON.stringify(next))
    } catch {}
    // Only on first mount with this attempt set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persist attempt summary per account to Firestore
  useEffect(() => {
    (async () => {
      if (!user?.email || totals.total === 0) return
      const percent = Math.round((totals.correct / totals.total) * 100)
      try {
        await addAttemptSummary({
          userEmail: user.email,
          categoryId: catId,
          categoryName: category?.name || 'Quiz',
          scorePercent: percent,
          totalQuestions: totals.total,
          correctCount: totals.correct,
          pointsTotal: totals.points,
        })
      } catch (_) {
        // ignore errors; Progress page will still have local fallback
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!answeredAttempts.length) {
    return (
      <Container maxWidth="md">
        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Alert severity="info">No attempt data found. Start a quiz to see a summary.</Alert>
          <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
            <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
            <Button variant="contained" onClick={() => navigate(`/play/${catId}`)}>Back to Quiz</Button>
          </Box>
        </Paper>
      </Container>
    )
  }

  return (
    <Container maxWidth="md">
      <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, boxShadow: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>{category?.name || 'Quiz Summary'}</Typography>
          <Chip color="primary" label={`Score: ${totals.points} pts`} />
        </Stack>
        <Typography color="text.secondary" sx={{ mb: 2 }}>{totals.correct}/{totals.answered} correct · {totals.total} questions</Typography>
        <Divider sx={{ mb: 2 }} />

        <List>
          {answeredAttempts.map((a, i) => (
            <ListItem
              key={i}
              disablePadding
              secondaryAction={<Chip label={a.skipped ? 'Skipped' : (a.correct ? 'Correct' : 'Incorrect')} color={a.skipped ? 'default' : (a.correct ? 'success' : 'error')} />}
            >
              <ListItemButton onClick={() => setOpenIdx(i)}>
                <ListItemText
                  primary={`${i + 1}. ${a.text}`}
                  secondary={
                    `Your answer: ${a.userAnswerLabel ?? a.userAnswerText ?? ''} · Click to view explanation`
                  }
                />
                <InfoOutlinedIcon fontSize="small" color="action" sx={{ ml: 1 }} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mt: 2, flexWrap: 'wrap' }}>
          <Button variant="contained" onClick={() => navigate(`/play/${catId}`, { state: { retake: true } })}>Retake Quiz</Button>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
            <Button variant="outlined" onClick={() => navigate('/leaderboards')}>View Leaderboards</Button>
          </Box>
        </Box>
      </Paper>

      <Dialog open={openIdx >= 0} onClose={() => setOpenIdx(-1)} maxWidth="sm" fullWidth>
        <DialogTitle>Explanation</DialogTitle>
        <DialogContent>
          {openItem && (
            <Box>
              <Typography sx={{ fontWeight: 700, mb: 1 }}>{openItem.text}</Typography>
              {!openItem.skipped && (
                <Typography sx={{ mb: 1 }}>Your answer: <strong>{openItem.userAnswerLabel ?? openItem.userAnswerText ?? ''}</strong></Typography>
              )}
              {openItem.correctAnswersLabel && (
                <Typography sx={{ mb: 1 }}>Correct answer: <strong>{openItem.correctAnswersLabel}</strong></Typography>
              )}
              {openItem.explanation && (
                <Alert severity="info" sx={{ mt: 1 }}>{openItem.explanation}</Alert>
              )}
              {openItem.explanationImageUrl && (
                <Box sx={{ mt: 2 }}>
                  <img src={openItem.explanationImageUrl} alt="Explanation" style={{ maxWidth: '100%', borderRadius: 8 }} />
                </Box>
              )}
              {openItem.referenceUrl && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    Reference: <a href={openItem.referenceUrl} target="_blank" rel="noopener noreferrer">{openItem.referenceUrl}</a>
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenIdx(-1)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
