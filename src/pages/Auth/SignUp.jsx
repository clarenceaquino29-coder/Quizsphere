import { useState, useMemo, forwardRef } from 'react'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
import Link from '@mui/material/Link'
import InputAdornment from '@mui/material/InputAdornment'
import IconButton from '@mui/material/IconButton'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import { useNavigate, Link as RouterLink } from 'react-router-dom'
import { DEPARTMENTS } from '../../utils/mockAuth'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import Slide from '@mui/material/Slide'
import { signupWithEmail } from '../../services/authService'
import { mapAuthError } from '../../services/authErrorMessages'

export default function SignUp() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [department, setDepartment] = useState(localStorage.getItem('selected_department') || '')
  const [error, setError] = useState('')
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const navigate = useNavigate()
  const TopCenterTransition = forwardRef(function TopCenterTransition(props, ref) {
    return <Slide ref={ref} {...props} direction={props.in ? 'down' : 'up'} />
  })

  const QuizsphereSpinner = ({ inline = false }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{
        fontWeight: 800,
        letterSpacing: '0.06em',
        background: 'linear-gradient(90deg, #5c6ac4, #2cb1bc, #10b981)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        animation: 'qs-pulse 1.2s ease-in-out infinite',
        // Match Login.jsx sizing
        fontSize: inline ? '0.95rem' : (window.innerWidth < 600 ? '1.75rem' : '2rem'),
      }}>Quizsphere</span>
      <style>{`@keyframes qs-pulse{0%{filter: brightness(0.8)}50%{filter: brightness(1.3)}100%{filter: brightness(0.8)}}`}</style>
    </span>
  )

  // Basic email format validation (any domain): something@something.tld
  const emailError = useMemo(() => email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), [email])
  const passwordMismatch = useMemo(() => confirmPassword && password !== confirmPassword, [password, confirmPassword])
  const passwordRules = useMemo(() => ({
    minLen: 8,
    upper: /[A-Z]/,
    lower: /[a-z]/,
    number: /[0-9]/,
    special: /[^A-Za-z0-9]/,
  }), [])
  const passwordErrors = useMemo(() => {
    const errs = []
    if ((password || '').length < passwordRules.minLen) errs.push(`at least ${passwordRules.minLen} characters`)
    if (!passwordRules.upper.test(password || '')) errs.push('an uppercase letter')
    if (!passwordRules.lower.test(password || '')) errs.push('a lowercase letter')
    if (!passwordRules.number.test(password || '')) errs.push('a number')
    if (!passwordRules.special.test(password || '')) errs.push('a special character')
    return errs
  }, [password, passwordRules])
  const passwordWeak = useMemo(() => passwordErrors.length > 0, [passwordErrors])

  const onSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    // Basic required checks
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !department || !password || !confirmPassword) {
      const msg = 'Please fill out all required fields'
      setError(msg)
      setToastMsg(msg)
      setToastOpen(true)
      return
    }
    if (emailError) {
      const msg = 'Please enter a valid email address'
      setError(msg)
      setToastMsg(msg)
      setToastOpen(true)
      return
    }
    if (passwordWeak) {
      const msg = `Password must include ${passwordErrors.join(', ')}`
      setError(msg)
      setToastMsg(msg)
      setToastOpen(true)
      return
    }
    if (password !== confirmPassword) {
      const msg = 'Passwords do not match'
      setError(msg)
      setToastMsg(msg)
      setToastOpen(true)
      return
    }
    setError('')
    setIsSubmitting(true)
    try {
      await signupWithEmail({ firstName, lastName, email, password, department })
      // Redirect to login and show success toast there
      navigate('/auth/login', { state: { signupSuccess: true, msg: 'Registration successful. Please sign in to continue.' } })
    } catch (err) {
      const msg = mapAuthError(err)
      setError(msg)
      setToastMsg(msg)
      setToastOpen(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Paper sx={{ maxWidth: 560, mx: 'auto', p: 4 }} elevation={1}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>Create your account</Typography>
      <Stack component="form" onSubmit={onSubmit} spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField label="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required fullWidth disabled={isSubmitting} />
          <TextField label="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} required fullWidth disabled={isSubmitting} />
        </Stack>
        <TextField label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth error={emailError} helperText={emailError ? 'Please enter a valid email address' : ''} disabled={isSubmitting} />
        <TextField select label="Department" value={department} onChange={(e) => { setDepartment(e.target.value); localStorage.setItem('selected_department', e.target.value) }} required fullWidth disabled={isSubmitting}>
          {DEPARTMENTS.map((d) => (
            <MenuItem key={d.acronym} value={d.name}>{d.name}</MenuItem>
          ))}
        </TextField>
        <TextField 
          label="Password" 
          type={showPassword ? 'text' : 'password'} 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
          required 
          fullWidth 
          disabled={isSubmitting}
          error={passwordWeak && !!password}
          helperText={password && passwordWeak ? `Include ${passwordErrors.join(', ')}` : ''}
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
        <TextField 
          label="Confirm Password" 
          type={showConfirmPassword ? 'text' : 'password'} 
          value={confirmPassword} 
          onChange={(e) => setConfirmPassword(e.target.value)} 
          required 
          fullWidth 
          error={passwordMismatch}
          helperText={passwordMismatch ? 'Passwords do not match' : ''}
          disabled={isSubmitting} 
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowConfirmPassword(v => !v)}
                  edge="end"
                  disabled={isSubmitting}
                >
                  {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
        <Button 
          type="submit" 
          variant="contained" 
          size="large" 
          disabled={isSubmitting}
          sx={(theme) => ({
            // Keep visual color even when disabled
            '&.Mui-disabled': {
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
              opacity: 1,
            },
          })}
        >
          {isSubmitting ? <QuizsphereSpinner inline /> : 'Sign Up'}
        </Button>
        <Stack direction="row" justifyContent="flex-end">
          <Link component={RouterLink} to="/auth/login">Already have an account? Login</Link>
        </Stack>
      </Stack>
      <Snackbar 
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        autoHideDuration={4000}
        open={toastOpen}
        onClose={() => setToastOpen(false)}
        TransitionComponent={TopCenterTransition}
      >
        <Alert onClose={() => setToastOpen(false)} severity="error" variant="filled" sx={{ width: '100%' }}>
          {toastMsg || error}
        </Alert>
      </Snackbar>
      {isSubmitting && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(255,255,255,0.8)',
          backdropFilter: 'blur(2px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1301,
        }}>
          <QuizsphereSpinner />
        </div>
      )}
    </Paper>
  )
}
