import { useState, useEffect, forwardRef } from 'react'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Link from '@mui/material/Link'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import Slide from '@mui/material/Slide'
import InputAdornment from '@mui/material/InputAdornment'
import IconButton from '@mui/material/IconButton'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import { useNavigate, Link as RouterLink, useLocation } from 'react-router-dom'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import { DEPARTMENTS } from '../../utils/mockAuth'
import { getUser } from '../../utils/mockAuth'
import { loginWithEmail } from '../../services/authService'
import { mapAuthError } from '../../services/authErrorMessages'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [toastSeverity, setToastSeverity] = useState('error')
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const selectedDept = typeof window !== 'undefined' ? (localStorage.getItem('selected_department') || '') : ''
  const deptObj = DEPARTMENTS.find(d => d.name === selectedDept)

  // If already signed in, redirect away from login
  useEffect(() => {
    const u = getUser()
    if (u) {
      const dest = u.role === 'admin' ? '/admin' : '/dashboard'
      const from = location.state?.from?.pathname
      navigate(from || dest, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Show success toast after signup
  useEffect(() => {
    if (location.state?.signupSuccess) {
      const msg = location.state?.msg || 'Registration successful. Please sign in.'
      setToastMsg(msg)
      setToastSeverity('success')
      setToastOpen(true)
      // Clear state so it doesn't persist on refresh/back
      navigate(location.pathname, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const TopCenterTransition = forwardRef(function TopCenterTransition(props, ref) {
    // Enter from top to center (down), exit from center to top (up)
    return <Slide ref={ref} {...props} direction={props.in ? 'down' : 'up'} />
  })

  const QuizsphereSpinner = ({ inline = false }) => (
    <Box sx={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 800,
      letterSpacing: '0.06em',
      background: 'linear-gradient(90deg, #5c6ac4, #2cb1bc, #10b981)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      animation: 'qs-pulse 1.2s ease-in-out infinite',
      fontSize: inline ? '0.95rem' : { xs: '1.75rem', sm: '2rem' },
    }}>
      Quizsphere
      <style>{`@keyframes qs-pulse{0%{filter: brightness(0.8)}50%{filter: brightness(1.3)}100%{filter: brightness(0.8)}}`}</style>
    </Box>
  )

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      setIsSubmitting(true)
      await loginWithEmail(email, password)
      const u = getUser()
      const dest = u?.role === 'admin' ? '/admin' : '/dashboard'
      const from = location.state?.from?.pathname
      navigate(from || dest)
    } catch (err) {
      const msg = mapAuthError(err)
      setError(msg)
      setToastMsg(msg)
      setToastOpen(true)
      setIsSubmitting(false)
    }
  }

  return (
    <Paper sx={{ maxWidth: 480, mx: 'auto', p: 4 }} elevation={1}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>Login</Typography>
      <Stack component="form" onSubmit={onSubmit} spacing={2}>
        {(deptObj || selectedDept) && (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, mb: 1 }}>
            <Avatar sx={{ bgcolor: deptObj?.color || 'primary.main', width: 56, height: 56, fontWeight: 700, fontSize: '1rem' }}>
              {(deptObj?.acronym || 'DEPT').slice(0, 3)}
            </Avatar>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, textAlign: 'center' }}>
              {deptObj?.name || selectedDept}
            </Typography>
          </Box>
        )}
        <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth disabled={isSubmitting} />
        <TextField 
          label="Password" 
          type={showPassword ? 'text' : 'password'} 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
          required 
          fullWidth 
          disabled={isSubmitting}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(v => !v)}
                  edge="end"
                  disabled={isSubmitting}
                >
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
        <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>{isSubmitting ? <QuizsphereSpinner inline /> : 'Sign In'}</Button>
        <Stack direction="row" justifyContent="space-between">
          <Link component={RouterLink} to="/auth/forgot">Forgot password?</Link>
          <Link component={RouterLink} to="/auth/signup">Don't have an account? Sign Up</Link>
        </Stack>
      </Stack>
      <Snackbar 
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        autoHideDuration={4000}
        open={toastOpen}
        onClose={() => setToastOpen(false)}
        TransitionComponent={TopCenterTransition}
      >
        <Alert onClose={() => setToastOpen(false)} severity={toastSeverity} variant="filled" sx={{ width: '100%' }}>
          {toastMsg || error}
        </Alert>
      </Snackbar>
      {isSubmitting && (
        <Box sx={{
          position: 'fixed',
          inset: 0,
          bgcolor: 'rgba(255,255,255,0.8)',
          backdropFilter: 'blur(2px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: (theme) => theme.zIndex.modal + 1,
        }}>
          <QuizsphereSpinner />
        </Box>
      )}
    </Paper>
  )
}
