import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import { getOverallLeaderboard, getLeaderboardByCategory } from '../services/scoresService'
import { getUser } from '../utils/mockAuth'
import { useEffect, useState } from 'react'

export default function Leaderboards() {
  const user = getUser()
  const [fullOverall, setFullOverall] = useState([])
  const [byCat, setByCat] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      try {
        const [overall, byCategory] = await Promise.all([
          getOverallLeaderboard(),
          getLeaderboardByCategory(),
        ])
        if (!alive) return
        setFullOverall(overall)
        setByCat(byCategory)
      } catch (_) {
        if (alive) {
          setFullOverall([])
          setByCat([])
        }
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [])

  const overall = fullOverall.slice(0, 10)
  const myOverallRank = user ? fullOverall.findIndex(r => r.userEmail === user.email) : -1
  const myOverallRow = myOverallRank >= 0 ? fullOverall[myOverallRank] : null

  return (
    <Container maxWidth="lg">
      <Box sx={{ textAlign: 'center', mb: { xs: 3, md: 4 } }}>
        <Typography variant="h3" sx={{ fontWeight: 900, fontSize: { xs: '2rem', md: '2.5rem' } }}>Leaderboards</Typography>
        <Typography color="text.secondary">Overall and category leaderboards based on your quiz performance</Typography>
      </Box>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems="stretch">
        <Paper sx={{ p: 3, flex: 1, borderRadius: 3, boxShadow: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Overall</Typography>
          {loading ? (
            <Typography color="text.secondary">Loading…</Typography>
          ) : overall.length === 0 ? (
            <Typography color="text.secondary">No scores yet.</Typography>
          ) : (
            <List>
              {overall.map((row, i) => (
                <ListItem key={row.userEmail} secondaryAction={<Chip label={`${row.totalPoints} pts`} color={i < 3 ? 'primary' : 'default'} />}> 
                  <ListItemText primary={`${i + 1}. ${row.userName || row.userEmail}`} />
                </ListItem>
              ))}
              {user && myOverallRank >= 10 && myOverallRow && (
                <>
                  <Divider sx={{ my: 1 }} />
                  <ListItem secondaryAction={<Chip label={`${myOverallRow.totalPoints} pts`} color="secondary" />}> 
                    <ListItemText primary={`${myOverallRank + 1}. ${myOverallRow.userName || myOverallRow.userEmail} (You)`} />
                  </ListItem>
                </>
              )}
            </List>
          )}
        </Paper>

        <Paper sx={{ p: 3, flex: 1, borderRadius: 3, boxShadow: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>By Category</Typography>
          {loading ? (
            <Typography color="text.secondary">Loading…</Typography>
          ) : byCat.length === 0 ? (
            <Typography color="text.secondary">No category scores yet.</Typography>
          ) : (
            <Stack spacing={2}>
              {byCat.map((group) => (
                <Box key={group.categoryId}>
                  <Typography sx={{ fontWeight: 700, mb: 1 }}>{group.categoryName || group.categoryId}</Typography>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                    <List dense>
                      {group.rows.slice(0, 5).map((r, i) => (
                        <ListItem key={r.userEmail} secondaryAction={<Chip size="small" label={`${r.totalPoints} pts`} color={i < 3 ? 'primary' : 'default'} />}> 
                          <ListItemText primary={`${i + 1}. ${r.userName || r.userEmail}`} />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                </Box>
              ))}
            </Stack>
          )}
        </Paper>
      </Stack>
    </Container>
  )
}
