import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { useNavigate } from 'react-router-dom'
import { isAdmin } from '../../utils/mockAuth'
import FAQPanel from '../../components/FAQPanel'

export default function FAQPage() {
  const navigate = useNavigate()
  const admin = isAdmin()
  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 900 }}>FAQs</Typography>
        {admin && (
          <Button size="small" variant="outlined" onClick={() => navigate('/admin/faq')}>Edit FAQs</Button>
        )}
      </Stack>
      <FAQPanel />
    </Box>
  )
}
