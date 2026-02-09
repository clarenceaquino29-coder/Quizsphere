import { useEffect, useState } from 'react'
import Paper from '@mui/material/Paper'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import Divider from '@mui/material/Divider'
import { getFaqs } from '../utils/dataStore'

export default function FAQPanel() {
  const [faqs, setFaqs] = useState([])
  useEffect(() => {
    try {
      setFaqs(getFaqs())
    } catch {
      setFaqs([])
    }
    const onStorage = (e) => {
      if (e && e.key === 'admin_faqs') {
        try { setFaqs(getFaqs()) } catch {}
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return (
    <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>Frequently Asked Questions</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Answers to common questions about taking quizzes and scoring.
      </Typography>
      <Divider sx={{ mb: 2 }} />
      <Box>
        {faqs.length === 0 ? (
          <Typography color="text.secondary">No FAQs yet.</Typography>
        ) : faqs.map((item, idx) => (
          <Accordion key={idx} disableGutters>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography sx={{ fontWeight: 700 }}>{item.q || `Question ${idx+1}`}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography whiteSpace="pre-wrap">{item.a || ''}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>
    </Paper>
  )
}
