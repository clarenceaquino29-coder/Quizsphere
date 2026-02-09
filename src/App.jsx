import { Routes, Route, Navigate } from 'react-router-dom'
import Container from '@mui/material/Container'
import Box from '@mui/material/Box'
import Navbar from './components/Navbar'
import Splash from './pages/Splash'
import Login from './pages/Auth/Login'
import SignUp from './pages/Auth/SignUp'
import ForgotPassword from './pages/Auth/ForgotPassword'
import UserDashboard from './pages/Dashboard/UserDashboard'
import AdminDashboard from './pages/Dashboard/AdminDashboard'
import Progress from './pages/Dashboard/Progress'
import AdminManage from './pages/Dashboard/AdminManage'
import ProtectedRoute from './routes/ProtectedRoute'
import ExamTipsPage from './pages/Content/ExamTipsPage'
import TableOfSpecsPage from './pages/Content/TableOfSpecsPage'
import FAQPage from './pages/Content/FAQPage'
import AdminFAQPage from './pages/Content/AdminFAQPage'
import PlayQuiz from './pages/Play/PlayQuiz'
import PlaySummary from './pages/Play/PlaySummary'
import Leaderboards from './pages/Leaderboards'
import ScoringSettings from './pages/Admin/ScoringSettings'
import UserSettings from './pages/Account/UserSettings'

function Layout({ children }) {
  return (
    <Box sx={{ 
      minHeight: '100vh',
      width: '100%',
      // Let the global CSS body background show uniformly
      bgcolor: 'transparent',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <Box sx={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar />
        <Box sx={{ flex: 1, py: 4 }}>
          <Container maxWidth="xl">
            {children}
          </Container>
        </Box>
      </Box>
    </Box>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout><Splash /></Layout>} />
      <Route path="/auth">
        <Route index element={<Navigate to="login" replace />} />
        <Route path="login" element={<Layout><Login /></Layout>} />
        <Route path="signup" element={<Layout><SignUp /></Layout>} />
        <Route path="forgot" element={<Layout><ForgotPassword /></Layout>} />
      </Route>
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Layout><UserDashboard /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/play/:catId"
        element={
          <ProtectedRoute>
            <Layout><PlayQuiz /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/play/:catId/summary"
        element={
          <ProtectedRoute>
            <Layout><PlaySummary /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/leaderboards"
        element={
          <ProtectedRoute>
            <Layout><Leaderboards /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/scoring"
        element={
          <ProtectedRoute requireAdmin>
            <Layout><ScoringSettings /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tips"
        element={
          <ProtectedRoute>
            <Layout><ExamTipsPage /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/faq"
        element={
          <ProtectedRoute>
            <Layout><FAQPage /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tos"
        element={
          <ProtectedRoute>
            <Layout><TableOfSpecsPage /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/progress"
        element={
          <ProtectedRoute>
            <Layout><Progress /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/account/settings"
        element={
          <ProtectedRoute>
            <Layout><UserSettings /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdmin>
            <Layout><AdminDashboard /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/tips"
        element={
          <ProtectedRoute requireAdmin>
            <Layout><ExamTipsPage /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/tos"
        element={
          <ProtectedRoute requireAdmin>
            <Layout><TableOfSpecsPage /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/faq"
        element={
          <ProtectedRoute requireAdmin>
            <Layout><AdminFAQPage /></Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/manage"
        element={
          <ProtectedRoute requireAdmin>
            <Layout><AdminManage /></Layout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
