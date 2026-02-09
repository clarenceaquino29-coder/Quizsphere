import { useEffect, useMemo, useState } from 'react'
import Paper from '@mui/material/Paper'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import { getExamTips, setExamTips, getExamTipsMedia, setExamTipsMedia } from '../utils/dataStore'
import { isAdmin } from '../utils/mockAuth'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import SaveIcon from '@mui/icons-material/Save'
import DeleteIcon from '@mui/icons-material/Delete'

export default function ExamTipsPanel() {
  const admin = useMemo(() => isAdmin(), [])
  const [tips, setTipsState] = useState('')
  const [saving, setSaving] = useState(false)
  const [media, setMedia] = useState({ imageData: '', caption: '' })
  const [toast, setToast] = useState({ open: false, msg: '' })
  // Parse tips into structured items: first line = title, subsequent lines = subdescriptions
  const parseTips = (text) => {
    const blocks = String(text || '')
      .split(/\n\s*\n/)
      .map(b => b.split('\n'))
      .filter(arr => arr.some(s => String(s).trim()))
    return blocks.map(lines => {
      const title = String(lines[0] || '').trim()
      const subs = lines.slice(1).map(s => String(s).replace(/^[-•\d)\.\s]*/,'').trim()).filter(Boolean)
      return { title, subs }
    }).filter(x => x.title)
  }
  const [items, setItems] = useState([]) // array of { title, subs: string[] }
  const [newTip, setNewTip] = useState('')

  useEffect(() => {
    setTipsState(getExamTips())
    setMedia(getExamTipsMedia())
  }, [])

  // Keep editable items array in sync when tips text changes
  useEffect(() => {
    setItems(parseTips(tips))
  }, [tips])

  const persistItems = (nextItems, msg) => {
    const normalized = (Array.isArray(nextItems) ? nextItems : [])
      .map(it => {
        const lines = [String(it.title || '').trim(), ...((it.subs || []).map(s => String(s || '').trim()).filter(Boolean))]
        return lines.filter(Boolean).join('\n')
      })
      .filter(Boolean)
      .join('\n\n')
    setExamTips(normalized)
    setTipsState(normalized)
    setItems(nextItems)
    if (msg) setToast({ open: true, msg })
  }

  const handleSave = () => {
    setSaving(true)
    try {
      const normalized = (items || []).map(it => {
        const lines = [String(it.title || '').trim(), ...((it.subs || []).map(s => String(s || '').trim()).filter(Boolean))]
        return lines.filter(Boolean).join('\n')
      }).filter(Boolean).join('\n\n')
      setExamTips(normalized)
      setTipsState(normalized)
      setExamTipsMedia(media)
    } finally {
      setSaving(false)
      setToast({ open: true, msg: 'Tips saved' })
    }
  }

  // Bulk templates removed in favor of per-tip Add/Edit/Delete workflow

  const stepTips = [
    {
      title: 'Review Fisheries Core',
      desc: 'Scan previous questions and your notes on biology, ecology, taxonomy, and key provisions of RA 8550/10654 to refresh high-yield concepts.',
    },
    {
      title: 'Know the Exam Format',
      desc: 'Identify sections that include computations, laws, aquaculture, and post-harvest so you can budget time and prioritize accordingly.',
    },
    {
      title: 'Build a Focused Plan',
      desc: 'Schedule short daily blocks (e.g., Pomodoro). Rotate topics: computations (FCR/SGR), hatchery ranges, resource management, then quick recall.',
    },
    {
      title: 'Organize Quick References',
      desc: 'Prepare formula sheets, water quality ranges, and law keywords. Keep them tidy for fast refresh sessions before practice exams.',
    },
    {
      title: 'Practice Like the Real Exam',
      desc: 'Do timed mock sets, show formulas before computing, and review flagged items last. Track mistakes to guide your next study block.',
    },
  ]

  const fisheriesSections = [
    {
      key: 'bio-laws',
      title: 'Biology & Fisheries Laws',
      accent: 'primary.main',
      points: [
        'Know taxonomy, anatomy, ecology foundations.',
        'RA 8550 (as amended by 10654): scope, prohibited acts, penalties, jurisdiction.',
        'Define municipal vs commercial fishing; gear classifications.'
      ],
    },
    {
      key: 'computations',
      title: 'Core Computations',
      accent: 'secondary.main',
      points: [
        'FCR, SGR, stocking density, survival rate.',
        'Conversions: DO, salinity, ppt-‰, temperature impacts.',
        'Show formula → plug values → compute → unit-check.'
      ],
    },
    {
      key: 'hatchery-postharvest',
      title: 'Hatchery & Post-Harvest',
      accent: 'primary.main',
      points: [
        'Water quality ranges (DO, pH, ammonia, temp).',
        'Ice-to-fish ratios, stunning/bleeding best practices.',
        'HACCP basics and quality grading standards.'
      ],
    },
    {
      key: 'management',
      title: 'Resource Management',
      accent: 'secondary.main',
      points: [
        'MSY/MEY concepts, CPUE analysis.',
        'Closed seasons, gear selectivity, catch documentation.',
        'Stock assessment indicators.'
      ],
    },
    {
      key: 'nav-ocean',
      title: 'Navigation & Oceanography',
      accent: 'primary.main',
      points: [
        'Bearings, tides, currents, monsoons.',
        'EEZ vs municipal waters, basic chart reading.',
        'Safety protocols and signaling.'
      ],
    },
    {
      key: 'strategy',
      title: 'Exam Strategy',
      accent: 'secondary.main',
      points: [
        'Budget time per section; skip-and-flag long items.',
        'Eliminate wrong choices; watch units and keywords.',
        'Sleep well; arrive early; bring allowed tools.'
      ],
    },
  ]

  return (
    <Paper sx={{ 
      p: { xs: 2, md: 3 },
      borderRadius: 3,
      boxShadow: 3,
      background: 'rgba(255,255,255,0.95)'
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>Exam Tips</Typography>
      </Box>
      {admin ? (
        <>
          {/* Add Tip input */}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            <TextField value={newTip} onChange={(e)=>setNewTip(e.target.value)} placeholder="Enter a new tip" size="small" fullWidth />
            <Button variant="contained" onClick={() => {
              const t = String(newTip || '').trim()
              if (!t) return
              const next = [...items, { title: t, subs: [] }]
              persistItems(next, `Tip #${next.length} added`)
              setNewTip('')
            }}>Add Tip</Button>
          </Box>
          {/* Editable list */}
          <Box>
            {items.map((it, i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
                <Box sx={{ width: 28, textAlign: 'right', fontWeight: 800 }}>{i + 1}.</Box>
                <TextField
                  value={it.title}
                  onChange={(e)=>{
                    const v = e.target.value
                    setItems(prev => prev.map((x, idx) => idx === i ? { ...x, title: v } : x))
                  }}
                  fullWidth
                  size="small"
                />
                <IconButton color="primary" size="small" aria-label="Save tip" onClick={()=>{
                  persistItems(items, `Tip #${i+1} updated`)
                }}>
                  <SaveIcon fontSize="small" />
                </IconButton>
                <IconButton color="error" size="small" aria-label="Delete tip" onClick={()=>{
                  const next = items.filter((_, idx)=> idx !== i)
                  persistItems(next, 'Tip deleted')
                }}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
                {/* Sub-descriptions editor */}
                <Box sx={{ width: '100%', pl: { xs: 4, sm: 6 } }}>
                  {(it.subs || []).map((s, si) => (
                    <Box key={si} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Box sx={{ width: 28, textAlign: 'right', color: 'text.secondary' }}>{si + 1}.</Box>
                      <TextField
                        value={s}
                        onChange={(e)=>{
                          const v = e.target.value
                          setItems(prev => prev.map((x, idx) => idx === i ? { ...x, subs: x.subs.map((ss, sj) => sj === si ? v : ss) } : x))
                        }}
                        size="small"
                        fullWidth
                      />
                      <IconButton color="error" size="small" aria-label="Delete sub-item" onClick={()=>{
                        const next = items.map((x, idx) => idx === i ? { ...x, subs: x.subs.filter((_, sj) => sj !== si) } : x)
                        persistItems(next, 'Sub-description deleted')
                      }}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                  <Button size="small" variant="text" onClick={()=>{
                    setItems(prev => prev.map((x, idx) => idx === i ? { ...x, subs: [...(x.subs || []), ''] } : x))
                  }}>Add sub-description</Button>
                </Box>
              </Box>
            ))}
          </Box>
        </>
      ) : (
        <>
          {/* Numbered tips from admin with sky-blue cards */}
          <Box>
            {parseTips(tips).map((it, i) => (
              <Box key={i} sx={{
                display: 'flex',
                gap: 2,
                alignItems: 'flex-start',
                mb: 2,
                p: { xs: 2, md: 2.5 },
                borderRadius: 3,
                boxShadow: 1,
                bgcolor: '#f0fbff',
                border: '1px solid',
                borderColor: '#d6f0ff',
              }}>
                <Box sx={{
                  minWidth: 40,
                  height: 40,
                  borderRadius: '50%',
                  bgcolor: 'primary.main',
                  color: 'common.white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
                }}>{i + 1}</Box>
                <Box sx={{ flex: 1 }}>
                  <Typography color="text.primary" sx={{ fontSize: '0.98rem', fontWeight: 600 }}>{it.title}</Typography>
                  {(it.subs || []).length > 0 && (
                    <Box component="ol" sx={{ pl: 3, mt: 1 }}>
                      {it.subs.map((s, si) => (
                        <li key={si}>
                          <Typography color="text.secondary" sx={{ fontSize: '0.95rem' }}>{s}</Typography>
                        </li>
                      ))}
                    </Box>
                  )}
                </Box>
              </Box>
            ))}
          </Box>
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
