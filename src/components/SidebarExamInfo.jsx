import { useEffect, useMemo, useState } from 'react'
import Paper from '@mui/material/Paper'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Stack from '@mui/material/Stack'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import DeleteIcon from '@mui/icons-material/Delete'
import AddIcon from '@mui/icons-material/Add'
import { getExamTips, setExamTips, getTableOfSpecs, setTableOfSpecs } from '../utils/dataStore'
import { isAdmin } from '../utils/mockAuth'

export default function SidebarExamInfo() {
  const admin = useMemo(() => isAdmin(), [])
  const [tips, setTips] = useState('')
  const [rows, setRows] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setTips(getExamTips())
    setRows(getTableOfSpecs())
  }, [])

  const handleAddRow = () => setRows(prev => [...prev, { topic: '', items: 0, weight: 0 }])
  const handleDeleteRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx))
  const handleRowChange = (idx, key, value) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, [key]: key === 'topic' ? value : Number(value) } : r))
  }

  const handleSave = () => {
    setSaving(true)
    try {
      setExamTips(tips)
      setTableOfSpecs(rows)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Stack spacing={2} sx={{ position: 'sticky', top: 16 }}>
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Exam Tips</Typography>
        {admin ? (
          <>
            <TextField
              value={tips}
              onChange={(e) => setTips(e.target.value)}
              multiline
              minRows={4}
              fullWidth
              placeholder="Write helpful exam tips here..."
            />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
              <Button variant="contained" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </Box>
          </>
        ) : (
          <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>{tips}</Typography>
        )}
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Table of Specifications</Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Topic</TableCell>
                <TableCell align="right">Items</TableCell>
                <TableCell align="right">Weight (%)</TableCell>
                {admin && <TableCell align="right">Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r, idx) => (
                <TableRow key={idx}>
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
                  <TableCell align="right" sx={{ width: 90 }}>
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
            </TableBody>
          </Table>
        </TableContainer>
        {admin && (
          <>
            <Divider sx={{ my: 1 }} />
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Button startIcon={<AddIcon />} onClick={handleAddRow}>Add Row</Button>
              <Button variant="contained" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </Stack>
          </>
        )}
      </Paper>
    </Stack>
  )
}
