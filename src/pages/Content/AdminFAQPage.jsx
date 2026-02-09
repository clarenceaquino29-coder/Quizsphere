import { useEffect, useState } from 'react'
import Paper from '@mui/material/Paper'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import DeleteIcon from '@mui/icons-material/Delete'
import AddIcon from '@mui/icons-material/Add'
import Divider from '@mui/material/Divider'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import { getFaqs, setFaqs } from '../../utils/dataStore'

export default function AdminFAQPage() {
  const [items, setItems] = useState([])
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' })

  useEffect(() => {
    try {
      setItems(getFaqs())
    } catch {
      setItems([])
    }
  }, [])

  const onAdd = () => {
    setItems(prev => [...prev, { q: '', a: '' }])
  }

  const onDelete = (idx) => {
    setItems(prev => prev.filter((_, i) => i !== idx))
  }

  const onChange = (idx, key, value) => {
    setItems(prev => prev.map((it, i) => i === idx ? { ...it, [key]: value } : it))
  }

  const onSave = async () => {
    setSaving(true)
    try {
      // Trim items and drop fully empty rows
      const cleaned = items
        .map(it => ({ q: String(it.q || '').trim(), a: String(it.a || '').trim() }))
        .filter(it => it.q || it.a)
      setFaqs(cleaned)
      setItems(cleaned)
      setToast({ open: true, msg: 'FAQs updated', severity: 'success' })
    } catch (e) {
      setToast({ open: true, msg: 'Failed to save FAQs', severity: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 900, mb: 2 }}>Manage FAQs</Typography>
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Edit the list of frequently asked questions shown to users. Changes are saved locally and reflected instantly for users.
        </Typography>
        <Stack spacing={2}>
          {items.length === 0 && (
            <Typography color="text.secondary">No FAQs yet. Click Add to create your first item.</Typography>
          )}
          {items.map((it, idx) => (
            <Box key={idx} sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'stretch', md: 'flex-start' }}>
                <TextField
                  label={`Question #${idx + 1}`}
                  fullWidth
                  value={it.q}
                  onChange={(e) => onChange(idx, 'q', e.target.value)}
                />
                <IconButton color="error" aria-label="delete" onClick={() => onDelete(idx)}>
                  <DeleteIcon />
                </IconButton>
              </Stack>
              <TextField
                label="Answer"
                fullWidth
                multiline
                minRows={3}
                sx={{ mt: 1 }}
                value={it.a}
                onChange={(e) => onChange(idx, 'a', e.target.value)}
              />
            </Box>
          ))}
          <Divider />
          <Stack direction="row" spacing={1}>
            <Button startIcon={<AddIcon />} variant="outlined" onClick={onAdd}>Add FAQ</Button>
            <Button variant="contained" onClick={onSave} disabled={saving}>Save Changes</Button>
          </Stack>
        </Stack>
      </Paper>
      <Snackbar open={toast.open} autoHideDuration={2500} onClose={() => setToast({ ...toast, open: false })}>
        <Alert onClose={() => setToast({ ...toast, open: false })} severity={toast.severity} sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  )
}
