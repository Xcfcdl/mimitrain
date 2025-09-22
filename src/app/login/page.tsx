"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { LoginForm } from "@/components/login-form"

interface AuthStatus {
  hasUsers: boolean
}

interface LoginResponse {
  token: string
  user: {
    id: string
    email: string
    role: string
  }
}

interface ErrorResponse {
  error: string
}

export default function LoginPage() {
  const router = useRouter()
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [needsActivation, setNeedsActivation] = useState(false)

  // 检查系统状态
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const response = await fetch('http://localhost:8787/api/auth/status')
        const data = await response.json() as AuthStatus
        setAuthStatus(data)
      } catch (err) {
        console.error('Failed to check auth status:', err)
        setError('无法连接到服务器')
      }
    }

    checkAuthStatus()
  }, [])

  const handleSubmit = async (data: { email: string; password: string; activationCode?: string }) => {
    setIsLoading(true)
    setError("")
    setNeedsActivation(false)

    try {
      if (!authStatus?.hasUsers) {
        // 创建超级管理员
        const response = await fetch('http://localhost:8787/api/auth/create-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: data.email, password: data.password })
        })

        if (!response.ok) {
          const errorData = await response.json() as ErrorResponse
          setError(errorData.error || '创建账户失败')
          return
        }

        const result = await response.json() as LoginResponse
        
        // 保存token到localStorage
        localStorage.setItem('token', result.token)
        localStorage.setItem('user', JSON.stringify(result.user))
        
        // 跳转到管理员dashboard
        router.push('/admin')
        return
      }

      // 普通登录流程
      let response = await fetch('http://localhost:8787/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      // 如果登录失败且提供了激活码，尝试注册新用户
      if (!response.ok && data.activationCode) {
        const loginError = await response.json() as ErrorResponse
        
        if (loginError.error?.includes('Invalid credentials')) {
          // 尝试注册新用户
          response = await fetch('http://localhost:8787/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
          })
        } else {
          // 如果不是凭据错误，直接处理错误
          if (loginError.error?.includes('activation')) {
            setNeedsActivation(true)
          }
          setError(loginError.error || '登录失败')
          return
        }
      }

      if (!response.ok) {
          const errorData = await response.json() as ErrorResponse
          
          if (errorData.error?.includes('activation')) {
            setNeedsActivation(true)
          }
          
          setError(errorData.error || '登录失败')
          return
        }

      const result = await response.json() as LoginResponse
      
      // 保存token到localStorage
      localStorage.setItem('token', result.token)
      localStorage.setItem('user', JSON.stringify(result.user))
      
      // 根据用户角色跳转
      if (result.user.role === 'super_admin') {
        router.push('/admin')
      } else {
        router.push('/dashboard') // 普通用户dashboard
      }
      
    } catch (err) {
      console.error('Login error:', err)
      setError('登录失败，请稍后重试')
    } finally {
      setIsLoading(false)
    }
  }

  if (authStatus === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">正在加载...</p>
        </div>
      </div>
    )
  }

  return (
    <LoginForm
      onSubmit={handleSubmit}
      isLoading={isLoading}
      error={error}
      needsActivation={needsActivation}
      isFirstUser={!authStatus.hasUsers}
    />
  )
}