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

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false
  })

  // 检查用户认证状态
  const checkAuthStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include'
      })

      if (response.ok) {
        const userData = await response.json()
        setAuthState({
          user: userData,
          isLoading: false,
          isAuthenticated: true
        })
      } else {
        setAuthState({
          user: null,
          isLoading: false,
          isAuthenticated: false
        })
      }
    } catch (error) {
      console.error('Failed to check auth status:', error)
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
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      })
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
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