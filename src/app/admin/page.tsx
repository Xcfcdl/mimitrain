"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Users, Key, BarChart3, Plus, MoreHorizontal, UserCheck, UserX, Trash2, Home, Settings, LogOut, Database, Search, Filter, Download, Copy, Check, Upload, FileText, Activity, AlertCircle, CheckCircle, Clock, Music, Tags } from "lucide-react"

import { FileUpload } from "@/components/file-upload"
import DataExport from "@/components/data-export"
import { TaskQueue } from "@/components/task-queue"
import { SuperAdminOnly } from "@/components/permission-gate"
import { PodcastBatchUpload } from "@/components/podcast-batch-upload"
import { PodcastSeriesManager } from "@/components/podcast-series-manager"
import { useSeriesStore } from "@/store/seriesStore"
import { refreshAppCache, refreshAfterUpload, getCacheRefreshHandlers } from "@/lib/cache-refresh"

interface User {
  id: string
  email: string
  role: string
  isActive: boolean
  createdAt: string
}

interface ActivationCode {
  code: string
  isUsed: boolean
  usedByUserId?: string
  usedAt?: string
  createdAt: string
}

interface Stats {
  totalUsers: number
  activeUsers: number
  totalMaterials: number
  totalActivationCodes: number
  usedActivationCodes: number
  actualCodesCount?: number
  actualUsedCount?: number
}

interface AudioMaterial {
  id: string
  userId: string
  categoryId: string
  title: string
  description: string
  difficulty: string
  durationSeconds: number
  status: string
  createdAt: string
  updatedAt: string
  category?: Category
  user?: User
  tags?: Tag[]
}

interface Category {
  id: string
  type: string
  name: string
  description: string
  createdAt: string
}

interface Tag {
  id: string
  name: string
  description: string
  color: string
  createdAt: string
}

interface TrainingSession {
  id: string
  userId: string
  materialId: string
  trainingMode: string
  durationSeconds: number
  completionRate: number
  startedAt: string
  completedAt?: string
  user?: User
  material?: AudioMaterial
}

interface OperationLog {
  id: string
  userId: string
  userName: string
  action: string
  resource: string
  details: string
  timestamp: string
  ipAddress: string
  userAgent: string
  status: 'success' | 'failed'
}

interface SystemStats {
  totalUsers: number
  totalMaterials: number
  totalUploads: number
  totalExports: number
  storageUsed: number
  storageLimit: number
}

export default function AdminDashboard() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [activationCodes, setActivationCodes] = useState<ActivationCode[]>([])
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    activeUsers: 0,
    totalMaterials: 0,
    totalActivationCodes: 0,
    usedActivationCodes: 0
  })
  const [isGeneratingCode, setIsGeneratingCode] = useState(false)
  const [newCodeCount, setNewCodeCount] = useState(1)
  const [activeTab, setActiveTab] = useState("overview")
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; role: string } | null>(null)
  const [audioMaterials, setAudioMaterials] = useState<AudioMaterial[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [trainingSessions, setTrainingSessions] = useState<TrainingSession[]>([])
  const [selectedTable, setSelectedTable] = useState("audioMaterials")
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedTag, setSelectedTag] = useState('')
  const [selectedUser, setSelectedUser] = useState('')
  const [filterType, setFilterType] = useState("all")
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  
  // 数据管理相关状态
  const [operationLogs, setOperationLogs] = useState<OperationLog[]>([])
  const [systemStats, setSystemStats] = useState<SystemStats>({
    totalUsers: 0,
    totalMaterials: 0,
    totalUploads: 0,
    totalExports: 0,
    storageUsed: 0,
    storageLimit: 0
  })
  const [dataManagementTab, setDataManagementTab] = useState("upload")

  // 检查认证状态
  useEffect(() => {
    const token = localStorage.getItem('token')
    const user = localStorage.getItem('user')
    if (!token) {
      router.push('/login')
      return
    }
    if (user) {
      setCurrentUser(JSON.parse(user))
    }
  }, [])

  useEffect(() => {
    fetchData()
    loadSystemStats()
    loadOperationLogs()
  }, [])

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      }

      // 获取用户列表
      const usersResponse = await fetch('/api/admin/users', { headers })
      if (usersResponse.ok) {
        const usersData = await usersResponse.json() as User[]
        setUsers(usersData)
      }

      // 获取激活码列表
      const codesResponse = await fetch('/api/admin/activation-codes', { headers })
      if (codesResponse.ok) {
        const codesData = await codesResponse.json() as ActivationCode[]
        setActivationCodes(codesData)
      }

      // 获取统计数据
      const statsResponse = await fetch('/api/admin/stats', { headers })
      if (statsResponse.ok) {
        const statsData = await statsResponse.json() as Stats
        setStats(statsData)
      }

      // 获取音频材料数据
      const materialsResponse = await fetch('/api/admin/podcast/audio-materials', { headers })
      if (materialsResponse.ok) {
        const materialsData = await materialsResponse.json() as AudioMaterial[]
        setAudioMaterials(materialsData)
      }

      // 获取分类数据
      const categoriesResponse = await fetch('/api/admin/podcast/categories', { headers })
      if (categoriesResponse.ok) {
        const categoriesData = await categoriesResponse.json() as Category[]
        setCategories(categoriesData)
      }

      // 获取标签数据
      const tagsResponse = await fetch('/api/admin/podcast/tags', { headers })
      if (tagsResponse.ok) {
        const tagsData = await tagsResponse.json() as Tag[]
        setTags(tagsData)
      }

      // 获取训练会话数据
      const sessionsResponse = await fetch('/api/admin/podcast/training-sessions', { headers })
      if (sessionsResponse.ok) {
        const sessionsData = await sessionsResponse.json() as TrainingSession[]
        setTrainingSessions(sessionsData)
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    }
  }

  const generateActivationCodes = async () => {
    setIsGeneratingCode(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/admin/activation-codes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({ count: newCodeCount }),
      })

      if (response.ok) {
        await fetchData()
        setNewCodeCount(1)
      }
    } catch (error) {
      console.error('Failed to generate activation codes:', error)
    } finally {
      setIsGeneratingCode(false)
    }
  }

  const exportActivationCodes = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/admin/activation-codes/export', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'activation-codes.csv'
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('Failed to export activation codes:', error)
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedCode(text)
      setTimeout(() => setCopiedCode(null), 2000)
    } catch (error) {
      console.error('Failed to copy to clipboard:', error)
    }
  }

  const toggleUserStatus = async (userId: string, isActive: boolean) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({ isActive: !isActive }),
      })

      if (response.ok) {
        await fetchData()
      }
    } catch (error) {
      console.error('Failed to toggle user status:', error)
    }
  }

  const deleteUser = async (userId: string) => {
    if (!confirm('确定要删除这个用户吗？此操作不可撤销。')) {
      return
    }

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      })

      if (response.ok) {
        await fetchData()
      }
    } catch (error) {
      console.error('Failed to delete user:', error)
    }
  }

  const deleteActivationCode = async (code: string) => {
    if (!confirm('确定要删除这个激活码吗？')) {
      return
    }

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/admin/activation-codes/${code}`, {
        method: 'DELETE',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      })

      if (response.ok) {
        await fetchData()
      }
    } catch (error) {
      console.error('Failed to delete activation code:', error)
    }
  }

  // 数据管理相关函数
  const loadSystemStats = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      }
      
      const response = await fetch('/api/admin/stats', { headers })
      if (response.ok) {
        const stats = await response.json() as SystemStats
        setSystemStats(stats)
      }
    } catch (error) {
      console.error('加载系统统计失败:', error)
    }
  }

  const loadOperationLogs = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      }
      
      const response = await fetch('/api/admin/logs', { headers })
      if (response.ok) {
        const logs = await response.json() as OperationLog[]
        setOperationLogs(logs)
      }
    } catch (error) {
      console.error('加载操作日志失败:', error)
    }
  }

  const handleUploadComplete = async (files: any[]) => {
    try {
      // 使用新的缓存刷新机制
      await refreshAfterUpload('audio', { files });
      loadOperationLogs();
      loadSystemStats();
      fetchData();
    } catch (error) {
      console.error('上传后缓存刷新失败:', error);
      // 降级到旧的方式
      try {
        const { invalidateAllMaterials } = useSeriesStore.getState();
        invalidateAllMaterials();
      } catch (e) {
        console.error("失效系列材料缓存失败:", e);
      }
    }
  }

  const handleBatchUploadComplete = async (results: { totalFiles: number; processedFiles: number }) => {
    try {
      console.log(`批量上传完成: 处理了 ${results.processedFiles}/${results.totalFiles} 个文件`);
      // 使用新的缓存刷新机制
      await refreshAfterUpload('batch', results);
      loadOperationLogs();
      loadSystemStats();
      fetchData();
    } catch (error) {
      console.error('批量上传后缓存刷新失败:', error);
      // 降级到旧的方式
      try {
        const { invalidateAllMaterials } = useSeriesStore.getState();
        invalidateAllMaterials();
      } catch (e) {
        console.error("失效系列材料缓存失败:", e);
      }
    }
  }

  const handleBatchUploadError = (error: string) => {
    console.error('批量上传失败:', error);
    loadOperationLogs();
  }

  const handleUploadError = (error: string) => {
    console.error('上传失败:', error)
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getOperationIcon = (action: string) => {
    if (action.includes('登录')) return <Users className="h-4 w-4" />
    if (action.includes('导出')) return <Download className="h-4 w-4" />
    if (action.includes('上传')) return <Upload className="h-4 w-4" />
    if (action.includes('删除')) return <AlertCircle className="h-4 w-4" />
    if (action.includes('导入')) return <Database className="h-4 w-4" />
    return <FileText className="h-4 w-4" />
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'failed': return <AlertCircle className="h-4 w-4 text-red-500" />
      case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />
      default: return <Clock className="h-4 w-4" />
    }
  }

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token')
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      router.push('/login')
    }
  }

  const sidebarItems = [
    { id: "overview", label: "概览", icon: Home },
    { id: "users", label: "用户管理", icon: Users },
    { id: "codes", label: "激活码管理", icon: Key },
    { id: "data-management", label: "数据管理", icon: Database },
    { id: "settings", label: "系统设置", icon: Settings },
  ]

  return (
    <div className="flex h-screen bg-gray-50">
      {/* 侧边栏 */}
      <div className="w-64 bg-white shadow-sm border-r flex flex-col">
        {/* 顶部标题 */}
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-gray-900">管理控制台</h1>
          <p className="text-sm text-gray-500 mt-1">超级管理员</p>
        </div>

        {/* 导航菜单 */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {sidebarItems.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.id}>
                  <button
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                      activeTab === item.id
                        ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* 底部用户信息 */}
        <div className="p-4 border-t">
          <div className="flex items-center space-x-3 mb-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src="" alt={currentUser?.email || ''} />
              <AvatarFallback className="bg-blue-100 text-blue-700">
                {currentUser?.email?.charAt(0).toUpperCase() || 'A'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {currentUser?.email || '管理员'}
              </p>
              <p className="text-xs text-gray-500">
                {currentUser?.role === 'super_admin' ? '超级管理员' : '管理员'}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start text-gray-600 hover:text-gray-900"
          >
            <LogOut className="mr-2 h-4 w-4" />
            退出登录
          </Button>
        </div>
      </div>

      {/* 主内容区域 */}
      <div className="flex-1 overflow-auto">
        <div className="p-6">
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">系统概览</h2>
                <p className="text-gray-600 mt-1">查看系统整体运行状况和关键指标</p>
              </div>

              {/* 统计卡片 */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">总用户数</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalUsers}</div>
                    <p className="text-xs text-muted-foreground">
                      活跃用户: {stats.activeUsers}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">训练材料</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalMaterials}</div>
                    <p className="text-xs text-muted-foreground">
                      总上传数量
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">激活码</CardTitle>
                    <Key className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalActivationCodes}</div>
                    <p className="text-xs text-muted-foreground">
                      已使用: {stats.usedActivationCodes}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">使用率</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {stats.totalActivationCodes > 0 
                        ? Math.round((stats.usedActivationCodes / stats.totalActivationCodes) * 100)
                        : 0}%
                    </div>
                    <p className="text-xs text-muted-foreground">
                      激活码使用率
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {activeTab === "users" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">用户管理</h2>
                <p className="text-gray-600 mt-1">管理系统中的所有用户账户</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>用户列表</CardTitle>
                  <CardDescription>
                    管理系统中的所有用户账户
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>邮箱</TableHead>
                        <TableHead>角色</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead>注册时间</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">{user.email}</TableCell>
                          <TableCell>
                            <Badge variant={user.role === 'super_admin' ? 'default' : 'secondary'}>
                              {user.role === 'super_admin' ? '超级管理员' : '普通用户'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={user.isActive ? 'default' : 'destructive'}>
                              {user.isActive ? '活跃' : '未激活'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                          </TableCell>
                          <TableCell>
                            {user.id !== currentUser?.id ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => toggleUserStatus(user.id, user.isActive)}
                                  >
                                    {user.isActive ? (
                                      <>
                                        <UserX className="mr-2 h-4 w-4" />
                                        停用用户
                                      </>
                                    ) : (
                                      <>
                                        <UserCheck className="mr-2 h-4 w-4" />
                                        激活用户
                                      </>
                                    )}
                                  </DropdownMenuItem>
                                  {user.role !== 'super_admin' && (
                                    <DropdownMenuItem
                                      onClick={() => deleteUser(user.id)}
                                      className="text-destructive"
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      删除用户
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            ) : (
                              <span className="text-sm text-gray-500">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "codes" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">激活码管理</h2>
                <p className="text-gray-600 mt-1">生成和管理用户激活码</p>
              </div>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>激活码管理</CardTitle>
                      <CardDescription>
                        生成和管理用户激活码
                      </CardDescription>
                      <div className="flex gap-4 mt-2 flex-wrap">
                        <div className="text-sm text-muted-foreground">
                          统计总数: <span className="font-medium text-foreground">{stats.totalActivationCodes}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          实际总数: <span className="font-medium text-foreground">{stats.actualCodesCount || 'N/A'}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          前端列表: <span className="font-medium text-foreground">{activationCodes.length}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          统计已用: <span className="font-medium text-foreground">{stats.usedActivationCodes}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          实际已用: <span className="font-medium text-foreground">{stats.actualUsedCount || 'N/A'}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          在库: <span className="font-medium text-foreground">{stats.totalActivationCodes - stats.usedActivationCodes}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={exportActivationCodes}
                      >
                        <Download className="mr-2 h-4 w-4" />
                        导出CSV
                      </Button>
                      <Dialog>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="mr-2 h-4 w-4" />
                          生成激活码
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>生成新的激活码</DialogTitle>
                          <DialogDescription>
                            指定要生成的激活码数量
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="count">数量</Label>
                            <Input
                              id="count"
                              type="number"
                              min="1"
                              max="100"
                              value={newCodeCount}
                              onChange={(e) => setNewCodeCount(parseInt(e.target.value) || 1)}
                            />
                          </div>
                          <Button 
                            onClick={generateActivationCodes}
                            disabled={isGeneratingCode}
                            className="w-full"
                          >
                            {isGeneratingCode ? '生成中...' : '生成激活码'}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>激活码</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead>使用者</TableHead>
                        <TableHead>使用时间</TableHead>
                        <TableHead>创建时间</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activationCodes.map((code) => (
                        <TableRow key={code.code}>
                          <TableCell className="font-mono">
                            <div className="flex items-center gap-2">
                              <span className="truncate max-w-[200px]" title={code.code}>
                                {code.code}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(code.code)}
                                className={`h-6 w-6 p-0 transition-colors ${
                                  copiedCode === code.code 
                                    ? 'text-green-600 hover:text-green-700' 
                                    : 'hover:text-blue-600'
                                }`}
                              >
                                {copiedCode === code.code ? (
                                  <Check className="h-3 w-3" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={code.isUsed ? 'secondary' : 'default'}>
                              {code.isUsed ? '已使用' : '未使用'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {code.usedByUserId ? (
                              users.find(u => u.id === code.usedByUserId)?.email || code.usedByUserId
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            {code.usedAt ? new Date(code.usedAt).toLocaleDateString('zh-CN') : '-'}
                          </TableCell>
                          <TableCell>
                            {new Date(code.createdAt).toLocaleDateString('zh-CN')}
                          </TableCell>
                          <TableCell>
                            {!code.isUsed && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteActivationCode(code.code)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "data-management" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">数据管理</h2>
                <p className="text-gray-600 mt-1">查看和管理系统中的所有数据表</p>
              </div>

              <div className="flex items-center space-x-4 mb-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="搜索数据..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Filter className="h-4 w-4 text-gray-400" />
                  <select
                    value={selectedTable}
                    onChange={(e) => setSelectedTable(e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                  >
                    <option value="audioMaterials">音频材料</option>
                    <option value="categories">分类</option>
                    <option value="tags">标签</option>
                    <option value="trainingSessions">训练会话</option>
                  </select>
                </div>
                {selectedTable === "audioMaterials" && (
                  <>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                    >
                      <option value="">所有分类</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={selectedTag}
                      onChange={(e) => setSelectedTag(e.target.value)}
                      className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                    >
                      <option value="">所有标签</option>
                      {tags.map((tag) => (
                        <option key={tag.id} value={tag.id}>
                          {tag.name}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                {selectedTable === "trainingSessions" && (
                  <select
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                  >
                    <option value="">所有用户</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.email}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedTable === "audioMaterials" && (
                <Card>
                  <CardHeader>
                    <CardTitle>音频材料</CardTitle>
                    <CardDescription>
                      系统中的所有音频训练材料
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>标题</TableHead>
                          <TableHead>分类</TableHead>
                          <TableHead>难度</TableHead>
                          <TableHead>时长</TableHead>
                          <TableHead>状态</TableHead>
                          <TableHead>上传者</TableHead>
                          <TableHead>创建时间</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {audioMaterials
                          .filter(material => 
                            (!selectedCategory || material.categoryId === selectedCategory) &&
                            (!selectedTag || material.tags?.some(tag => tag.id === selectedTag)) &&
                            (!searchTerm || material.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             material.description.toLowerCase().includes(searchTerm.toLowerCase()))
                          )
                          .map((material) => (
                            <TableRow key={material.id}>
                              <TableCell className="font-medium">{material.title}</TableCell>
                              <TableCell>
                                <Badge variant="outline">
                                  {material.category?.name || '未分类'}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant={
                                  material.difficulty === 'beginner' ? 'default' :
                                  material.difficulty === 'intermediate' ? 'secondary' : 'destructive'
                                }>
                                  {material.difficulty === 'beginner' ? '初级' :
                                   material.difficulty === 'intermediate' ? '中级' : '高级'}
                                </Badge>
                              </TableCell>
                              <TableCell>{Math.floor(material.durationSeconds / 60)}分{material.durationSeconds % 60}秒</TableCell>
                              <TableCell>
                                <Badge variant={material.status === 'published' ? 'default' : 'secondary'}>
                                  {material.status === 'published' ? '已发布' : '草稿'}
                                </Badge>
                              </TableCell>
                              <TableCell>{material.user?.email || '未知'}</TableCell>
                              <TableCell>
                                {new Date(material.createdAt).toLocaleDateString('zh-CN')}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}

              {selectedTable === "categories" && (
                <Card>
                  <CardHeader>
                    <CardTitle>分类管理</CardTitle>
                    <CardDescription>
                      系统中的所有内容分类
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>名称</TableHead>
                          <TableHead>类型</TableHead>
                          <TableHead>描述</TableHead>
                          <TableHead>创建时间</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {categories
                          .filter(category => 
                            !searchTerm || category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            category.description.toLowerCase().includes(searchTerm.toLowerCase())
                          )
                          .map((category) => (
                            <TableRow key={category.id}>
                              <TableCell className="font-medium">{category.name}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{category.type}</Badge>
                              </TableCell>
                              <TableCell>{category.description}</TableCell>
                              <TableCell>
                                {new Date(category.createdAt).toLocaleDateString('zh-CN')}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}

              {selectedTable === "tags" && (
                <Card>
                  <CardHeader>
                    <CardTitle>标签管理</CardTitle>
                    <CardDescription>
                      系统中的所有内容标签
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>名称</TableHead>
                          <TableHead>颜色</TableHead>
                          <TableHead>描述</TableHead>
                          <TableHead>创建时间</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tags
                          .filter(tag => 
                            !searchTerm || tag.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            tag.description.toLowerCase().includes(searchTerm.toLowerCase())
                          )
                          .map((tag) => (
                            <TableRow key={tag.id}>
                              <TableCell className="font-medium">{tag.name}</TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  <div 
                                    className="w-4 h-4 rounded-full border"
                                    style={{ backgroundColor: tag.color }}
                                  />
                                  <span className="text-sm text-gray-600">{tag.color}</span>
                                </div>
                              </TableCell>
                              <TableCell>{tag.description}</TableCell>
                              <TableCell>
                                {new Date(tag.createdAt).toLocaleDateString('zh-CN')}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}

              {selectedTable === "trainingSessions" && (
                <Card>
                  <CardHeader>
                    <CardTitle>训练会话</CardTitle>
                    <CardDescription>
                      用户的训练会话记录
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>用户</TableHead>
                          <TableHead>材料</TableHead>
                          <TableHead>训练模式</TableHead>
                          <TableHead>时长</TableHead>
                          <TableHead>完成率</TableHead>
                          <TableHead>开始时间</TableHead>
                          <TableHead>完成时间</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {trainingSessions
                          .filter(session => 
                            (!selectedUser || session.userId === selectedUser) &&
                            (!searchTerm || 
                             session.user?.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             session.material?.title.toLowerCase().includes(searchTerm.toLowerCase()))
                          )
                          .map((session) => (
                            <TableRow key={session.id}>
                              <TableCell>{session.user?.email || '未知用户'}</TableCell>
                              <TableCell className="font-medium">
                                {session.material?.title || '未知材料'}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">{session.trainingMode}</Badge>
                              </TableCell>
                              <TableCell>
                                {Math.floor(session.durationSeconds / 60)}分{session.durationSeconds % 60}秒
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  <div className="w-16 bg-gray-200 rounded-full h-2">
                                    <div 
                                      className="bg-blue-600 h-2 rounded-full" 
                                      style={{ width: `${session.completionRate}%` }}
                                    />
                                  </div>
                                  <span className="text-sm">{session.completionRate}%</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                {new Date(session.startedAt).toLocaleDateString('zh-CN')}
                              </TableCell>
                              <TableCell>
                                {session.completedAt 
                                  ? new Date(session.completedAt).toLocaleDateString('zh-CN')
                                  : '未完成'
                                }
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {activeTab === "settings" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">系统设置</h2>
                <p className="text-gray-600 mt-1">配置系统参数和选项</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>系统配置</CardTitle>
                  <CardDescription>
                    系统设置功能正在开发中...
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-500">更多设置选项即将推出</p>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "data-management" && (
            <SuperAdminOnly user={currentUser ? { ...currentUser, permissions: [] as string[], role: currentUser.role as "user" | "admin" | "super_admin" } : null}>
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">数据管理中心</h2>
                    <p className="text-gray-600 mt-1">
                      管理系统数据，包括文件上传、数据导入导出和操作监控
                    </p>
                  </div>
                </div>

                {/* 系统统计概览 */}
                {systemStats && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">总用户数</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{systemStats.totalUsers}</div>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">音频材料</CardTitle>
                        <Music className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{systemStats.totalMaterials}</div>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">文件上传</CardTitle>
                        <Upload className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{systemStats.totalUploads}</div>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">存储使用</CardTitle>
                        <Database className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {formatFileSize(systemStats.storageUsed)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          / {formatFileSize(systemStats.storageLimit)}
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* 主要功能区域 */}
                <Tabs value={dataManagementTab} onValueChange={setDataManagementTab} className="space-y-4">
                  <div className="border-b">
                    <div className="flex space-x-8">
                      <button
                        onClick={() => setDataManagementTab("upload")}
                        className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                          dataManagementTab === "upload"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        <Upload className="h-4 w-4" />
                        文件上传
                      </button>
                      <button
                        onClick={() => setDataManagementTab("export")}
                        className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                          dataManagementTab === "export"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        <Download className="h-4 w-4" />
                        数据导出
                      </button>
                      <button
                        onClick={() => setDataManagementTab("tasks")}
                        className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                          dataManagementTab === "tasks"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        <Activity className="h-4 w-4" />
                        任务队列
                      </button>
                      <button
                        onClick={() => setDataManagementTab("logs")}
                        className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                          dataManagementTab === "logs"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        <Activity className="h-4 w-4" />
                        操作日志
                      </button>
                      <button
                        onClick={() => setDataManagementTab("podcast")}
                        className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                          dataManagementTab === "podcast"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        <Music className="h-4 w-4" />
                        播客管理
                      </button>
                    </div>
                  </div>

                  {dataManagementTab === "upload" && (
                    <div className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>文件上传与导入</CardTitle>
                          <CardDescription>
                            上传音频文件、字幕文件等，系统将自动解析并创建相关数据记录
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div>
                              <h3 className="text-lg font-semibold mb-3">音频文件上传</h3>
                              <FileUpload
                                fileType="audio"
                                multiple={true}
                                maxSize={100}
                                onUploadComplete={handleUploadComplete}
                                onUploadError={handleUploadError}
                              />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold mb-3">字幕文件上传</h3>
                              <FileUpload
                                fileType="subtitle"
                                multiple={true}
                                maxSize={10}
                                onUploadComplete={handleUploadComplete}
                                onUploadError={handleUploadError}
                              />
                            </div>
                          </div>
                          
                          <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                              支持的音频格式：MP3, WAV, M4A, OGG | 支持的字幕格式：SRT, VTT, ASS, SSA
                            </AlertDescription>
                          </Alert>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {dataManagementTab === "export" && (
                    <div className="space-y-4">
                      <DataExport />
                    </div>
                  )}

                  {dataManagementTab === "tasks" && (
                    <div className="space-y-4">
                      <SuperAdminOnly 
                        user={currentUser ? { ...currentUser, permissions: [] as string[], role: currentUser.role as "user" | "admin" | "super_admin" } : null}
                        fallback={
                          <Card>
                            <CardContent className="pt-6">
                              <div className="text-center text-muted-foreground">
                                只有超级管理员可以访问任务队列管理
                              </div>
                            </CardContent>
                          </Card>
                        }
                      >
                        <TaskQueue 
                          onTaskComplete={(task) => {
                            console.log('任务完成:', task)
                          }}
                          onTaskError={(task, error) => {
                            console.error('任务失败:', task, error)
                          }}
                        />
                      </SuperAdminOnly>
                    </div>
                  )}

                  {dataManagementTab === "logs" && (
                    <div className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>操作日志</CardTitle>
                          <CardDescription>
                            系统操作记录，包括文件上传、数据导入导出等活动
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {operationLogs.length === 0 ? (
                              <p className="text-center text-muted-foreground py-8">
                                暂无操作记录
                              </p>
                            ) : (
                              operationLogs.map(log => (
                                <div key={log.id} className="flex items-center justify-between p-4 border rounded-lg">
                                  <div className="flex items-center gap-3">
                                    {getOperationIcon(log.action)}
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-medium">{log.action}</span>
                                        <Badge variant="outline" className="text-xs">
                                          {log.resource}
                                        </Badge>
                                      </div>
                                      <p className="text-sm text-muted-foreground">
                                        {log.userName} • {new Date(log.timestamp).toLocaleString()}
                                      </p>
                                      {log.details && (
                                        <p className="text-xs text-muted-foreground mt-1">
                                          {log.details}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {getStatusIcon(log.status)}
                                    <Badge 
                                      variant={log.status === 'success' ? 'default' : 
                                              log.status === 'failed' ? 'destructive' : 'secondary'}
                                    >
                                      {log.status === 'success' ? '成功' : 
                                       log.status === 'failed' ? '失败' : '处理中'}
                                    </Badge>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {dataManagementTab === "podcast" && (
                    <div className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>播客批量上传</CardTitle>
                          <CardDescription>
                            从U盘或本地目录批量导入播客音频文件和转录数据
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          <PodcastBatchUpload
                            onUploadComplete={handleBatchUploadComplete}
                            onUploadError={handleBatchUploadError}
                          />
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader>
                          <CardTitle>播客系列管理</CardTitle>
                          <CardDescription>
                            查看和管理已导入的播客系列和集数
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <PodcastSeriesManager />
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </Tabs>
              </div>
            </SuperAdminOnly>
          )}
        </div>
      </div>
    </div>
  )
}