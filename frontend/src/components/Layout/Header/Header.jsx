import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FiMenu, FiBell, FiUser, FiSettings, FiLogOut, FiChevronDown } from 'react-icons/fi'
import './Header.css'

const Header = ({ onMenuClick, user, onLogout }) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const userMenuRef = useRef(null)
  const notificationsRef = useRef(null)

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false)
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleUserMenu = () => {
    setUserMenuOpen(!userMenuOpen)
    setNotificationsOpen(false)
  }

  const toggleNotifications = () => {
    setNotificationsOpen(!notificationsOpen)
    setUserMenuOpen(false)
  }

  const handleLogout = () => {
    setUserMenuOpen(false)
    onLogout()
  }

  return (
    <header className="header">
      <div className="header-left">
        <button 
          className="header-menu-btn"
          onClick={onMenuClick}
          aria-label="Toggle menu"
        >
          <FiMenu />
        </button>
        
        <div className="header-brand">
          <Link to="/dashboard" className="header-logo">
            AI Career Coach
          </Link>
        </div>
      </div>

      <div className="header-right">
        {/* Notifications */}
        <div className="header-notifications" ref={notificationsRef}>
          <button 
            className="header-notifications-btn"
            onClick={toggleNotifications}
            aria-label="Notifications"
          >
            <FiBell />
            <span className="notification-badge">3</span>
          </button>
          
          {notificationsOpen && (
            <div className="notifications-dropdown">
              <div className="notifications-header">
                <h3>Notificaciones</h3>
                <button className="mark-all-read">Marcar todo como leído</button>
              </div>
              <div className="notifications-list">
                <div className="notification-item unread">
                  <div className="notification-content">
                    <p>Nuevo trabajo encontrado: Desarrollador Frontend en TechCorp</p>
                    <span className="notification-time">Hace 2 horas</span>
                  </div>
                </div>
                <div className="notification-item unread">
                  <div className="notification-content">
                    <p>Tu CV ha sido optimizado para el puesto de React Developer</p>
                    <span className="notification-time">Hace 5 horas</span>
                  </div>
                </div>
                <div className="notification-item">
                  <div className="notification-content">
                    <p>Nueva entrevista simulada disponible</p>
                    <span className="notification-time">Ayer</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="header-user" ref={userMenuRef}>
          <button 
            className="header-user-btn"
            onClick={toggleUserMenu}
            aria-label="User menu"
          >
            <div className="user-avatar">
              {user?.profile?.avatar ? (
                <img src={user.profile.avatar} alt={user.name} />
              ) : (
                <FiUser />
              )}
            </div>
            <span className="user-name">{user?.name || 'Usuario'}</span>
            <FiChevronDown className={`chevron ${userMenuOpen ? 'rotated' : ''}`} />
          </button>
          
          {userMenuOpen && (
            <div className="user-dropdown">
              <div className="user-info">
                <div className="user-avatar-large">
                  {user?.profile?.avatar ? (
                    <img src={user.profile.avatar} alt={user.name} />
                  ) : (
                    <FiUser />
                  )}
                </div>
                <div className="user-details">
                  <h4>{user?.name || 'Usuario'}</h4>
                  <p>{user?.email}</p>
                  <span className="user-plan">
                    Plan: {user?.subscription?.plan || 'Free'}
                  </span>
                </div>
              </div>
              
              <div className="user-menu-items">
                <Link to="/profile" className="menu-item">
                  <FiUser />
                  <span>Mi Perfil</span>
                </Link>
                <Link to="/settings" className="menu-item">
                  <FiSettings />
                  <span>Configuración</span>
                </Link>
                <button className="menu-item logout" onClick={handleLogout}>
                  <FiLogOut />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
