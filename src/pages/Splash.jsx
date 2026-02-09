import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Avatar from '@mui/material/Avatar'
import Grid from '@mui/material/Grid'
import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { getUser } from '../utils/mockAuth'
import { DEPARTMENTS } from '../utils/mockAuth'

export default function Splash() {
  const navigate = useNavigate()

  // If already signed in, skip department selection
  useEffect(() => {
    const u = getUser()
    if (u) {
      const dest = u.role === 'admin' ? '/admin' : '/dashboard'
      navigate(dest, { replace: true })
    }
  }, [navigate])

  const onPick = (dept) => {
    localStorage.setItem('selected_department', dept.name)
    navigate('/auth/login')
  }

  return (
      <Container maxWidth="xl">
        <Box sx={{ 
          textAlign: 'center',
          mb: { xs: 6, md: 8 }
        }}>
          <Typography 
            variant="h2" 
            sx={{ 
              fontWeight: 800, 
              mb: 2,
              fontSize: { xs: '2.5rem', md: '3.5rem' },
              color: 'text.primary',
              textShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            Choose Your Department
          </Typography>
          <Typography 
            variant="h5" 
            sx={{ 
              opacity: 0.9,
              maxWidth: 600,
              mx: 'auto',
              textShadow: '0 2px 10px rgba(0,0,0,0.2)'
            }}
          >
            Select your department to access personalized quizzes and track your progress
          </Typography>
        </Box>
        
        <Grid container spacing={{ xs: 3, md: 4 }} justifyContent="center">
          {DEPARTMENTS.map((dept) => (
            <Grid item xs={12} sm={6} md={4} lg={2.4} key={dept.acronym}>
              <Card 
                sx={{ 
                  height: { xs: 180, md: 200 },
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: 4,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&:hover': { 
                    transform: 'translateY(-8px) scale(1.02)',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
                    background: 'rgba(255, 255, 255, 1)',
                  }
                }}
              >
                <CardActionArea 
                  onClick={() => onPick(dept)} 
                  sx={{ 
                    height: '100%',
                    borderRadius: 4,
                    '&:hover .MuiCardActionArea-focusHighlight': {
                      opacity: 0
                    }
                  }}
                >
                  <CardContent sx={{ 
                    height: '100%', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    gap: 2,
                    p: 3
                  }}>
                    <Avatar 
                      sx={{ 
                        bgcolor: dept.color, 
                        width: { xs: 64, md: 72 }, 
                        height: { xs: 64, md: 72 }, 
                        fontWeight: 900,
                        fontSize: { xs: '1.2rem', md: '1.4rem' },
                        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                        border: '3px solid rgba(255,255,255,0.9)'
                      }}
                    >
                      {dept.acronym}
                    </Avatar>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 700, 
                        textAlign: 'center',
                        color: 'text.primary',
                        fontSize: { xs: '1rem', md: '1.1rem' },
                        lineHeight: 1.3
                      }}
                    >
                      {dept.name}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
  )
}
