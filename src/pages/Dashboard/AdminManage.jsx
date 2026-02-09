import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import Chip from '@mui/material/Chip'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Grid from '@mui/material/Grid'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Radio from '@mui/material/Radio'
// removed unused RadioGroup/FormControlLabel
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Container from '@mui/material/Container'
// removed difficulty selection checkboxes; difficulties are auto-created on category add
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import SaveIcon from '@mui/icons-material/Save'
import CloseIcon from '@mui/icons-material/Close'
import LaunchIcon from '@mui/icons-material/Launch'
import { useEffect, useMemo, useState } from 'react'
import { DEPARTMENTS, getUser, isAdmin } from '../../utils/mockAuth'
import {
  listCategoriesByDepartment,
  addCategoryFs,
  updateCategoryFs,
  deleteCategoryFs,
  listQuestionsByCategory,
  addQuestionFs,
  updateQuestionFs,
  deleteQuestionFs,
  listDifficultiesByCategory,
} from '../../services/contentService'
import { deleteScoresByCategory, deleteAttemptSummariesByCategory } from '../../services/scoresService'
import { resetFirestoreCache, clearLocalAttemptsForCategory } from '../../services/maintenanceService'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import { getTableOfSpecs, setTableOfSpecs } from '../../utils/dataStore'

export default function AdminManage() {
  const user = getUser()
  const adminDefaultDept = 'College of Fisheries'
  const [department, setDepartment] = useState(() => {
    if (user && user.role === 'admin') return user.department || adminDefaultDept
    return ''
  })
  const [cats, setCats] = useState([])
  const [newCatName, setNewCatName] = useState('')
  const [newCatColor, setNewCatColor] = useState('#5c6ac4')
  // difficulties are auto-created on category add (easy, average, difficult)

  const [activeCatId, setActiveCatId] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [choices, setChoices] = useState(['', '', '', ''])
  const [choiceExplanations, setChoiceExplanations] = useState(['', '', '', ''])
  const [choiceImageUrls, setChoiceImageUrls] = useState(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  // Removed overall explanation and reference; using per-choice explanations only
  const [questionType, setQuestionType] = useState('mcq') // 'mcq' | 'tf' | 'enum'
  const [enumAnswersText, setEnumAnswersText] = useState('') // one per line
  const [tfChoiceExplanations, setTfChoiceExplanations] = useState(['', ''])
  const [tfChoiceImageUrls, setTfChoiceImageUrls] = useState(['', ''])

  const [editingCatId, setEditingCatId] = useState('')
  const [editingCatName, setEditingCatName] = useState('')
  const [editingCatColor, setEditingCatColor] = useState('#5c6ac4')

  const [editingQId, setEditingQId] = useState('')
  const [editingQText, setEditingQText] = useState('')
  const [editingQChoices, setEditingQChoices] = useState(['', '', '', ''])
  const [editingQChoiceExplanations, setEditingQChoiceExplanations] = useState(['', '', '', ''])
  const [editingQChoiceImageUrls, setEditingQChoiceImageUrls] = useState(['', '', '', ''])
  const [editingQCorrectIndex, setEditingQCorrectIndex] = useState(0)
  // Removed overall/edit explanation and reference fields
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' })
  const [difficulties, setDifficulties] = useState([])
  const [selectedDifficulty, setSelectedDifficulty] = useState('')

  // Load categories when department changes
  useEffect(() => {
    let alive = true
    async function loadCats() {
      if (!department) { setCats([]); return }
      try {
        const rows = await listCategoriesByDepartment(department)
        if (alive) setCats(rows)
      } catch (_) {
        if (alive) setCats([])
      }
    }
    loadCats()
    return () => { alive = false }
  }, [department])

  const catsByDept = useMemo(() => cats, [cats])
  const [activeQuestions, setActiveQuestions] = useState([])
  // Load questions when active category changes
  useEffect(() => {
    let alive = true
    async function loadQs() {
      if (!activeCatId) { setActiveQuestions([]); return }
      try {
        const raw = await listQuestionsByCategory(activeCatId)
        const normalized = raw.map((q, idx) => {
          const type = q.type === 'tf' || q.type === 'enum' || q.type === 'mcq' ? q.type : 'mcq'
          const choices = Array.isArray(q.choices) ? q.choices : (type === 'tf' ? ['True','False'] : [])
          const correctIndex = Number.isInteger(q.correctIndex) ? q.correctIndex : 0
          const correctAnswers = Array.isArray(q.correctAnswers) ? q.correctAnswers : []
          const safeId = q.id || `${q.categoryId || 'cat'}-${idx}`
          return {
            id: safeId,
            categoryId: q.categoryId,
            text: q.text || '',
            type,
            choices,
            correctIndex: Math.min(Math.max(correctIndex, 0), Math.max(0, choices.length - 1)),
            correctAnswers,
            explanation: q.explanation || '',
            choiceExplanations: Array.isArray(q.choiceExplanations) ? q.choiceExplanations : [],
            choiceImageUrls: Array.isArray(q.choiceImageUrls) ? q.choiceImageUrls : [],
            difficulty: q.difficulty || ''
          }
        })
        if (alive) setActiveQuestions(normalized)
      } catch (_) {
        if (alive) setActiveQuestions([])
      }
    }
    async function loadDiffs() {
      if (!activeCatId) { setDifficulties([]); setSelectedDifficulty(''); return }
      try {
        const rows = await listDifficultiesByCategory(activeCatId)
        if (alive) setDifficulties(rows)
      } catch (_) {
        if (alive) setDifficulties([])
      }
    }
    loadQs()
    loadDiffs()
    return () => { alive = false }
  }, [activeCatId])

  const onAddCategory = async (e) => {
    e.preventDefault()
    if (!department || !newCatName.trim()) return
    const created = await addCategoryFs({ name: newCatName.trim(), color: newCatColor, department, difficulties: ['easy','average','difficult'] })
    // Ensure Specs contains a row for this category
    try {
      const rows = getTableOfSpecs()
      const exists = rows.some(r => (r.topic || '').toLowerCase() === newCatName.trim().toLowerCase())
      if (!exists) {
        setTableOfSpecs([...rows, { topic: newCatName.trim(), items: 0, weight: 0 }])
      }
    } catch (_) {}
    const rows = await listCategoriesByDepartment(department)
    setCats(rows)
    setNewCatName('')
    setToast({ open: true, msg: 'Category created' })
  }

  const onStartEditCat = (c) => {
    setEditingCatId(c.id)
    setEditingCatName(c.name)
    setEditingCatColor(c.color)
  }

  const onCancelEditCat = () => {
    setEditingCatId('')
    setEditingCatName('')
    setEditingCatColor('#5c6ac4')
  }

  const onSaveEditCat = async () => {
    if (!editingCatId || !editingCatName.trim()) return
    await updateCategoryFs(editingCatId, { name: editingCatName.trim(), color: editingCatColor })
    const rows = await listCategoriesByDepartment(department)
    setCats(rows)
    onCancelEditCat()
  }

  const onDeleteCat = async (id) => {
    // eslint-disable-next-line no-restricted-globals
    if (!confirm('Delete this category and its questions? This will also reset all user progress for this category.')) return
    if (activeCatId === id) setActiveCatId('')
    // Optional: clear cache before heavy deletes
    await resetFirestoreCache()
    // Delete progress: scores and attempt summaries for this category
    await deleteScoresByCategory(id)
    await deleteAttemptSummariesByCategory(id)
    // Then delete category and questions
    await deleteCategoryFs(id)
    // Optional: clear cache after
    await resetFirestoreCache()
    // Clear local cached attempts for this category so Progress reflects immediately
    clearLocalAttemptsForCategory(id)
    const rows = await listCategoriesByDepartment(department)
    setCats(rows)
    setToast({ open: true, msg: 'Category deleted' })
  }

  const onAddQuestion = async (e) => {
    e.preventDefault()
    if (!activeCatId || !questionText.trim() || !selectedDifficulty) return
    try {
      if (questionType === 'mcq') {
        const withIdx = choices.map((c,i)=>({ c: c.trim(), i }))
        const filtered = withIdx.filter(x => x.c !== '')
        const normChoices = filtered.map(x => x.c)
        const normChoiceExps = filtered.map(x => (choiceExplanations[x.i] || '').trim())
        const normChoiceImgs = filtered.map(x => (choiceImageUrls[x.i] || '').trim())
        if (normChoices.length < 2) { setToast({ open: true, msg: 'Provide at least 2 choices', severity: 'warning' }); return }
        if (normChoiceExps.some(exp => !exp)) { setToast({ open: true, msg: 'Provide an explanation for each choice', severity: 'warning' }); return }
        await addQuestionFs({ 
          categoryId: activeCatId, 
          text: questionText.trim(), 
          type: 'mcq',
          choices: normChoices,
          correctIndex: Math.min(Math.max(correctIndex, 0), Math.max(0, normChoices.length - 1)),
          difficulty: selectedDifficulty,
          choiceExplanations: normChoiceExps,
          choiceImageUrls: normChoiceImgs,
        })
      } else if (questionType === 'tf') {
        if (!(tfChoiceExplanations[0] || '').trim() || !(tfChoiceExplanations[1] || '').trim()) { setToast({ open: true, msg: 'Provide explanations for True and False', severity: 'warning' }); return }
        await addQuestionFs({
          categoryId: activeCatId,
          text: questionText.trim(),
          type: 'tf',
          choices: ['True', 'False'],
          correctIndex: correctIndex === 0 || correctIndex === 1 ? correctIndex : 0,
          difficulty: selectedDifficulty,
          choiceExplanations: [
            (tfChoiceExplanations[0] || '').trim(),
            (tfChoiceExplanations[1] || '').trim(),
          ],
          choiceImageUrls: [
            (tfChoiceImageUrls[0] || '').trim(),
            (tfChoiceImageUrls[1] || '').trim(),
          ],
        })
      } else {
        const answers = enumAnswersText
          .split('\n')
          .map(a => a.trim())
          .filter(Boolean)
        if (answers.length === 0) return
        await addQuestionFs({
          categoryId: activeCatId,
          text: questionText.trim(),
          type: 'enum',
          correctAnswers: answers,
          difficulty: selectedDifficulty,
        })
      }
      // Increment Specs items count for the active category's row (by category name)
      try {
        const cat = catsByDept.find(c => c.id === activeCatId)
        if (cat && cat.name) {
          const rows = getTableOfSpecs()
          const idx = rows.findIndex(r => (r.topic || '').toLowerCase() === String(cat.name).toLowerCase())
          if (idx >= 0) {
            const next = rows.map((r,i) => i===idx ? { ...r, items: Number(r.items||0) + 1 } : r)
            setTableOfSpecs(next)
          } else {
            setTableOfSpecs([...rows, { topic: cat.name, items: 1, weight: 0 }])
          }
        }
      } catch (_) {}
      // refresh questions and normalize like initial load
      const fresh = await listQuestionsByCategory(activeCatId)
      const normalized = fresh.map((q, idx) => {
        const type = q.type === 'tf' || q.type === 'enum' || q.type === 'mcq' ? q.type : 'mcq'
        const choices = Array.isArray(q.choices) ? q.choices : (type === 'tf' ? ['True','False'] : [])
        const cIdx = Number.isInteger(q.correctIndex) ? q.correctIndex : 0
        const correctAnswers = Array.isArray(q.correctAnswers) ? q.correctAnswers : []
        const safeId = q.id || `${q.categoryId || 'cat'}-${idx}`
        return {
          id: safeId,
          categoryId: q.categoryId,
          text: q.text || '',
          type,
          choices,
          correctIndex: Math.min(Math.max(cIdx, 0), Math.max(0, choices.length - 1)),
          correctAnswers,
          explanation: q.explanation || '',
          choiceExplanations: Array.isArray(q.choiceExplanations) ? q.choiceExplanations : [],
          choiceImageUrls: Array.isArray(q.choiceImageUrls) ? q.choiceImageUrls : [],
          difficulty: q.difficulty || ''
        }
      })
      setActiveQuestions(normalized)
      // reset form
      setQuestionText('')
      setChoices(['', '', '', ''])
      setChoiceExplanations(['', '', '', ''])
      setChoiceImageUrls(['', '', '', ''])
      setCorrectIndex(0)
      setQuestionType('mcq')
      setEnumAnswersText('')
      setSelectedDifficulty('')
      setTfChoiceExplanations(['', ''])
      setTfChoiceImageUrls(['', ''])
      setToast({ open: true, msg: 'Question added', severity: 'success' })
    } catch (err) {
      setToast({ open: true, msg: `Failed to add question: ${err?.message || 'Unknown error'}`, severity: 'error' })
    }
  }

  const onStartEditQ = (q) => {
    setEditingQId(q.id)
    setEditingQText(q.text)
    setEditingQChoices(Array.isArray(q.choices) && q.choices.length ? q.choices : ['', '', '', ''])
    setEditingQChoiceExplanations(Array.isArray(q.choiceExplanations) && q.choiceExplanations.length ? q.choiceExplanations : ['', '', '', ''])
    setEditingQChoiceImageUrls(Array.isArray(q.choiceImageUrls) && q.choiceImageUrls.length ? q.choiceImageUrls : ['', '', '', ''])
    setEditingQCorrectIndex(Number.isInteger(q.correctIndex) ? q.correctIndex : 0)
    
  }

  const onCancelEditQ = () => {
    setEditingQId('')
    setEditingQText('')
    setEditingQChoices(['', '', '', ''])
    setEditingQCorrectIndex(0)
    setEditingQChoiceImageUrls(['', '', '', ''])
    
  }

  const onSaveEditQ = async () => {
    if (!editingQId || !editingQText.trim()) return
    const withIdx = editingQChoices.map((c,i)=>({ c: (c || '').trim(), i }))
    const filtered = withIdx.filter(x => x.c !== '')
    const normalized = filtered.map(x => x.c)
    const normalizedExps = filtered.map(x => (editingQChoiceExplanations[x.i] || '').trim())
    const normalizedImgs = filtered.map(x => (editingQChoiceImageUrls[x.i] || '').trim())
    const safeIndex = Number.isInteger(editingQCorrectIndex) ? editingQCorrectIndex : 0
    if (normalized.length < 2) { setToast({ open: true, msg: 'Provide at least 2 choices', severity: 'warning' }); return }
    if (normalizedExps.some(exp => !exp)) { setToast({ open: true, msg: 'Provide an explanation for each choice', severity: 'warning' }); return }
    await updateQuestionFs(activeCatId, editingQId, { 
      text: editingQText.trim(),
      choices: normalized,
      correctIndex: Math.min(Math.max(safeIndex, 0), Math.max(0, normalized.length - 1)),
      choiceExplanations: normalizedExps,
      choiceImageUrls: normalizedImgs,
    })
    const fresh = await listQuestionsByCategory(activeCatId)
    setActiveQuestions(fresh)
    onCancelEditQ()
    setToast({ open: true, msg: 'Question updated', severity: 'info' })
  }

  const onDeleteQ = async (id) => {
    // eslint-disable-next-line no-restricted-globals
    if (!confirm('Delete this question?')) return
    await deleteQuestionFs(activeCatId, id)
    const fresh = await listQuestionsByCategory(activeCatId)
    setActiveQuestions(fresh)
    setToast({ open: true, msg: 'Question deleted', severity: 'error' })
  }

  return (
    <>
    <Container maxWidth="xl">
        <Box sx={{ 
          textAlign: 'center', 
          mb: { xs: 4, md: 6 }
        }}>
          <Typography 
            variant="h3" 
            sx={{ 
              fontWeight: 800, 
              mb: 2,
              fontSize: { xs: '2rem', md: '3rem' },
              color: 'text.primary',
              textShadow: '0 1px 2px rgba(0,0,0,0.1)'
            }}
          >
            Manage Content
          </Typography>
          <Typography 
            variant="h6" 
            sx={{ 
              opacity: 0.9,
              fontWeight: 400,
              maxWidth: 600,
              mx: 'auto',
              textShadow: '0 2px 10px rgba(0,0,0,0.2)'
            }}
          >
            Create and organize departments, categories, and quiz questions
          </Typography>
        </Box>

        <Grid container spacing={3} justifyContent="center" alignItems="stretch">
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Paper sx={{ 
              p: 3, 
              display: 'flex', 
              flexDirection: 'column', 
              gap: 3, 
              height: '100%',
              flex: 1,
              borderRadius: 2,
              boxShadow: 3
            }}>
              <Typography variant="h5" sx={{ 
                fontWeight: 700, 
                color: 'primary.main',
                pb: 1,
                borderBottom: '1px solid',
                borderColor: 'divider'
              }}>Department & Categories</Typography>

            <TextField select label="Department" value={department} onChange={(e) => { setDepartment(e.target.value); setActiveCatId('') }} fullWidth disabled={isAdmin()}>
              <MenuItem value="" disabled>Select a department</MenuItem>
              {DEPARTMENTS.map((d) => (
                <MenuItem key={d.acronym} value={d.name}>{d.name}</MenuItem>
              ))}
            </TextField>

            <Box component="form" onSubmit={onAddCategory} sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
              <TextField 
                label="New Category" 
                value={newCatName} 
                onChange={(e) => setNewCatName(e.target.value)} 
                fullWidth 
                required 
                disabled={!department} 
                size="small"
              />
              <Box sx={{ display: 'flex', gap: 1, width: { xs: '100%', sm: 'auto' }, flexWrap: 'wrap' }}>
                <TextField 
                  select 
                  label="Color" 
                  value={newCatColor} 
                  onChange={(e) => setNewCatColor(e.target.value)} 
                  sx={{ minWidth: 140 }} 
                  disabled={!department}
                  size="small"
                >
                  {["#5c6ac4", "#2cb1bc", "#f59e0b", "#10b981", "#ef4444"].map((c) => (
                    <MenuItem key={c} value={c}>
                      <Box sx={{ width: 14, height: 14, bgcolor: c, borderRadius: '50%', mr: 1, display: 'inline-block' }} />
                      <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{c}</Box>
                    </MenuItem>
                  ))}
                </TextField>
                {/* difficulties are now automatically included on category creation */}
                <Button 
                  type="submit" 
                  variant="contained" 
                  disabled={!department}
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  Add Category
                </Button>
              </Box>
            </Box>

            <Divider />

            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Categories</Typography>
            {(!department || catsByDept.length === 0) && (
              <Typography color="text.secondary">{!department ? 'Select a department to manage categories.' : 'No categories for this department yet.'}</Typography>
            )}
            <Stack spacing={1}>
              {catsByDept.map((c) => (
                <Paper key={c.id} variant="outlined" sx={{ p: { xs: 1, sm: 1.5 }, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'center' }, gap: 1 }}>
                  {editingCatId === c.id ? (
                    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, width: '100%', gap: 1 }}>
                      <TextField 
                        value={editingCatName} 
                        onChange={(e) => setEditingCatName(e.target.value)} 
                        size="small" 
                        sx={{ flex: 1, minWidth: 120 }}
                        fullWidth
                      />
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <TextField 
                          select 
                          value={editingCatColor} 
                          onChange={(e) => setEditingCatColor(e.target.value)} 
                          size="small" 
                          sx={{ minWidth: 120 }}
                        >
                          {["#5c6ac4", "#2cb1bc", "#f59e0b", "#10b981", "#ef4444"].map((col) => (
                            <MenuItem key={col} value={col}>
                              <Box sx={{ width: 12, height: 12, bgcolor: col, borderRadius: '50%', mr: 1, display: 'inline-block' }} />
                              <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>{col}</Box>
                            </MenuItem>
                          ))}
                        </TextField>
                        <Box sx={{ display: 'flex' }}>
                          <IconButton color="primary" onClick={onSaveEditCat} size="small"><SaveIcon fontSize="small" /></IconButton>
                          <IconButton onClick={onCancelEditCat} size="small"><CloseIcon fontSize="small" /></IconButton>
                        </Box>
                      </Box>
                    </Box>
                  ) : (
                    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'center' }, width: '100%', gap: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0, py: { xs: 0.5, sm: 0 } }}>
                        <Box sx={{ width: 12, height: 12, bgcolor: c.color, borderRadius: '50%', flexShrink: 0, mr: 1 }} />
                        <Typography noWrap title={c.name} sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.name}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: { xs: 'space-between', sm: 'flex-end' }, gap: 0.5 }}>
                        <Button 
                          size="small" 
                          variant={activeCatId === c.id ? 'contained' : 'outlined'} 
                          onClick={() => setActiveCatId(prev => prev === c.id ? '' : c.id)}
                          sx={{ minWidth: 'auto', px: 1.5 }}
                        >
                          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Questions</Box>
                          <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>Q's</Box>
                        </Button>
                        <IconButton size="small" onClick={() => onStartEditCat(c)}><EditIcon fontSize="small" /></IconButton>
                        <IconButton size="small" color="error" onClick={() => onDeleteCat(c.id)}><DeleteIcon fontSize="small" /></IconButton>
                      </Box>
                    </Box>
                  )}
                </Paper>
              ))}
            </Stack>
            </Paper>
          </Grid>
          
          <Grid item xs={12} lg={6} sx={{ display: 'flex' }}>
            <Paper sx={{ 
              p: 3, 
              display: 'flex', 
              flexDirection: 'column', 
              gap: 3,
              height: '100%',
              flex: 1,
              borderRadius: 2,
              boxShadow: 3
            }}>
              <Typography variant="h5" sx={{ 
                fontWeight: 700, 
                color: 'primary.main',
                pb: 1,
                borderBottom: '1px solid',
                borderColor: 'divider'
              }}>Create Question</Typography>
              
              {!activeCatId ? (
                <Box sx={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  height: 200,
                  bgcolor: 'background.paper',
                  borderRadius: 2,
                  border: '1px dashed',
                  borderColor: 'divider'
                }}>
                  <Typography color="text.secondary" variant="body1" sx={{ mb: 1 }}>No category selected</Typography>
                  <Typography color="text.secondary" variant="body2">Select a category from the left panel to manage its questions</Typography>
                </Box>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box component="form" onSubmit={onAddQuestion} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField 
                    label="New Question" 
                    value={questionText} 
                    onChange={(e) => setQuestionText(e.target.value)} 
                    fullWidth 
                    required 
                    size="small"
                    variant="outlined"
                  />
                  <Grid container spacing={1.5}>
                    <Grid item xs={12} sm={6} md={4}>
                      <TextField select label="Question Type" value={questionType} onChange={(e) => setQuestionType(e.target.value)} fullWidth size="small">
                        <MenuItem value="mcq">Multiple Choice</MenuItem>
                        <MenuItem value="tf">True or False</MenuItem>
                        <MenuItem value="enum">Enumeration</MenuItem>
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <TextField 
                        select 
                        required 
                        label="Difficulty" 
                        value={selectedDifficulty} 
                        onChange={(e)=>setSelectedDifficulty(e.target.value)} 
                        fullWidth 
                        size="small"
                        InputLabelProps={{ shrink: true }}
                        helperText={difficulties.length === 0 ? 'No difficulties defined for this category' : ''}
                        disabled={difficulties.length === 0}
                        sx={{
                          minWidth: { xs: '100%', sm: 220 },
                          '& .MuiInputLabel-root': {
                            whiteSpace: 'nowrap',
                          },
                        }}
                      >
                        {difficulties.map(d => {
                          const name = String(d.name || '')
                          const label = name ? name.charAt(0).toUpperCase() + name.slice(1).toLowerCase() : ''
                          return (
                            <MenuItem key={d.id} value={d.name}>{label}</MenuItem>
                          )
                        })}
                      </TextField>
                    </Grid>
                  </Grid>
                  <Divider />
                  {questionType === 'mcq' && (
                    <>
                      <Grid container spacing={1.5} alignItems="center">
                        {choices.map((val, i) => (
                          <Grid item xs={12} sm={6} md={6} key={i}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Radio 
                                checked={correctIndex === i}
                                onChange={() => setCorrectIndex(i)}
                                inputProps={{ 'aria-label': `Mark choice ${i+1} as correct` }}
                              />
                              <TextField 
                                label={`Choice ${i + 1}`}
                                fullWidth
                                size="small"
                                value={val}
                                onChange={(e) => setChoices((arr) => { const next = [...arr]; next[i] = e.target.value; return next })}
                              />
                              <IconButton size="small" onClick={() => setChoices(arr => arr.length > 2 ? arr.filter((_, idx) => idx !== i) : arr)}><DeleteIcon fontSize="small" /></IconButton>
                            </Box>
                            <TextField
                              label={`Explanation for Choice ${i + 1}`}
                              size="small"
                              fullWidth
                              sx={{ mt: 0.5 }}
                              value={choiceExplanations[i]}
                              onChange={(e) => setChoiceExplanations((arr) => { const next = [...arr]; next[i] = e.target.value; return next })}
                            />
                            <TextField
                              label={`Image URL for Choice ${i + 1}`}
                              size="small"
                              fullWidth
                              sx={{ mt: 0.5 }}
                              value={choiceImageUrls[i]}
                              onChange={(e) => setChoiceImageUrls((arr) => { const next = [...arr]; next[i] = e.target.value; return next })}
                              InputProps={{
                                endAdornment: (
                                  <InputAdornment position="end">
                                    <IconButton size="small" disabled={!choiceImageUrls[i]} onClick={() => { try { if (choiceImageUrls[i]) window.open(choiceImageUrls[i], '_blank', 'noopener,noreferrer') } catch (_) {} }}>
                                      <LaunchIcon fontSize="small" />
                                    </IconButton>
                                  </InputAdornment>
                                )
                              }}
                            />
                          </Grid>
                        ))}
                      </Grid>
                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                        <Button size="small" disabled={choices.length >= 4} onClick={() => setChoices(arr => arr.length >= 4 ? arr : [...arr, ''])}>Add Choice</Button>
                      </Box>
                    </>
                  )}
                  {questionType === 'tf' && (
                    <Grid container spacing={1.5}>
                      {[{ label: 'True', idx: 0 }, { label: 'False', idx: 1 }].map(({ label, idx }) => (
                        <Grid item xs={12} sm={6} md={6} key={label}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Radio checked={correctIndex === idx} onChange={() => setCorrectIndex(idx)} />
                            <TextField label={label} fullWidth size="small" value={label} disabled />
                          </Box>
                          <TextField
                            label={`${label} explanation`}
                            size="small"
                            fullWidth
                            sx={{ mt: 0.5 }}
                            value={tfChoiceExplanations[idx]}
                            onChange={(e) => setTfChoiceExplanations(arr => { const next = [...arr]; next[idx] = e.target.value; return next })}
                          />
                          <TextField
                            label={`${label} image URL`}
                            size="small"
                            fullWidth
                            sx={{ mt: 0.5 }}
                            value={tfChoiceImageUrls[idx]}
                            onChange={(e) => setTfChoiceImageUrls(arr => { const next = [...arr]; next[idx] = e.target.value; return next })}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  <IconButton size="small" disabled={!tfChoiceImageUrls[idx]} onClick={() => { try { if (tfChoiceImageUrls[idx]) window.open(tfChoiceImageUrls[idx], '_blank', 'noopener,noreferrer') } catch (_) {} }}>
                                    <LaunchIcon fontSize="small" />
                                  </IconButton>
                                </InputAdornment>
                              )
                            }}
                          />
                        </Grid>
                      ))}
                    </Grid>
                  )}
                  {questionType === 'enum' && (
                    <TextField 
                      label="Correct Answers (one per line)"
                      value={enumAnswersText}
                      onChange={(e) => setEnumAnswersText(e.target.value)}
                      multiline
                      minRows={4}
                      placeholder={"e.g.\nMercury\nVenus\nEarth"}
                    />
                  )}
                  
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button 
                      type="submit" 
                      variant="contained"
                    >
                      Add Question
                    </Button>
                  </Box>
                  </Box>
                </Box>
              )}
            </Paper>
        </Grid>
        </Grid>

        {/* Bottom: full-width Questions list (separate section) */}
        <Box sx={{ mt: 3 }}>
          <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main', pb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>Questions</Typography>
            {!activeCatId ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 4 }}>
                <Typography color="text.secondary">Select a category to view its questions.</Typography>
              </Box>
            ) : (
              <Stack spacing={1} sx={{ mt: 2 }}>
                {activeQuestions.length === 0 ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Typography color="text.secondary">No questions for this category yet.</Typography>
                  </Box>
                ) : (
                  activeQuestions.map((q, idx) => (
                    <Paper key={q.id} variant="outlined" sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                      {editingQId === q.id ? (
                        <>
                          <TextField 
                            label="Question"
                            value={editingQText} 
                            onChange={(e) => setEditingQText(e.target.value)} 
                            size="small" 
                            fullWidth 
                          />
                          {[0,1,2,3].map((i) => (
                            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Radio 
                                checked={editingQCorrectIndex === i}
                                onChange={() => setEditingQCorrectIndex(i)}
                                inputProps={{ 'aria-label': `Mark choice ${i+1} as correct` }}
                              />
                              <TextField 
                                label={`Choice ${i + 1}`}
                                fullWidth
                                size="small"
                                value={editingQChoices[i]}
                                onChange={(e) => setEditingQChoices((arr) => { const next = [...arr]; next[i] = e.target.value; return next })}
                              />
                            </Box>
                          ))}
                          {/* Per-choice explanations in edit mode */}
                          {[0,1,2,3].map((i) => (
                            <Box key={`exp-${i}`} sx={{ mt: 0.5 }}>
                              <TextField
                                label={`Explanation for Choice ${i + 1}`}
                                fullWidth
                                size="small"
                                value={editingQChoiceExplanations[i]}
                                onChange={(e) => setEditingQChoiceExplanations((arr) => { const next = [...arr]; next[i] = e.target.value; return next })}
                              />
                            </Box>
                          ))}
                          {[0,1,2,3].map((i) => (
                            <Box key={`img-${i}`} sx={{ mt: 0.5 }}>
                              <TextField
                                label={`Image URL for Choice ${i + 1}`}
                                fullWidth
                                size="small"
                                value={editingQChoiceImageUrls[i]}
                                onChange={(e) => setEditingQChoiceImageUrls((arr) => { const next = [...arr]; next[i] = e.target.value; return next })}
                                InputProps={{
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      <IconButton size="small" disabled={!editingQChoiceImageUrls[i]} onClick={() => { try { if (editingQChoiceImageUrls[i]) window.open(editingQChoiceImageUrls[i], '_blank', 'noopener,noreferrer') } catch (_) {} }}>
                                        <LaunchIcon fontSize="small" />
                                      </IconButton>
                                    </InputAdornment>
                                  )
                                }}
                              />
                            </Box>
                          ))}
                          
                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                            <Button variant="contained" size="small" onClick={onSaveEditQ} startIcon={<SaveIcon />}>Save</Button>
                            <Button variant="text" size="small" onClick={onCancelEditQ} startIcon={<CloseIcon />}>Cancel</Button>
                          </Box>
                        </>
                      ) : (
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Chip size="small" label={idx + 1} />
                              <Typography sx={{ fontWeight: 600 }}>{q.text}</Typography>
                              <Chip size="small" label={q.type === 'tf' ? 'True/False' : q.type === 'enum' ? 'Enumeration' : 'MCQ'} />
                            </Box>
                            <Box sx={{ mt: 0.5 }}>
                              {q.type === 'enum' ? (
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                  {(q.correctAnswers || []).map((ans, idx) => (
                                    <Chip key={idx} size="small" label={ans} variant="outlined" />
                                  ))}
                                </Box>
                              ) : (
                                Array.isArray(q.choices) && q.choices.length > 0 && (
                                  <Box>
                                    {q.choices.map((c, idx) => (
                                      <Typography key={idx} variant="body2" color={idx === (q.correctIndex ?? -1) ? 'primary.main' : 'text.secondary'}>
                                        {idx + 1}. {c}
                                      </Typography>
                                    ))}
                                  </Box>
                                )
                              )}
                              {q.explanation && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                  Explanation: {q.explanation}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                          <Box sx={{ display: 'flex', gap: 0.5 }}>
                            <IconButton onClick={() => onStartEditQ(q)}><EditIcon /></IconButton>
                            <IconButton color="error" onClick={() => onDeleteQ(q.id)}><DeleteIcon /></IconButton>
                          </Box>
                        </Box>
                      )}
                    </Paper>
                  ))
                )}
              </Stack>
            )}
          </Paper>
        </Box>
      </Container>
      <Snackbar
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        open={toast.open}
        autoHideDuration={2500}
        onClose={() => setToast({ open: false, msg: '' })}
      >
        <Alert onClose={() => setToast({ open: false, msg: '' })} severity={toast.severity || 'success'} variant="filled" sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </>
  )
}
