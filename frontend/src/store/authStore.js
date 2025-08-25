import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api } from '../utils/api-simple'

const useAuthStore = create(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Actions
      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const response = await api.auth.login({ email, password })
          const { user, token } = response.data
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          
          // Set token in API headers
          authAPI.setAuthToken(token)
          
          return { success: true }
        } catch (error) {
          const errorMessage = error.response?.data?.message || 'Error al iniciar sesión'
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
          
          // Set token in API headers
          authAPI.setAuthToken(token)
          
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
        
        // Remove token from API headers
        authAPI.removeAuthToken()
      },

      updateUser: (userData) => {
        set({ user: { ...get().user, ...userData } })
      },

      clearError: () => {
        set({ error: null })
      },

      // Initialize auth state from stored token
      initializeAuth: async () => {
        const { token } = get()
        if (token) {
          try {
            authAPI.setAuthToken(token)
            const response = await authAPI.getCurrentUser()
            set({
              user: response.data.user,
              isAuthenticated: true
            })
          } catch (error) {
            // Token is invalid, clear auth state
            get().logout()
          }
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)

export { useAuthStore }
