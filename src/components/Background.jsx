import Box from '@mui/material/Box'
import { useTheme } from '@mui/material/styles'
export default function Background() {
  const theme = useTheme()
  const primary = theme.palette.primary.main
  const secondary = theme.palette.secondary.main

  return (
    <Box
      aria-hidden
      sx={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: -1
      }}
    >
      {/* Decorative blurred circles */}
      <Box sx={{
        position: 'absolute', width: 300, height: 300, borderRadius: '50%',
        background: `${primary}22`, filter: 'blur(60px)', top: 80, left: -60,
      }} />
      <Box sx={{
        position: 'absolute', width: 240, height: 240, borderRadius: '50%',
        background: `${secondary}22`, filter: 'blur(70px)', bottom: 40, right: -40,
      }} />
      {/* Subtle grid pattern overlay */}
      <Box sx={{
        position: 'absolute', inset: 0, opacity: 0.4,
        backgroundImage: `linear-gradient(${theme.palette.divider}1f 1px, transparent 1px),
                          linear-gradient(90deg, ${theme.palette.divider}1f 1px, transparent 1px)`,
        backgroundSize: '40px 40px',
        maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 75%)',
      }} />
    </Box>
  )
}
