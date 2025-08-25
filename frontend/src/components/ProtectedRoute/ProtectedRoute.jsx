import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore-simple'
import './ProtectedRoute.css'

const ProtectedRoute = ({ children, requireSubscription = false, requiredPlan = 'pro' }) => {
  const { isAuthenticated, user, isLoading } = useAuthStore()
  const location = useLocation()
  
  console.log('🔐 [PROTECTED ROUTE] Auth state:', { isAuthenticated, isLoading, user: !!user });

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Cargando...</p>
      </div>
    )
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Check subscription requirements
  if (requireSubscription && user) {
    const hasValidSubscription = user.subscription?.status === 'active' && 
                               user.subscription?.plan === requiredPlan
    
    if (!hasValidSubscription) {
      return <Navigate to="/pricing" state={{ from: location }} replace />
    }
  }

  return children
}

export default ProtectedRoute
