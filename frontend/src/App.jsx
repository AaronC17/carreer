import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from './store/authStore-simple'
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute'
import Home from './pages/Home/Home'
import Login from './pages/Auth/Login'
import Register from './pages/Auth/Register'
import Dashboard from './pages/Dashboard/Dashboard'
import ResumeList from './pages/Resumes/ResumeList'
import JobSearch from './pages/Jobs/JobSearch'
import Matches from './pages/Matches/Matches'
import Roadmaps from './pages/Roadmaps/Roadmaps'
import Analytics from './pages/Analytics/Analytics'
import './App.css'

function App() {
  const { isAuthenticated, isLoading, initializeAuth } = useAuthStore()

  // Initialize authentication on app start
  useEffect(() => {
    initializeAuth()
  }, [initializeAuth])

  // Show loading while initializing auth
  if (isLoading) {
    return (
      <div className="app">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Cargando aplicación...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={ isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login /> } />
        <Route path="/register" element={ isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register /> } />
        
        {/* Protected routes with Layout */}
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="resumes" element={<ResumeList />} />
          <Route path="jobs" element={<JobSearch />} />
          <Route path="matches" element={<Matches />} />
          <Route path="interviews" element={<div>Interviews Page (Coming Soon)</div>} />
          <Route path="roadmaps" element={<Roadmaps />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="profile" element={<div>Profile Page (Coming Soon)</div>} />
          <Route path="settings" element={<div>Settings Page (Coming Soon)</div>} />
        </Route>
        
        <Route path="/pricing" element={<div>Pricing Page (Coming Soon)</div>} />
        <Route path="/demo" element={<div>Demo Page (Coming Soon)</div>} />
        <Route path="/forgot-password" element={<div>Forgot Password Page (Coming Soon)</div>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App
