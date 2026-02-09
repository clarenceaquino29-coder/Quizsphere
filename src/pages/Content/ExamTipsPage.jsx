import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ExamTipsPanel from '../../components/ExamTipsPanel'

export default function ExamTipsPage() {
  return (
    <Box>
      <Typography variant="h3" sx={{ fontWeight: 900, mb: 3, fontSize: { xs: '2rem', md: '2.5rem' } }}>
        Exam Tips
      </Typography>
      <ExamTipsPanel />
    </Box>
  )
}
