import { useEffect, useMemo, useState } from 'react'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Stack from '@mui/material/Stack'
import Divider from '@mui/material/Divider'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import DeleteIcon from '@mui/icons-material/Delete'
import AddIcon from '@mui/icons-material/Add'
import { getTableOfSpecs, setTableOfSpecs } from '../utils/dataStore'
import { isAdmin } from '../utils/mockAuth'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'

export default function TableOfSpecsPanel() {
  const admin = useMemo(() => isAdmin(), [])
  const [rows, setRows] = useState([])
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ open: false, msg: '' })

  useEffect(() => {
    setRows(getTableOfSpecs())
  }, [])

  const handleAddRow = () => setRows(prev => [...prev, { topic: '', items: 0, weight: 0 }])
  const handleDeleteRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx))
  const handleRowChange = (idx, key, value) => {
    setRows(prev => prev.map((r, i) => {
      if (i !== idx) return r
      if (key === 'topic') return { ...r, topic: value }
      if (key === 'items') {
        const n = Math.max(0, Number(value))
        return { ...r, items: n }
      }
      if (key === 'weight') {
        const n = Math.max(0, Math.min(100, Number(value)))
        return { ...r, weight: n }
      }
      return r
    }))
  }

  const handleSave = () => {
    setSaving(true)
    try {
      setTableOfSpecs(rows)
    } finally {
      setSaving(false)
      setToast({ open: true, msg: 'Specs saved' })
    }
  }

  const applyTemplate = (template) => {
    if (template === 'sample5') {
      setRows([
        { topic: 'Foundations & Terminology', items: 10, weight: 20 },
        { topic: 'Concepts & Principles', items: 12, weight: 24 },
        { topic: 'Application & Problem Solving', items: 15, weight: 30 },
        { topic: 'Analysis & Evaluation', items: 8, weight: 16 },
        { topic: 'Synthesis & Creativity', items: 5, weight: 10 },
      ])
    }
    if (template === 'clear') setRows([])
  }

  const totalItems = rows.reduce((s, r) => s + (Number(r.items) || 0), 0)
  const totalWeight = rows.reduce((s, r) => s + (Number(r.weight) || 0), 0)

  return (
    <Paper sx={{ 
      p: { xs: 2, md: 3 },
      borderRadius: 3,
      boxShadow: 3,
      background: 'rgba(255,255,255,0.95)'
    }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1} sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>Table of Specifications</Typography>
        {admin && (
          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Button size="small" variant="outlined" onClick={() => applyTemplate('sample5')}>Use 5-topic template</Button>
            <Button size="small" variant="outlined" color="warning" onClick={() => applyTemplate('clear')}>Clear</Button>
            <Button size="small" variant="contained" onClick={handleSave} disabled={saving || totalWeight > 100}>{saving ? 'Saving...' : 'Save'}</Button>
          </Stack>
        )}
      </Stack>
      <TableContainer sx={{ maxHeight: 480 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Topic</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>Items</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>Weight (%)</TableCell>
              {admin && <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r, idx) => (
              <TableRow key={idx} hover>
                <TableCell sx={{ width: '50%' }}>
                  {admin ? (
                    <TextField
                      value={r.topic}
                      onChange={(e) => handleRowChange(idx, 'topic', e.target.value)}
                      fullWidth
                      size="small"
                    />
                  ) : r.topic}
                </TableCell>
                <TableCell align="right" sx={{ width: 100 }}>
                  {admin ? (
                    <TextField
                      type="number"
                      value={r.items}
                      onChange={(e) => handleRowChange(idx, 'items', e.target.value)}
                      size="small"
                      inputProps={{ min: 0 }}
                    />
                  ) : r.items}
                </TableCell>
                <TableCell align="right" sx={{ width: 120 }}>
                  {admin ? (
                    <TextField
                      type="number"
                      value={r.weight}
                      onChange={(e) => handleRowChange(idx, 'weight', e.target.value)}
                      size="small"
                      inputProps={{ min: 0, max: 100 }}
                      error={Number(r.weight) > 100}
                      helperText={Number(r.weight) > 100 ? 'Max 100%' : ''}
                    />
                  ) : r.weight}
                </TableCell>
                {admin && (
                  <TableCell align="right" sx={{ width: 60 }}>
                    <IconButton size="small" color="error" onClick={() => handleDeleteRow(idx)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {rows.length > 0 && (
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Totals</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>{totalItems}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>{totalWeight}%</TableCell>
                {admin && <TableCell />}
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {admin && (
        <>
          <Divider sx={{ my: 2 }} />
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Button startIcon={<AddIcon />} onClick={handleAddRow}>Add Row</Button>
            <Typography variant="body2" color={totalWeight === 100 ? 'success.main' : (totalWeight > 100 ? 'error.main' : 'text.secondary')}>
              Total weight: {totalWeight}% {totalWeight !== 100 && '(target 100%)'}
            </Typography>
          </Stack>
        </>
      )}
      <Snackbar open={toast.open} autoHideDuration={2000} onClose={() => setToast(t => ({ ...t, open: false }))} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert onClose={() => setToast(t => ({ ...t, open: false }))} severity="success" variant="filled" sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Paper>
  )
}
