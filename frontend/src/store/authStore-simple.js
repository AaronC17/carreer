import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api } from '../utils/api-simple'

const useAuthStore = create(
  persist(
    (set, get) => {
      console.log('🔄 Creating auth store...')
      return {
      // State
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: true, // Start as true to show loading
      error: null,

      // Actions
      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          console.log('🚀 Starting login process...')
          console.log('📧 Email:', email)
          console.log('🔑 Password:', password ? '***' : 'undefined')
          
          const response = await api.auth.login({ email, password })
          console.log('✅ Login API response:', response)
          console.log('📦 Response data:', response.data)
          
          const { user, token } = response.data
          console.log('👤 User data:', user)
          console.log('🎫 Token received:', token ? '***' : 'undefined')
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          
          console.log('✅ Login successful, state updated')
          return { success: true }
        } catch (error) {
          console.error('❌ Login error in store:', error)
          console.error('❌ Error response:', error.response)
          console.error('❌ Error data:', error.response?.data)
          console.error('❌ Error status:', error.response?.status)
          
          const errorMessage = error.response?.data?.message || 'Error al iniciar sesión'
          console.log('❌ Error message:', errorMessage)
          
          set({
            isLoading: false,
            error: errorMessage
          })
          return { success: false, error: errorMessage }
        }
      },

      register: async (userData) => {
        set({ isLoading: true, error: null })
        try {
          const response = await api.auth.register(userData)
          const { user, token } = response.data
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          
          return { success: true }
        } catch (error) {
          const errorMessage = error.response?.data?.message || 'Error al registrarse'
          set({
            isLoading: false,
            error: errorMessage
          })
          return { success: false, error: errorMessage }
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null
        })
      },

      updateUser: (userData) => {
        set({ user: { ...get().user, ...userData } })
      },

      clearError: () => {
        set({ error: null })
      },

      // Initialize auth state from stored token
      initializeAuth: async () => {
        const { token, isAuthenticated } = get()
        
        console.log('🔄 Initializing auth...', { 
          token: !!token, 
          isAuthenticated,
          tokenLength: token?.length || 0
        })
        
        // Check localStorage directly
        const storedAuth = localStorage.getItem('auth-storage')
        console.log('💾 Stored auth in localStorage:', storedAuth ? 'exists' : 'not found')
        
        if (storedAuth) {
          try {
            const parsedAuth = JSON.parse(storedAuth)
            console.log('📦 Parsed auth state:', {
              hasUser: !!parsedAuth.state?.user,
              hasToken: !!parsedAuth.state?.token,
              isAuthenticated: parsedAuth.state?.isAuthenticated
            })
          } catch (e) {
            console.log('❌ Error parsing stored auth:', e)
          }
        }
        
        if (token && isAuthenticated) {
          try {
            set({ isLoading: true })
            console.log('🔍 Validating token...')
            const response = await api.auth.getMe()
            console.log('✅ Token valid, user data:', response.data.user)
            set({
              user: response.data.user,
              isAuthenticated: true,
              isLoading: false
            })
          } catch (error) {
            console.log('❌ Token validation failed:', {
              message: error.message,
              status: error.response?.status,
              data: error.response?.data
            })
            // Token is invalid, clear auth state
            set({
              user: null,
              token: null,
              isAuthenticated: false,
              isLoading: false
            })
          }
        } else {
          console.log('📝 No token or not authenticated, setting loading to false')
          set({ isLoading: false })
        }
      },

      // Set loading state
      setLoading: (loading) => {
        set({ isLoading: loading })
      }
    }
  },
    {
      name: 'auth-storage',
      partialize: (state) => {
        const persistedState = {
          user: state.user,
          token: state.token,
          isAuthenticated: state.isAuthenticated
        }
        console.log('💾 Persisting auth state:', {
          hasUser: !!persistedState.user,
          hasToken: !!persistedState.token,
          isAuthenticated: persistedState.isAuthenticated
        })
        return persistedState
      },
      onRehydrateStorage: () => (state) => {
        console.log('🔄 Rehydrating auth state:', {
          hasUser: !!state?.user,
          hasToken: !!state?.token,
          isAuthenticated: state?.isAuthenticated
        })
      }
    }
  )
)

export { useAuthStore }
