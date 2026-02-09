import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Grid from '@mui/material/Grid'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import { useEffect, useState } from 'react'
import { getScoringSettings, setScoringSettings } from '../../utils/dataStore'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'

export default function ScoringSettings() {
  const [form, setForm] = useState(getScoringSettings())
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ open: false, msg: '' })

  useEffect(() => {
    setForm(getScoringSettings())
  }, [])

  const onChange = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const onSave = () => {
    setSaving(true)
    try {
      const saved = setScoringSettings(form)
      setForm(saved)
    } finally {
      setSaving(false)
      setToast({ open: true, msg: 'Scoring settings saved' })
    }
  }

  return (
    <Container maxWidth="md">
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, mb: 2 }}>Scoring Settings</Typography>
        <Grid container spacing={2}>
          {[
            ['basePoints', 'Base points per correct'],
            ['timeLimitSeconds', 'Time limit (seconds) per question'],
            ['timeBonusFactor', 'Time bonus factor (points per remaining second)'],
            ['streakStart', 'Streak starts after N consecutive correct'],
            ['streakPerCorrect', 'Streak bonus per correct (after start)'],
            ['streakMaxBonus', 'Max streak bonus per question'],
            ['wrongPenalty', 'Penalty for wrong answer'],
            ['perQuestionMax', 'Per-question max points'],
          ].map(([key, label]) => (
            <Grid item xs={12} sm={6} key={key}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5, whiteSpace: 'normal' }}>{label}</Typography>
              <TextField
                value={form[key]}
                onChange={onChange(key)}
                fullWidth
                type="number"
                size="small"
                placeholder={label}
                InputLabelProps={{ shrink: true }}
                sx={{
                  '& .MuiInputLabel-root': { whiteSpace: 'normal', textOverflow: 'unset', overflow: 'visible', maxWidth: '100%' }
                }}
              />
            </Grid>
          ))}
        </Grid>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
          <Button variant="contained" onClick={onSave} disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</Button>
        </Box>
      </Paper>
      <Snackbar open={toast.open} autoHideDuration={2000} onClose={() => setToast(t => ({ ...t, open: false }))} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert onClose={() => setToast(t => ({ ...t, open: false }))} severity="success" variant="filled" sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Container>
  )
}
