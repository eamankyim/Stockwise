import { createContext, useContext, useState, useEffect } from 'react'
import {
  getCurrentUser,
  initAuth,
  login as authLogin,
  logout as authLogout,
  signUp as authSignUp,
} from '@/lib/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getCurrentUser)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initAuth().then((u) => {
      setUser(u || getCurrentUser())
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    const handleAuthChange = () => setUser(getCurrentUser())
    window.addEventListener('stockwise-auth-changed', handleAuthChange)
    return () => window.removeEventListener('stockwise-auth-changed', handleAuthChange)
  }, [])

  const login = async (email, password) => {
    const result = await authLogin(email, password)
    if (result.success) setUser(result.user)
    return result
  }

  const signUp = async (email, password, displayName) => {
    const result = await authSignUp(email, password, displayName)
    if (result.success && result.user) setUser(result.user)
    return result
  }

  const logout = () => {
    authLogout()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        signUp,
        logout,
        isAuthenticated: !!user,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
