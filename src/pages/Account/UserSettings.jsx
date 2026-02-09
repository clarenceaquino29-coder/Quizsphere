import { useEffect, useState } from 'react'
import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Avatar from '@mui/material/Avatar'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import Divider from '@mui/material/Divider'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { updateDisplayNameRemote, requestPasswordResetForCurrent, changePasswordRemote } from '../../services/authService'
import { getUser, isAdmin } from '../../utils/mockAuth'
import { getFaqs, setFaqs } from '../../utils/dataStore'

export default function UserSettings() {
  const [tab, setTab] = useState(0)
  const [admin, setAdmin] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [nameChangedAtMs, setNameChangedAtMs] = useState(0)
  const [oldPw, setOldPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' })
  const [savingName, setSavingName] = useState(false)
  const [faqItems, setFaqItems] = useState([])
  const [faqSaving, setFaqSaving] = useState(false)

  useEffect(() => {
    const u = getUser()
    setFirstName((u?.firstName || '').trim())
    setLastName((u?.lastName || '').trim())
    setEmail(u?.email || '')
    setNameChangedAtMs(Number(u?.nameChangedAtMs || 0))
    // prefer explicit role flag; fallback to isAdmin()
    setAdmin(u?.role === 'admin' ? true : !!isAdmin())
  }, [])

  useEffect(() => {
    // Load FAQs for both admin (edit) and user (read-only)
    try { setFaqItems(getFaqs()) } catch { setFaqItems([]) }
  }, [])

  const onRename = async (e) => {
    e.preventDefault()
    if (savingName) return
    if (!firstName.trim() || !lastName.trim()) {
      setToast({ open: true, msg: 'First and last name are required', severity: 'warning' })
      return
    }
    // Pre-check cooldown using local timestamp
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000
    if (nameChangedAtMs && (nameChangedAtMs + sevenDaysMs > Date.now())) {
      const remaining = (nameChangedAtMs + sevenDaysMs) - Date.now()
      const days = Math.ceil(remaining / (24 * 60 * 60 * 1000))
      setToast({ open: true, msg: `You can change your name again in ${days} day(s).`, severity: 'warning' })
      return
    }
    try {
      setSavingName(true)
      const saved = await updateDisplayNameRemote({ firstName: firstName.trim(), lastName: lastName.trim() })
      setFirstName(saved?.firstName || firstName.trim())
      setLastName(saved?.lastName || lastName.trim())
      if (saved?.nameChangedAtMs) setNameChangedAtMs(Number(saved.nameChangedAtMs))
      setToast({ open: true, msg: 'Name updated', severity: 'success' })
    } catch (err) {
      const msg = (err && err.message) ? err.message : 'Failed to update name'
      setToast({ open: true, msg, severity: 'error' })
    } finally {
      setSavingName(false)
    }
  }

  const onChangePassword = async (e) => {
    e.preventDefault()
    if (!oldPw || !newPw || !confirmPw) {
      setToast({ open: true, msg: 'Fill out all password fields', severity: 'warning' })
      return
    }
    if (newPw.length < 6) {
      setToast({ open: true, msg: 'New password must be at least 6 characters', severity: 'warning' })
      return
    }
    if (newPw !== confirmPw) {
      setToast({ open: true, msg: 'Passwords do not match', severity: 'warning' })
      return
    }
    try {
      await changePasswordRemote(oldPw, newPw)
      setOldPw('')
      setNewPw('')
      setConfirmPw('')
      setToast({ open: true, msg: 'Password updated', severity: 'success' })
    } catch (err) {
      const msg = (err && err.message) ? err.message : 'Failed to change password'
      setToast({ open: true, msg, severity: 'error' })
    }
  }

  const onSendReset = async () => {
    try {
      await requestPasswordResetForCurrent()
      setToast({ open: true, msg: 'Reset email sent (if configured)', severity: 'info' })
    } catch (_) {
      setToast({ open: true, msg: 'Failed to send reset email', severity: 'error' })
    }
  }

  return (
    <Container maxWidth="md">
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile>
          <Tab label="Profile" />
          <Tab label="Security" />
          <Tab label="FAQs" />
        </Tabs>
        <Divider sx={{ my: 2 }} />

        {tab === 0 && (
          <Box component="form" onSubmit={onRename} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Avatar sx={{ width: 56, height: 56 }}>{(firstName[0] || '').toUpperCase()}{(lastName[0] || '').toUpperCase()}</Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>{`${firstName} ${lastName}`.trim() || (email?.split('@')[0] || '')}</Typography>
                <Typography variant="body2" color="text.secondary">{email}</Typography>
              </Box>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="First name" value={firstName} onChange={(e)=>setFirstName(e.target.value)} fullWidth size="small" />
              <TextField label="Last name" value={lastName} onChange={(e)=>setLastName(e.target.value)} fullWidth size="small" />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              You can change your name once every 7 days.
              {nameChangedAtMs ? (() => {
                const next = new Date(nameChangedAtMs + 7*24*60*60*1000)
                if (next.getTime() > Date.now()) {
                  return ` Next change available on ${next.toLocaleDateString()} ${next.toLocaleTimeString()}.`
                }
                return ''
              })() : ''}
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="contained" disabled={savingName || (nameChangedAtMs && (nameChangedAtMs + 7*24*60*60*1000 > Date.now()))}>Save Name</Button>
            </Box>
          </Box>
        )}

        {tab === 1 && (
          <Box component="form" onSubmit={onChangePassword} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Current password" type="password" value={oldPw} onChange={(e)=>setOldPw(e.target.value)} size="small" fullWidth />
            <TextField label="New password" type="password" value={newPw} onChange={(e)=>setNewPw(e.target.value)} size="small" fullWidth />
            <TextField label="Confirm new password" type="password" value={confirmPw} onChange={(e)=>setConfirmPw(e.target.value)} size="small" fullWidth />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
              <Button onClick={onSendReset} variant="outlined">Send reset email</Button>
              <Button type="submit" variant="contained">Change Password</Button>
            </Box>
          </Box>
        )}

        {tab === 2 && (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>Frequently Asked Questions</Typography>
            {admin ? (
              <>
                {/* Admin editor mode inside Profile */}
                {faqItems.length === 0 && (
                  <Typography color="text.secondary" sx={{ mb: 2 }}>No FAQs yet. Add your first item below.</Typography>
                )}
                {faqItems.map((it, idx) => (
                  <Box key={idx} sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover', mb: 1 }}>
                    <TextField
                      label={`Question #${idx + 1}`}
                      fullWidth
                      value={it.q}
                      onChange={(e)=> setFaqItems(prev => prev.map((x,i)=> i===idx? { ...x, q: e.target.value }: x))}
                      size="small"
                    />
                    <TextField
                      label="Answer"
                      fullWidth
                      multiline
                      minRows={3}
                      sx={{ mt: 1 }}
                      value={it.a}
                      onChange={(e)=> setFaqItems(prev => prev.map((x,i)=> i===idx? { ...x, a: e.target.value }: x))}
                    />
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                      <Button color="error" onClick={() => setFaqItems(prev => prev.filter((_, i) => i !== idx))}>Delete</Button>
                    </Box>
                  </Box>
                ))}
                <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                  <Button variant="outlined" onClick={() => setFaqItems(prev => [...prev, { q: '', a: '' }])}>Add FAQ</Button>
                  <Button
                    variant="contained"
                    disabled={faqSaving}
                    onClick={() => {
                      setFaqSaving(true)
                      try {
                        const cleaned = faqItems
                          .map(it => ({ q: String(it.q||'').trim(), a: String(it.a||'').trim() }))
                          .filter(it => it.q || it.a)
                        setFaqs(cleaned)
                        setFaqItems(cleaned)
                        setToast({ open: true, msg: 'FAQs updated', severity: 'success' })
                      } catch (_) {
                        setToast({ open: true, msg: 'Failed to save FAQs', severity: 'error' })
                      } finally {
                        setFaqSaving(false)
                      }
                    }}
                  >Save Changes</Button>
                </Box>
              </>
            ) : (
              // Read-only for non-admin users
              <>
                {faqItems.length === 0 ? (
                  <Typography color="text.secondary">No FAQs yet.</Typography>
                ) : faqItems.map((it, idx) => (
                  <Accordion key={idx}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>{it.q || `Question #${idx+1}`}</AccordionSummary>
                    <AccordionDetails>{it.a || ''}</AccordionDetails>
                  </Accordion>
                ))}
              </>
            )}
          </Box>
        )}
      </Paper>
      <Snackbar open={toast.open} autoHideDuration={2000} onClose={() => setToast(t => ({ ...t, open: false }))} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert onClose={() => setToast(t => ({ ...t, open: false }))} severity={toast.severity} variant="filled" sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Container>
  )
}
