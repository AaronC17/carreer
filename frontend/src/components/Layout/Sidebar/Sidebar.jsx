import { NavLink } from 'react-router-dom'
import { 
  FiHome, 
  FiFileText, 
  FiBriefcase, 
  FiTarget, 
  FiMessageSquare, 
  FiMap, 
  FiTrendingUp,
  FiX,
  FiUser,
  FiSettings,
  FiLogOut
} from 'react-icons/fi'
import './Sidebar.css'

const Sidebar = ({ isOpen, onClose, user, onLogout }) => {
  const navItems = [
    {
      path: '/dashboard',
      icon: FiHome,
      label: 'Dashboard',
      description: 'Vista general de tu progreso'
    },
    {
      path: '/resumes',
      icon: FiFileText,
      label: 'Mis CVs',
      description: 'Gestiona y optimiza tus CVs'
    },
    {
      path: '/jobs',
      icon: FiBriefcase,
      label: 'Trabajos',
      description: 'Explora oportunidades laborales'
    },
    {
      path: '/matches',
      icon: FiTarget,
      label: 'Matches',
      description: 'Trabajos compatibles con tu perfil'
    },
    {
      path: '/interviews',
      icon: FiMessageSquare,
      label: 'Entrevistas',
      description: 'Simula entrevistas y recibe feedback'
    },
    {
      path: '/roadmaps',
      icon: FiMap,
      label: 'Roadmaps',
      description: 'Planifica tu carrera profesional'
    },
    {
      path: '/analytics',
      icon: FiTrendingUp,
      label: 'Analytics',
      description: 'Métricas y estadísticas de tu progreso'
    }
  ]

  const handleLogout = () => {
    onLogout()
    onClose()
  }

  return (
    <>
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <h2>AI Career Coach</h2>
          </div>
          <button 
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <FiX />
          </button>
        </div>

        <div className="sidebar-user">
          <div className="user-info">
            <div className="user-avatar">
              {user?.profile?.avatar ? (
                <img src={user.profile.avatar} alt={user.name} />
              ) : (
                <FiUser />
              )}
            </div>
            <div className="user-details">
              <h4>{user?.name || 'Usuario'}</h4>
              <span className="user-plan">
                {user?.subscription?.plan || 'Free'} Plan
              </span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <ul className="nav-list">
            {navItems.map((item) => (
              <li key={item.path} className="nav-item">
                <NavLink 
                  to={item.path} 
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={onClose}
                >
                  <item.icon className="nav-icon" />
                  <div className="nav-content">
                    <span className="nav-label">{item.label}</span>
                    <span className="nav-description">{item.description}</span>
                  </div>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-actions">
            <NavLink to="/profile" className="sidebar-action" onClick={onClose}>
              <FiUser />
              <span>Mi Perfil</span>
            </NavLink>
            <NavLink to="/settings" className="sidebar-action" onClick={onClose}>
              <FiSettings />
              <span>Configuración</span>
            </NavLink>
            <button className="sidebar-action logout" onClick={handleLogout}>
              <FiLogOut />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
