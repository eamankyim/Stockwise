/**
 * Auth utilities - uses backend API for signup/login
 * API URL from VITE_API_URL env
 */

import { API_BASE } from './api'

const AUTH_KEY = 'stockwise-user'

async function parseJsonResponse(res) {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}

/** Sign up - create new account via backend */
export async function signUp(email, password, displayName = '') {
  if (!email?.trim() || !password?.trim()) {
    return { success: false, error: 'Email and password are required' }
  }
  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' }
  }
  try {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password, displayName: displayName?.trim() || '' }),
    })
    const data = await parseJsonResponse(res)
    if (!res.ok) {
      return { success: false, error: data?.error || 'Signup failed' }
    }
    if (data.user) {
      persistUser({ ...data.user, loggedInAt: Date.now() })
      window.dispatchEvent(new CustomEvent('stockwise-auth-changed'))
    }
    return {
      success: true,
      user: data.user,
      message: data.message,
    }
  } catch (err) {
    return { success: false, error: err.message || 'Network error' }
  }
}

/** Sign in - login via backend */
export async function login(email, password) {
  if (!email?.trim() || !password?.trim()) {
    return { success: false, error: 'Email and password are required' }
  }
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
    })
    const data = await parseJsonResponse(res)
    if (!res.ok) {
      return { success: false, error: data?.error || `Login failed (${res.status})` }
    }
    if (data.user) {
      persistUser({ ...data.user, loggedInAt: Date.now() })
      window.dispatchEvent(new CustomEvent('stockwise-auth-changed'))
    }
    return { success: true, user: data.user }
  } catch (err) {
    return { success: false, error: err.message || 'Network error' }
  }
}

/** Change password - requires current password */
export async function changePassword(email, currentPassword, newPassword) {
  if (!email?.trim() || !currentPassword || !newPassword) {
    return { success: false, error: 'All fields are required' }
  }
  if (newPassword.length < 6) {
    return { success: false, error: 'New password must be at least 6 characters' }
  }
  try {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        currentPassword,
        newPassword,
      }),
    })
    const data = await parseJsonResponse(res)
    if (!res.ok) {
      return { success: false, error: data?.error || 'Password change failed' }
    }
    return { success: true, message: data.message }
  } catch (err) {
    return { success: false, error: err.message || 'Network error' }
  }
}

/** Sign out - clear local session */
export function logout() {
  try {
    localStorage.removeItem(AUTH_KEY)
    window.dispatchEvent(new CustomEvent('stockwise-auth-changed'))
    return true
  } catch (e) {
    return false
  }
}

function persistUser(user) {
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user))
  } catch (e) {
    console.warn('Failed to persist user:', e)
  }
}

/** Get current user from localStorage */
export function getCurrentUser() {
  try {
    const stored = localStorage.getItem(AUTH_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch (e) {
    console.warn('Failed to load auth:', e)
  }
  return null
}

/** Initialize auth on app load */
export async function initAuth() {
  return getCurrentUser()
}

export const isAuthenticated = () => !!getCurrentUser()
