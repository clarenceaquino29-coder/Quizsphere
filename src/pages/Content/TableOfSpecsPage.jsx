import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import TableOfSpecsPanel from '../../components/TableOfSpecsPanel'

export default function TableOfSpecsPage() {
  return (
    <Box>
      <Typography variant="h3" sx={{ fontWeight: 900, mb: 3, fontSize: { xs: '2rem', md: '2.5rem' } }}>
        Table of Specifications
      </Typography>
      <TableOfSpecsPanel />
    </Box>
  )
}
