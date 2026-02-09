import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import MenuIcon from '@mui/icons-material/Menu'
import { useState } from 'react'
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom'
import { getUser, isAdmin } from '../utils/mockAuth'
import { logoutRemote } from '../services/authService'

export default function Navbar() {
  const user = getUser()
  const navigate = useNavigate()
  const location = useLocation()
  const theme = useTheme()
  const isCompact = useMediaQuery(theme.breakpoints.down('sm'))
  const [menuAnchor, setMenuAnchor] = useState(null)
  const menuOpen = Boolean(menuAnchor)
  const firstName = user ? ((user.fullName || '').trim().split(' ')[0] || (user.email || '').split('@')[0] || 'User') : ''

  const onLogout = async () => {
    await logoutRemote()
    if (location.pathname.startsWith('/admin')) navigate('/')
    else navigate('/auth/login')
  }

  const handleMenuOpen = (event) => setMenuAnchor(event.currentTarget)
  const handleMenuClose = () => setMenuAnchor(null)
  const go = (path) => {
    navigate(path)
    handleMenuClose()
  }

  const isActive = (path) => location.pathname === path
  const inQuiz = location.pathname.startsWith('/play/')

  return (
    <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: '1px solid #ececf2' }}>
      <Toolbar sx={{ gap: 2, justifyContent: 'space-between' }}>
        {(() => {
          const onLoginPage = location.pathname.startsWith('/auth/login')
          // Brand: show logo only when authenticated; on login page show logo + text
          if (user) {
            return (
              <Stack direction="row" spacing={1} alignItems="center">
                <img src="/images/logo.png" alt="Logo" style={{ height: 32, width: 32, objectFit: 'contain' }} />
              </Stack>
            )
          }
          if (onLoginPage) {
            return (
              <Stack direction="row" spacing={1} alignItems="center" component={RouterLink} to="/" style={{ textDecoration: 'none' }}>
                <img src="/images/logo.png" alt="Logo" style={{ height: 32, width: 32, objectFit: 'contain' }} />
                <Typography variant="h6" sx={{ fontWeight: 800 }} color="inherit">
                  QuizSphere
                </Typography>
              </Stack>
            )
          }
          // Default for other unauthenticated pages: show only the logo
          return (
            <Stack direction="row" spacing={1} alignItems="center" component={RouterLink} to="/" style={{ textDecoration: 'none' }}>
              <img src="/images/logo.png" alt="Logo" style={{ height: 32, width: 32, objectFit: 'contain' }} />
            </Stack>
          )
        })()}
        {/* Desktop / wide screens: show inline buttons (hidden during quiz) */}
        {!isCompact && !inQuiz && (
          <Stack direction="row" spacing={1} alignItems="center">
            {!user && (
              <>
                <Button component={RouterLink} to="/auth/login" color="primary" variant="text">Login</Button>
                <Button component={RouterLink} to="/auth/signup" color="primary" variant="contained">Sign Up</Button>
              </>
            )}
            {user && (
              <>
                {isAdmin() ? (
                  <>
                    <Button component={RouterLink} to="/admin" color="primary" variant="text" sx={{ color: isActive('/admin') ? 'secondary.main' : undefined, fontWeight: isActive('/admin') ? 800 : 600 }}>Overview</Button>
                    <Button component={RouterLink} to="/admin/tips" color="primary" variant="text" sx={{ color: isActive('/admin/tips') ? 'secondary.main' : undefined, fontWeight: isActive('/admin/tips') ? 800 : 600 }}>Tips</Button>
                    <Button component={RouterLink} to="/admin/tos" color="primary" variant="text" sx={{ color: isActive('/admin/tos') ? 'secondary.main' : undefined, fontWeight: isActive('/admin/tos') ? 800 : 600 }}>Specs</Button>
                    <Button component={RouterLink} to="/admin/manage" color="primary" variant="text" sx={{ color: isActive('/admin/manage') ? 'secondary.main' : undefined, fontWeight: isActive('/admin/manage') ? 800 : 600 }}>Manage</Button>
                    <Button component={RouterLink} to="/leaderboards" color="primary" variant="text" sx={{ color: isActive('/leaderboards') ? 'secondary.main' : undefined, fontWeight: isActive('/leaderboards') ? 800 : 600 }}>Leaderboards</Button>
                    <Button component={RouterLink} to="/admin/scoring" color="primary" variant="text" sx={{ color: isActive('/admin/scoring') ? 'secondary.main' : undefined, fontWeight: isActive('/admin/scoring') ? 800 : 600 }}>Scoring</Button>
                    <Button component={RouterLink} to="/account/settings" color="primary" variant="text" sx={{ color: isActive('/account/settings') ? 'secondary.main' : undefined, fontWeight: isActive('/account/settings') ? 800 : 600 }}>Profile</Button>
                  </>
                ) : (
                  <>
                    <Button component={RouterLink} to="/dashboard" color="primary" variant="text" sx={{ color: isActive('/dashboard') ? 'secondary.main' : undefined, fontWeight: isActive('/dashboard') ? 800 : 600 }}>Quizzes</Button>
                    <Button component={RouterLink} to="/progress" color="primary" variant="text" sx={{ color: isActive('/progress') ? 'secondary.main' : undefined, fontWeight: isActive('/progress') ? 800 : 600 }}>Progress</Button>
                    <Button component={RouterLink} to="/tos" color="primary" variant="text" sx={{ color: isActive('/tos') ? 'secondary.main' : undefined, fontWeight: isActive('/tos') ? 800 : 600 }}>Specs</Button>
                    <Button component={RouterLink} to="/tips" color="primary" variant="text" sx={{ color: isActive('/tips') ? 'secondary.main' : undefined, fontWeight: isActive('/tips') ? 800 : 600 }}>Tips</Button>
                    <Button component={RouterLink} to="/leaderboards" color="primary" variant="text" sx={{ color: isActive('/leaderboards') ? 'secondary.main' : undefined, fontWeight: isActive('/leaderboards') ? 800 : 600 }}>Leaderboards</Button>
                    <Button component={RouterLink} to="/account/settings" color="primary" variant="text" sx={{ color: isActive('/account/settings') ? 'secondary.main' : undefined, fontWeight: isActive('/account/settings') ? 800 : 600 }}>Profile</Button>
                  </>
                )}
                <Chip label={user.role === 'admin' ? 'Admin' : firstName} color={user.role === 'admin' ? 'secondary' : 'default'} size="small" />
                <Button onClick={onLogout} color="inherit">Logout</Button>
              </>
            )}
          </Stack>
        )}

        {/* Compact screens: show menu icon with dropdown (hidden during quiz) */}
        {isCompact && !inQuiz && (
          <Stack direction="row" spacing={1} alignItems="center">
            {user && (
              <Chip label={user.role === 'admin' ? 'Admin' : firstName} color={user.role === 'admin' ? 'secondary' : 'default'} size="small" />
            )}
            <IconButton color="inherit" onClick={handleMenuOpen} aria-label="open menu">
              <MenuIcon />
            </IconButton>
            <Menu
              anchorEl={menuAnchor}
              open={menuOpen}
              onClose={handleMenuClose}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              {!user && [
                <MenuItem key="login" onClick={() => go('/auth/login')}>Login</MenuItem>,
                <MenuItem key="signup" onClick={() => go('/auth/signup')}>Sign Up</MenuItem>,
              ]}
              {user && [
                ...(isAdmin()
                  ? [
                      <MenuItem key="admin-overview" onClick={() => go('/admin')} selected={isActive('/admin')}>Overview</MenuItem>,
                      <MenuItem key="admin-tips" onClick={() => go('/admin/tips')} selected={isActive('/admin/tips')}>Tips</MenuItem>,
                      <MenuItem key="admin-tos" onClick={() => go('/admin/tos')} selected={isActive('/admin/tos')}>Specs</MenuItem>,
                      <MenuItem key="admin-manage" onClick={() => go('/admin/manage')} selected={isActive('/admin/manage')}>Manage</MenuItem>,
                      <MenuItem key="leaderboards-admin" onClick={() => go('/leaderboards')} selected={isActive('/leaderboards')}>Leaderboards</MenuItem>,
                      <MenuItem key="admin-scoring" onClick={() => go('/admin/scoring')} selected={isActive('/admin/scoring')}>Scoring</MenuItem>,
                      <MenuItem key="account-settings-admin" onClick={() => go('/account/settings')} selected={isActive('/account/settings')}>Profile</MenuItem>,
                    ]
                  : [
                      <MenuItem key="dashboard" onClick={() => go('/dashboard')} selected={isActive('/dashboard')}>Quizzes</MenuItem>,
                      <MenuItem key="progress" onClick={() => go('/progress')} selected={isActive('/progress')}>Progress</MenuItem>,
                      <MenuItem key="tos" onClick={() => go('/tos')} selected={isActive('/tos')}>Specs</MenuItem>,
                      <MenuItem key="tips" onClick={() => go('/tips')} selected={isActive('/tips')}>Tips</MenuItem>,
                      <MenuItem key="leaderboards" onClick={() => go('/leaderboards')} selected={isActive('/leaderboards')}>Leaderboards</MenuItem>,
                      <MenuItem key="account-settings" onClick={() => go('/account/settings')} selected={isActive('/account/settings')}>Profile</MenuItem>,
                    ]),
                <MenuItem key="logout" onClick={() => { onLogout(); handleMenuClose() }}>Logout</MenuItem>,
              ]}
            </Menu>
          </Stack>
        )}
      </Toolbar>
    </AppBar>
  )
}
