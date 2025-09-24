"use client"

import { useState, useEffect, useCallback } from 'react'

export interface User {
  id: string
  email: string
  role: 'member' | 'super_admin'
  isActive: boolean
}

export interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
}

function isUser(payload: unknown): payload is User {
  if (!payload || typeof payload !== 'object') {
    return false
  }

  const candidate = payload as Partial<User>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.email === 'string' &&
    (candidate.role === 'member' || candidate.role === 'super_admin') &&
    typeof candidate.isActive === 'boolean'
  )
}

function getStoredAuth() {
  if (typeof window === 'undefined') {
    return { token: null as string | null, user: null as User | null }
  }

  const token = window.localStorage.getItem('token')
  const rawUser = window.localStorage.getItem('user')

  if (!rawUser) {
    return { token, user: null }
  }

  try {
    const parsed = JSON.parse(rawUser) as User
    return { token, user: parsed }
  } catch (error) {
    console.warn('Failed to parse stored user info, clearing cache', error)
    window.localStorage.removeItem('user')
    return { token, user: null }
  }
}

function clearStoredAuth() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem('token')
  window.localStorage.removeItem('user')
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>(() => {
    const stored = getStoredAuth()
    return {
      user: stored.user,
      isLoading: true,
      isAuthenticated: Boolean(stored.token && stored.user)
    }
  })

  // 检查用户认证状态
  const checkAuthStatus = useCallback(async () => {
    const stored = getStoredAuth()
    try {
      const headers: HeadersInit = {}
      if (stored.token) {
        headers['Authorization'] = `Bearer ${stored.token}`
      }

      const response = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
        headers
      })

      if (response.ok) {
        const payload = await response.json()
        if (!isUser(payload)) {
          console.warn('Invalid user payload received, clearing auth cache')
          clearStoredAuth()
          setAuthState({
            user: null,
            isLoading: false,
            isAuthenticated: false
          })
          return
        }

        const userData = payload
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('user', JSON.stringify(userData))
          if (stored.token) {
            window.localStorage.setItem('token', stored.token)
          }
        }

        setAuthState({
          user: userData,
          isLoading: false,
          isAuthenticated: true
        })
      } else {
        clearStoredAuth()
        setAuthState({
          user: null,
          isLoading: false,
          isAuthenticated: false
        })
      }
    } catch (error) {
      console.error('Failed to check auth status:', error)
      clearStoredAuth()
      setAuthState({
        user: null,
        isLoading: false,
        isAuthenticated: false
      })
    }
  }, [])

  // 登出
  const logout = useCallback(async () => {
    try {
      const stored = getStoredAuth()
      const headers: HeadersInit = {}
      if (stored.token) {
        headers['Authorization'] = `Bearer ${stored.token}`
      }

      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers
      })
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      clearStoredAuth()
      setAuthState({
        user: null,
        isLoading: false,
        isAuthenticated: false
      })
      // 重定向到首页
      window.location.href = '/'
    }
  }, [])

  // 页面加载时检查认证状态
  useEffect(() => {
    checkAuthStatus()
  }, [checkAuthStatus])

  return {
    ...authState,
    checkAuthStatus,
    logout,
    // 权限检查
    isSuperAdmin: authState.user?.role === 'super_admin',
    isMember: authState.user?.role === 'member'
  }
}
