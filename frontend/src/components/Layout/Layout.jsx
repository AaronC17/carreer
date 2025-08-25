import { useState, useEffect } from 'react'
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore-simple'
import './Layout.css'

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const location = useLocation()
  const navigate = useNavigate()

  // Close sidebar on mobile when route changes
  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen)
  }

  return (
    <div className="layout">
      {/* Simple Header */}
      <header className="layout-header">
        <div className="header-content">
          <div className="header-left">
            <button 
              className="menu-btn"
              onClick={toggleSidebar}
              aria-label="Toggle menu"
            >
              ☰
            </button>
            <h1 className="header-title">AI Career Coach</h1>
          </div>
          
          <div className="header-right">
            <div className="user-info">
              <span>Hola, {user?.name || 'Usuario'}!</span>
              <button onClick={handleLogout} className="logout-btn">
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Simple Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className={`nav-item ${location.pathname === '/dashboard' ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/resumes" className={`nav-item ${location.pathname === '/resumes' ? 'active' : ''}`}>
            Mis CVs
          </Link>
          <Link to="/jobs" className={`nav-item ${location.pathname === '/jobs' ? 'active' : ''}`}>
            Trabajos
          </Link>
          <Link to="/matches" className={`nav-item ${location.pathname === '/matches' ? 'active' : ''}`}>
            Matches
          </Link>
          <Link to="/interviews" className={`nav-item ${location.pathname === '/interviews' ? 'active' : ''}`}>
            Entrevistas
          </Link>
          <Link to="/roadmaps" className={`nav-item ${location.pathname === '/roadmaps' ? 'active' : ''}`}>
            Roadmaps
          </Link>
          <Link to="/analytics" className={`nav-item ${location.pathname === '/analytics' ? 'active' : ''}`}>
            Analytics
          </Link>
        </nav>
      </aside>
      
      {/* Main Content */}
      <main className="layout-content">
        <Outlet />
      </main>
      
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}

export default Layout
