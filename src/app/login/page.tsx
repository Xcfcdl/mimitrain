"use client"

import { useState, useEffect } from "react"
import { LoginForm } from "@/components/login-form"

interface AuthStatus {
  hasUsers: boolean
}

export default function LoginPage() {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [needsActivation, setNeedsActivation] = useState(false)

  // 检查系统状态
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        // 这里应该调用实际的 API
        // const response = await fetch('/api/auth/status')
        // const data = await response.json()
        
        // 模拟 API 调用
        const mockData: AuthStatus = { hasUsers: false }
        setAuthStatus(mockData)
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
        console.log('Creating super admin:', data)
        // const response = await fetch('/api/auth/create-admin', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify(data)
        // })
        
        // 模拟成功
        alert('超级管理员账户创建成功！')
        return
      }

      // 普通登录流程
      console.log('Login attempt:', data)
      // const response = await fetch('/api/auth/login', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(data)
      // })

      // 模拟不同的响应情况
      if (data.email === 'test@example.com' && !data.activationCode) {
        setNeedsActivation(true)
        setError('账号未激活，请输入激活码')
        return
      }

      if (data.email === 'invalid@example.com') {
        setError('邮箱或密码错误')
        return
      }

      // 模拟成功登录
      alert('登录成功！')
      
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