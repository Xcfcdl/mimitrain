"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Upload, 
  Download, 
  Database, 
  FileText, 
  Activity, 
  AlertCircle, 
  CheckCircle,
  Clock,
  Users,
  Music,
  Tags
} from "lucide-react"

import { FileUpload } from "@/components/file-upload"
import DataExport from "@/components/data-export"
import { TaskQueue } from "@/components/task-queue"
import { SuperAdminOnly } from "@/components/permission-gate"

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

export default function DataManagementPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("upload")
  const [operationLogs, setOperationLogs] = useState<OperationLog[]>([])
  const [systemStats, setSystemStats] = useState<SystemStats>({
    totalUsers: 0,
    totalMaterials: 0,
    totalUploads: 0,
    totalExports: 0,
    storageUsed: 0,
    storageLimit: 0
  })
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; role: string } | null>(null)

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
    loadSystemStats()
    loadOperationLogs()
  }, [])

  const loadSystemStats = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      }
      
      const response = await fetch('http://localhost:8787/api/admin/stats', { headers })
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
      
      const response = await fetch('http://localhost:8787/api/admin/logs', { headers })
      if (response.ok) {
        const logs = await response.json() as OperationLog[]
        setOperationLogs(logs)
      }
    } catch (error) {
      console.error('加载操作日志失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUploadComplete = (files: any[]) => {
    // 刷新操作日志
    loadOperationLogs()
    loadSystemStats()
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <SuperAdminOnly user={currentUser ? { ...currentUser, permissions: [] as string[], role: currentUser.role as "user" | "admin" | "super_admin" } : null}>
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">数据管理中心</h1>
            <p className="text-muted-foreground mt-2">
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
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="upload" className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            文件上传
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            数据导出
          </TabsTrigger>
          <TabsTrigger value="tasks" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            任务队列
          </TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            操作日志
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-4">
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
        </TabsContent>

        <TabsContent value="export" className="space-y-4">
          <DataExport />
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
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
                // 可以在这里添加通知或其他处理逻辑
              }}
              onTaskError={(task, error) => {
                console.error('任务失败:', task, error)
                // 可以在这里添加错误处理逻辑
              }}
            />
          </SuperAdminOnly>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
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
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>系统设置</CardTitle>
              <CardDescription>
                配置系统参数和导入模板
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    系统设置功能正在开发中，敬请期待
                  </AlertDescription>
                </Alert>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      </div>
    </SuperAdminOnly>
  )
}