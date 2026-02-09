import { useState, forwardRef } from 'react'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Link from '@mui/material/Link'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import Slide from '@mui/material/Slide'
import { Link as RouterLink } from 'react-router-dom'
import { requestPasswordReset } from '../../services/authService'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [toastSeverity, setToastSeverity] = useState('success')

  const TopCenterTransition = forwardRef(function TopCenterTransition(props, ref) {
    return <Slide ref={ref} {...props} direction={props.in ? 'down' : 'up'} />
  })

  const onSubmit = async (e) => {
    e.preventDefault()
    try {
      await requestPasswordReset(email)
      setToastSeverity('success')
      setToastMsg('If an account exists for this email, a reset link has been sent.')
      setToastOpen(true)
    } catch (err) {
      setToastSeverity('error')
      setToastMsg('Unable to send reset link. Please check the email and try again.')
      setToastOpen(true)
    }
  }

  return (
    <Paper sx={{ maxWidth: 480, mx: 'auto', p: 4 }} elevation={1}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>Reset your password</Typography>
      <Stack component="form" onSubmit={onSubmit} spacing={2}>
        <TextField 
          label="Email" 
          type="email" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required 
          fullWidth 
        />
        <Button type="submit" variant="contained" size="large">Send reset link</Button>
        <Link component={RouterLink} to="/auth/login">Back to Login</Link>
      </Stack>
      <Snackbar 
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        autoHideDuration={4000}
        open={toastOpen}
        onClose={() => setToastOpen(false)}
        TransitionComponent={TopCenterTransition}
      >
        <Alert onClose={() => setToastOpen(false)} severity={toastSeverity} variant="filled" sx={{ width: '100%' }}>
          {toastMsg}
        </Alert>
      </Snackbar>
    </Paper>
  )
}
