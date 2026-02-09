import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import QuizCard from '../../components/QuizCard'
import Paper from '@mui/material/Paper'
import Container from '@mui/material/Container'
import Chip from '@mui/material/Chip'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUser } from '../../utils/mockAuth'
import { listAllCategories, listCategoriesByDepartment } from '../../services/contentService'

export default function UserDashboard() {
  const [categories, setCategories] = useState([])
  const [selectedDept, setSelectedDept] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const d = localStorage.getItem('selected_department') || ''
    if (d) {
      setSelectedDept(d)
    } else {
      const u = getUser()
      if (u?.department) {
        setSelectedDept(u.department)
        localStorage.setItem('selected_department', u.department)
      }
    }
  }, [])
  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      try {
        const rows = selectedDept
          ? await listCategoriesByDepartment(selectedDept)
          : await listAllCategories()
        if (alive) setCategories(rows)
      } catch (_) {
        if (alive) setCategories([])
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [selectedDept])
  const startQuiz = (cat) => {
    navigate(`/play/${cat.id}`)
  }

  const filtered = useMemo(() => categories, [categories])

  return (
    <Container maxWidth="xl">
          <Box sx={{ 
            mb: { xs: 4, md: 6 }
          }}>
            <Typography 
              variant="h3" 
              sx={{ 
                fontWeight: 900,
                fontSize: { xs: '2rem', md: '3rem' }
              }}
            >
            </Typography>
            <Typography 
              variant="h6" 
              sx={{ 
                color: 'text.secondary',
                fontWeight: 400,
                maxWidth: 600,
                mx: 'auto'
              }}
            >
              Choose from available quiz categories to test your knowledge and track your progress
            </Typography>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography 
                variant="h5" 
                sx={{ 
                  fontWeight: 700, 
                  color: 'text.primary'
                }}
              >
                Quiz Categories
              </Typography>
              <Chip 
                label={`${filtered.length} Available`} 
                color="primary" 
                variant="outlined"
                sx={{ fontWeight: 600 }}
              />
            </Box>
          </Box>

          {loading ? (
            <Paper 
              sx={{ 
                p: { xs: 4, md: 6 },
                textAlign: 'center',
                background: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(10px)',
                borderRadius: 4,
                border: '1px solid rgba(255, 255, 255, 0.2)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
              }}
            >
              <Typography color="text.secondary">Loading categories…</Typography>
            </Paper>
          ) : filtered.length === 0 ? (
            <Paper 
              sx={{ 
                p: { xs: 4, md: 6 },
                textAlign: 'center',
                background: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(10px)',
                borderRadius: 4,
                border: '1px solid rgba(255, 255, 255, 0.2)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
              }}
            >
              <Typography 
                variant="h6" 
                sx={{ 
                  color: 'text.secondary',
                  mb: 1,
                  fontWeight: 600
                }}
              >
                No Categories Available
              </Typography>
              <Typography color="text.secondary">
                Please check back later — the admin hasn't added any categories or questions yet.
              </Typography>
            </Paper>
          ) : (
            <Grid container spacing={{ xs: 3, md: 4 }} justifyContent="center">
              {filtered.map((c) => (
                <Grid key={c.id} item xs={12} sm={6} lg={4}>
                  <QuizCard title={c.name} color={c.color} onStart={() => startQuiz(c)} />
                </Grid>
              ))}
            </Grid>
          )}
    </Container>
  )
}
