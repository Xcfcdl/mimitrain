"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Eye, EyeOff, Loader2 } from "lucide-react"

interface LoginFormProps {
  onSubmit: (_data: { email: string; password: string; activationCode?: string }) => Promise<void>
  isLoading?: boolean
  error?: string
  needsActivation?: boolean
  isFirstUser?: boolean
}

export function LoginForm({ 
  onSubmit, 
  isLoading = false, 
  error, 
  needsActivation = false,
  isFirstUser = false 
}: LoginFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [activationCode, setActivationCode] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (isFirstUser && password !== confirmPassword) {
      return
    }
    
    await onSubmit({
      email,
      password,
      activationCode: activationCode || undefined
    })
  }

  const getTitle = () => {
    if (isFirstUser) return "创建超级管理员账户"
    if (needsActivation) return "账户激活"
    return "会员登录"
  }

  const getDescription = () => {
    if (isFirstUser) return "设置您的超级管理员账户以开始使用系统"
    if (needsActivation) return "请输入激活码来激活您的账户"
    return "输入您的邮箱和密码登录，或使用激活码注册新账户"
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">
            {getTitle()}
          </CardTitle>
          <CardDescription className="text-center">
            {getDescription()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">邮箱</Label>
              <Input
                id="email"
                type="email"
                placeholder="输入您的邮箱"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="输入您的密码"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            {isFirstUser && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">确认密码</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="再次输入密码"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={isLoading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={isLoading}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {password && confirmPassword && password !== confirmPassword && (
                  <p className="text-sm text-destructive">密码不匹配</p>
                )}
              </div>
            )}

            {(needsActivation || (!isFirstUser && !needsActivation)) && (
              <div className="space-y-2">
                <Label htmlFor="activationCode">
                  激活码 {needsActivation ? "" : "(可选)"}
                </Label>
                <Input
                  id="activationCode"
                  type="text"
                  placeholder="输入激活码"
                  value={activationCode}
                  onChange={(e) => setActivationCode(e.target.value)}
                  required={needsActivation}
                  disabled={isLoading}
                />
                {!needsActivation && (
                  <p className="text-xs text-muted-foreground">
                    如果您是新用户，请输入激活码进行注册
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md">
                {error}
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading || (isFirstUser && password !== confirmPassword)}
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isFirstUser ? "创建账户" : needsActivation ? "激活账户" : "登录"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
