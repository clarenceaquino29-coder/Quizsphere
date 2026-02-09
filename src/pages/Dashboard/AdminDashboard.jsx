import Grid from '@mui/material/Grid'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import Divider from '@mui/material/Divider'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useEffect, useState } from 'react'
import { 
  getSystemPerformance, 
  getOverallLeaderboard, 
  getLeaderboardByCategory,
  getAttemptSummaryStats,
  getActiveUsers,
  deleteAllScores,
  deleteAllAttemptSummaries,
  getScoresCount,
  getAttemptSummaryCount,
} from '../../services/scoresService'
import { clearAllLocalAttempts, resetFirestoreCache } from '../../services/maintenanceService'
import Button from '@mui/material/Button'
import { deleteAllContent } from '../../services/contentService'
import { deleteAllUserDocs } from '../../services/authService'

export default function AdminDashboard() {
  const [perfRows, setPerfRows] = useState([])
  const [overall, setOverall] = useState([])
  const [byCat, setByCat] = useState([])
  const [perfMetric, setPerfMetric] = useState('users_points')
  const [loading, setLoading] = useState(true)
  const [resetting, setResetting] = useState(false)
  const [toast, setToast] = useState({ open: false, msg: '' })
  const [activeUsersOpen, setActiveUsersOpen] = useState(false)
  const [activeUsers, setActiveUsers] = useState([])
  const [activeUsersLoading, setActiveUsersLoading] = useState(false)
  // Allow admin to adjust monitoring window (in hours)
  const [activeWindowHours, setActiveWindowHours] = useState(() => {
    const raw = localStorage.getItem('admin_active_window_hours')
    const n = Number(raw)
    return Number.isFinite(n) && n > 0 ? n : 1
  })
  const activeWindowMins = Math.max(1, Math.round(activeWindowHours * 60))
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [confirmCounts, setConfirmCounts] = useState({ scores: 0, summaries: 0 })
  const [confirmError, setConfirmError] = useState('')
  const [advancedPurge, setAdvancedPurge] = useState(false)
  const [confirmPhrase, setConfirmPhrase] = useState('')
  const [advancedUserPurge, setAdvancedUserPurge] = useState(false)
  const [confirmUsersPhrase, setConfirmUsersPhrase] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      try {
        const [perf, overallRows, byCategory, attemptStats] = await Promise.all([
          getSystemPerformance(),
          getOverallLeaderboard(),
          getLeaderboardByCategory(),
          getAttemptSummaryStats(),
        ])
        if (!alive) return
        // Transform perf to chart rows
        const perfArr = [
          { metric: 'Active Users', value: perf.activeUsers },
          { metric: 'Quizzes Taken', value: attemptStats.count },
          { metric: 'Avg Score (%)', value: attemptStats.avgScorePercent },
        ]
        setPerfRows(perfArr)
        setOverall(overallRows.slice(0, 10))
        setByCat(byCategory)
      } catch (_) {
        if (alive) {
          setPerfRows([])
          setOverall([])
          setByCat([])
        }
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [])

  const formattedOverall = overall.map((r, i) => ({
    rank: i + 1,
    name: r.userName || r.userEmail || 'User',
    points: r.totalPoints || 0,
  }))

  const topUsersChart = formattedOverall.slice(0, 5).map((u) => ({
    name: u.name,
    points: u.points,
  }))

  const topCategoriesChart = byCat
    .map((group) => {
      const rows = Array.isArray(group.rows) ? group.rows : []
      const sum = rows.reduce((s, r) => s + (Number(r.totalPoints) || 0), 0)
      return { name: group.categoryName || group.categoryId, points: sum }
    })
    .sort((a, b) => b.points - a.points)
    .slice(0, 5)

  const chartData = perfMetric === 'users_points' ? topUsersChart : topCategoriesChart
  const chartTitle = perfMetric === 'users_points' ? 'Top Users (Points)' : 'Top Categories (Points)'

  async function handleBarClick(data) {
    const metric = data?.payload?.metric
    if (metric === 'Active Users') {
      setActiveUsersOpen(true)
      setActiveUsersLoading(true)
      try {
        const rows = await getActiveUsers({ sinceMinutes: activeWindowMins })
        setActiveUsers(rows)
      } catch (_) {
        setActiveUsers([])
      } finally {
        setActiveUsersLoading(false)
      }
    }
  }

  async function reload() {
    setLoading(true)
    try {
      const [perf, overallRows, byCategory, attemptStats] = await Promise.all([
        getSystemPerformance(),
        getOverallLeaderboard(),
        getLeaderboardByCategory(),
        getAttemptSummaryStats(),
      ])
      const perfArr = [
        { metric: 'Active Users', value: perf.activeUsers },
        { metric: 'Quizzes Taken', value: attemptStats.count },
        { metric: 'Avg Score (%)', value: attemptStats.avgScorePercent },
      ]
      setPerfRows(perfArr)
      setOverall(overallRows.slice(0, 10))
      setByCat(byCategory)
      setToast({ open: true, msg: 'Analytics refreshed' })
    } finally {
      setLoading(false)
    }
  }

  async function onResetAll() {
    setResetting(true)
    try {
      await resetFirestoreCache()
      await deleteAllScores()
      await deleteAllAttemptSummaries()
      clearAllLocalAttempts()
      if (advancedPurge) {
        await deleteAllContent()
      }
      if (advancedUserPurge) {
        await deleteAllUserDocs()
      }
      await resetFirestoreCache()
      await reload()
      setToast({ open: true, msg: 'All analytics cleared' })
    } catch (_) {
      // ignore
    } finally {
      setResetting(false)
    }
  }

  async function openConfirm() {
    setConfirmOpen(true)
    setConfirmLoading(true)
    setConfirmError('')
    try {
      const [scoresN, summariesN] = await Promise.all([getScoresCount(), getAttemptSummaryCount()])
      setConfirmCounts({ scores: scoresN, summaries: summariesN })
    } catch (e) {
      setConfirmError('Failed to load counts. You can still proceed.')
    } finally {
      setConfirmLoading(false)
    }
  }
  return (
    <Box sx={{ 
      minHeight: '100vh',
      // Use transparent so global body background is visible
      bgcolor: 'transparent',
      py: { xs: 3, md: 4 }
    }}>
      <Container maxWidth={false} sx={{ px: { xs: 2, md: 4 } }}>
        <Box sx={{ 
          textAlign: 'center', 
          mb: { xs: 4, md: 6 },
          color: 'text.primary'
        }}>
          <Typography 
            variant="h3" 
            sx={{ 
              fontWeight: 900, 
              mb: 2,
              fontSize: { xs: '2rem', md: '3rem' },
              color: 'text.primary'
            }}
          >
            Admin Overview
          </Typography>
          <Typography 
            variant="h6" 
            sx={{ 
              opacity: 0.9,
              fontWeight: 400,
              maxWidth: 600,
              mx: 'auto',
              textShadow: '0 2px 10px rgba(0,0,0,0.2)'
            }}
          >
            Monitor system performance and user engagement across all departments
          </Typography>
          <Box sx={{ mt: 2 }}>
            <Button variant="outlined" color="error" onClick={openConfirm} disabled={resetting}>
              Reset All Analytics
            </Button>
          </Box>
        </Box>
      
        {/* Top: full-width User Performance */}
        <Paper sx={{ 
          p: 4, 
          mb: 4, 
          borderRadius: 4, 
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 700, 
                color: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                gap: 2
              }}
            >
              User Performance
              <Chip label="Live Data" color="success" size="small" />
            </Typography>
            <Button size="small" variant="outlined" onClick={reload} disabled={loading}>
              {loading ? 'Loading…' : 'Refresh'}
            </Button>
          </Box>
          <Box sx={{ height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perfRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="metric" tick={{ fill: '#666', fontSize: 12 }} />
                <YAxis tick={{ fill: '#666', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.98)',
                    border: '1px solid #e0e0e0',
                    borderRadius: 8,
                    boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
                  }}
                />
                <Bar 
                  dataKey="value" 
                  fill="url(#colorGradient)" 
                  radius={[6, 6, 0, 0]}
                  onClick={handleBarClick}
                />
                <defs>
                  <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#667eea" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="#764ba2" stopOpacity={0.7}/>
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </Box>
          <Divider sx={{ my: 3 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography 
              variant="h6" 
              sx={{ 
                fontWeight: 700, 
                color: 'text.primary'
              }}
            >
              {chartTitle}
            </Typography>
            <TextField select size="small" value={perfMetric} onChange={(e) => setPerfMetric(e.target.value)} sx={{ minWidth: 220 }}>
              <MenuItem value="users_points">Users: Points</MenuItem>
              <MenuItem value="categories_points">Categories: Points</MenuItem>
            </TextField>
          </Box>
          {chartData.length === 0 ? (
            <Typography color="text.secondary">No data yet.</Typography>
          ) : (
            <Box sx={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fill: '#666', fontSize: 12 }} interval={0} angle={-15} height={60} tickMargin={8} />
                  <YAxis tick={{ fill: '#666', fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.98)',
                      border: '1px solid #e0e0e0',
                      borderRadius: 8,
                      boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
                    }}
                  />
                  <Bar dataKey="points" fill="#667eea" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}
        </Paper>
        {/* Active Users dialog */}
        <Dialog open={activeUsersOpen} onClose={() => setActiveUsersOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Active Users (last {activeWindowHours} hour{activeWindowHours === 1 ? '' : 's'})</DialogTitle>
          <DialogContent dividers>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <TextField
                label="Hours to monitor"
                type="number"
                size="small"
                value={activeWindowHours}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  const clamped = Math.max(0.1, Math.min(168, Number.isFinite(v) ? v : 1))
                  setActiveWindowHours(clamped)
                  try { localStorage.setItem('admin_active_window_hours', String(clamped)) } catch {}
                }}
                inputProps={{ min: 0.1, max: 168, step: 0.1 }}
                helperText={`Range: 0.1–168 hours (currently ${activeWindowMins} mins)`}
              />
              <Button variant="outlined" onClick={async () => {
                setActiveUsersLoading(true)
                try {
                  const rows = await getActiveUsers({ sinceMinutes: activeWindowMins })
                  setActiveUsers(rows)
                } catch { setActiveUsers([]) } finally { setActiveUsersLoading(false) }
              }}>Refresh</Button>
            </Box>
            {activeUsersLoading ? (
              <Typography color="text.secondary">Loading…</Typography>
            ) : activeUsers.length === 0 ? (
              <Typography color="text.secondary">No users active in the last {activeWindowMins} minutes.</Typography>
            ) : (
              <List>
                {activeUsers.map((u) => (
                  <ListItem key={u.userEmail}>
                    <ListItemText primary={u.userName || u.userEmail} secondary={u.userEmail} />
                  </ListItem>
                ))}
              </List>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setActiveUsersOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
        {/* Modern confirm dialog for Reset All Analytics */}
        <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <WarningAmberIcon color="warning" />
              Confirm Analytics Reset
            </Box>
          </DialogTitle>
          <DialogContent dividers>
            <Typography sx={{ mb: 1 }}>This action will permanently delete all analytics data:</Typography>
            <List>
              <ListItem><ListItemText primary={`Scores: ${confirmLoading ? '…' : confirmCounts.scores}`} /></ListItem>
              <ListItem><ListItemText primary={`Attempt summaries: ${confirmLoading ? '…' : confirmCounts.summaries}`} /></ListItem>
            </List>
            {confirmError && (
              <Alert severity="warning" variant="outlined">{confirmError}</Alert>
            )}
            <Box sx={{ mt: 2, p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
              <FormControlLabel
                control={<Checkbox checked={advancedPurge} onChange={(e)=>setAdvancedPurge(e.target.checked)} />}
                label={<Typography sx={{ fontWeight: 600 }}>Also delete ALL content (categories, questions, choices, difficulties)</Typography>}
              />
              {advancedPurge && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Type DELETE to confirm permanent removal of all content.
                  </Typography>
                  <TextField
                    value={confirmPhrase}
                    onChange={(e)=>setConfirmPhrase(e.target.value)}
                    placeholder="Type DELETE"
                    size="small"
                    fullWidth
                  />
                </Box>
              )}
            </Box>
            <Box sx={{ mt: 2, p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
              <FormControlLabel
                control={<Checkbox checked={advancedUserPurge} onChange={(e)=>setAdvancedUserPurge(e.target.checked)} />}
                label={<Typography sx={{ fontWeight: 600 }}>Also delete ALL users (user profiles only)</Typography>}
              />
              {advancedUserPurge && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Type DELETE USERS to confirm permanent removal of all user profile documents.
                    This will not delete Firebase Auth accounts.
                  </Typography>
                  <TextField
                    value={confirmUsersPhrase}
                    onChange={(e)=>setConfirmUsersPhrase(e.target.value)}
                    placeholder="Type DELETE USERS"
                    size="small"
                    fullWidth
                  />
                </Box>
              )}
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              This cannot be undone. Consider exporting reports before proceeding.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmOpen(false)} disabled={confirmLoading || resetting}>Cancel</Button>
            <Button 
              onClick={() => { setConfirmOpen(false); onResetAll() }} 
              variant="contained" 
              color="error" 
              disabled={
                confirmLoading ||
                resetting ||
                (advancedPurge && confirmPhrase.trim() !== 'DELETE') ||
                (advancedUserPurge && confirmUsersPhrase.trim() !== 'DELETE USERS')
              }>
              {resetting ? 'Resetting…' : 'Delete All'}
            </Button>
          </DialogActions>
        </Dialog>
        <Snackbar
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          open={toast.open}
          autoHideDuration={2500}
          onClose={() => setToast({ open: false, msg: '' })}
        >
          <Alert onClose={() => setToast({ open: false, msg: '' })} severity="success" variant="filled" sx={{ width: '100%' }}>
            {toast.msg}
          </Alert>
        </Snackbar>

      {/* Bottom: two cards at 48% each with a 4% gap between them on md+, stacked on xs */}
      <Box sx={{ width: '100%', display: { xs: 'block', md: 'flex' }, gap: { xs: 0, md: '4%' } }}>
        {/* Bottom-left: Overall Leaderboard */}
        <Box sx={{ width: { xs: '100%', md: '48%' }, mb: { xs: 2, md: 0 }, display: 'flex' }}>
          <Paper sx={{ p: 3, width: '100%', height: '100%', minHeight: { xs: 360, md: 420 }, borderRadius: 2, boxShadow: 3, display: 'flex', flexDirection: 'column', flex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: 'primary.main' }}>Overall Leaderboard</Typography>
            {loading ? (
              <Typography color="text.secondary">Loading…</Typography>
            ) : (
            <List sx={{ flex: 1 }}>
              {formattedOverall.map((u, i) => (
                <ListItem 
                  key={`${u.rank}-${u.name}`} 
                  sx={{
                    bgcolor: i % 2 === 0 ? 'action.hover' : 'transparent',
                    borderRadius: 1,
                    mb: 0.5
                  }}
                  secondaryAction={
                    <Chip 
                      size="medium" 
                      color={i < 3 ? 'primary' : 'default'} 
                      label={`${u.points} pts`}
                      sx={{ fontWeight: 600 }}
                    />
                  }
                >
                  <ListItemText 
                    primaryTypographyProps={{ 
                      sx: { 
                        fontWeight: i < 3 ? 700 : 500,
                        color: i < 3 ? 'primary.main' : 'text.primary'
                      } 
                    }} 
                    primary={`${u.rank}. ${u.name}`} 
                  />
                </ListItem>
              ))}
            </List>
            )}
          </Paper>
        </Box>

        {/* Bottom-right: By-Category Leaderboards */}
        <Box sx={{ width: { xs: '100%', md: '48%' }, display: 'flex' }}>
          <Paper sx={{ p: 3, width: '100%', height: '100%', minHeight: { xs: 360, md: 420 }, borderRadius: 2, boxShadow: 3, display: 'flex', flexDirection: 'column', flex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: 'primary.main' }}>Leaderboards by Category</Typography>
            {loading ? (
              <Typography color="text.secondary">Loading…</Typography>
            ) : byCat.length === 0 ? (
              <Box sx={{ 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center', 
                justifyContent: 'center', 
                flex: 1,
                minHeight: 200,
                bgcolor: 'background.paper',
                borderRadius: 2,
                border: '1px dashed',
                borderColor: 'divider'
              }}>
                <Typography color="text.secondary" variant="body1" sx={{ mb: 1 }}>No categories available</Typography>
                <Typography color="text.secondary" variant="body2">Add categories in the Manage Content section</Typography>
              </Box>
            ) : (
              <Box sx={{ maxHeight: 400, overflowY: 'auto', pr: 1, flex: 1 }}>
                {byCat.map((group, index) => {
                  const title = group.categoryName || group.categoryId
                  const rows = Array.isArray(group.rows) ? group.rows : []
                  const top = rows[0] ? (rows[0].userName || rows[0].userEmail || 'User') : '—'
                  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + (Number(r.totalPoints) || 0), 0) / rows.length) : 0
                  return (
                  <Box 
                    key={title} 
                    sx={{ 
                      p: 2, 
                      mb: 1, 
                      bgcolor: index % 2 === 0 ? 'action.hover' : 'transparent',
                      borderRadius: 1,
                      '&:hover': {
                        bgcolor: 'action.selected'
                      }
                    }}
                  >
                    <Typography sx={{ fontWeight: 700, color: 'primary.main' }}>{title}</Typography>
                    <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>
                      <Box component="span" sx={{ fontWeight: 500, color: 'text.primary' }}>Top performer:</Box> {top} · 
                      <Box component="span" sx={{ fontWeight: 500, color: 'text.primary' }}> Avg points</Box> {avg}
                    </Typography>
                  </Box>
                  )
                })}
              </Box>
            )}
          </Paper>
        </Box>
      </Box>
      </Container>
    </Box>
  )
}
