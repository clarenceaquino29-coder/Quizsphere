import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardActions from '@mui/material/CardActions'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Avatar from '@mui/material/Avatar'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'

export default function QuizCard({ title, color = '#5c6ac4', onStart }) {
  return (
    <Card 
      sx={{ 
        height: '100%',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        borderRadius: 3,
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        overflow: 'hidden',
        '&:hover': { 
          transform: 'translateY(-4px)',
          boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
          background: 'rgba(255, 255, 255, 1)',
        },
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          background: `linear-gradient(90deg, ${color} 0%, ${color}99 100%)`,
        }
      }}
    >
      <CardContent sx={{ p: 3, pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Avatar 
            sx={{ 
              bgcolor: color,
              width: 48,
              height: 48,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
            }}
          >
            <PlayArrowIcon />
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography 
              variant="h6" 
              sx={{ 
                fontWeight: 700,
                color: 'text.primary',
                mb: 0.5
              }}
            >
              {title}
            </Typography>
            <Typography 
              variant="body2" 
              sx={{ 
                color: 'text.secondary',
                lineHeight: 1.4
              }}
            >
              Test your knowledge with interactive quizzes
            </Typography>
          </Box>
        </Box>
      </CardContent>
      <CardActions sx={{ p: 3, pt: 0 }}>
        <Button 
          onClick={onStart} 
          variant="contained"
          fullWidth
          sx={{
            borderRadius: 2,
            py: 1.5,
            fontWeight: 600,
            textTransform: 'none',
            fontSize: '1rem',
            background: `linear-gradient(45deg, ${color} 30%, ${color}dd 90%)`,
            '&:hover': {
              background: `linear-gradient(45deg, ${color}dd 30%, ${color}bb 90%)`,
              transform: 'translateY(-1px)',
              boxShadow: '0 6px 20px rgba(0,0,0,0.15)'
            }
          }}
        >
          Start Quiz
        </Button>
      </CardActions>
    </Card>
  )
}
