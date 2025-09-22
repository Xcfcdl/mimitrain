"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  Play, 
  Pause, 
  Trash2,
  RefreshCw
} from "lucide-react"

interface TaskItem {
  id: string
  type: 'file_upload' | 'batch_process' | 'data_export' | 'data_import'
  status: 'pending' | 'running' | 'completed' | 'failed' | 'paused'
  progress: number
  title: string
  description: string
  createdAt: string
  startedAt?: string
  completedAt?: string
  error?: string
  metadata?: {
    fileCount?: number
    processedCount?: number
    totalSize?: number
    processedSize?: number
  }
}

interface TaskQueueProps {
  onTaskComplete?: (task: TaskItem) => void
  onTaskError?: (task: TaskItem, error: string) => void
}

export function TaskQueue({ onTaskComplete, onTaskError }: TaskQueueProps) {
  const [tasks, setTasks] = useState<TaskItem[]>([])
  const [isPolling, setIsPolling] = useState(true)
  const [loading, setLoading] = useState(true)

  // 轮询任务状态
  useEffect(() => {
    if (!isPolling) return

    const pollTasks = async () => {
      try {
        const response = await fetch('/api/admin/tasks')
        if (response.ok) {
          const tasksData = await response.json() as TaskItem[]
          setTasks(tasksData)
          
          // 检查完成的任务
          tasksData.forEach(task => {
            if (task.status === 'completed' && onTaskComplete) {
              onTaskComplete(task)
            } else if (task.status === 'failed' && onTaskError) {
              onTaskError(task, task.error || '未知错误')
            }
          })
        }
      } catch (error) {
        console.error('获取任务列表失败:', error)
      } finally {
        setLoading(false)
      }
    }

    pollTasks()
    const interval = setInterval(pollTasks, 2000) // 每2秒轮询一次

    return () => clearInterval(interval)
  }, [isPolling, onTaskComplete, onTaskError])

  const handleTaskAction = async (taskId: string, action: 'pause' | 'resume' | 'cancel') => {
    try {
      const response = await fetch(`/api/admin/tasks/${taskId}/${action}`, {
        method: 'POST'
      })
      
      if (response.ok) {
        // 立即更新本地状态
        setTasks(prev => prev.map(task => 
          task.id === taskId 
            ? { 
                ...task, 
                status: action === 'pause' ? 'paused' : 
                        action === 'resume' ? 'running' : 'failed'
              }
            : task
        ))
      }
    } catch (error) {
      console.error(`任务${action}操作失败:`, error)
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    try {
      const response = await fetch(`/api/admin/tasks/${taskId}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        setTasks(prev => prev.filter(task => task.id !== taskId))
      }
    } catch (error) {
      console.error('删除任务失败:', error)
    }
  }

  const getStatusIcon = (status: TaskItem['status']) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />
      case 'running':
        return <Loader2 className="h-4 w-4 animate-spin" />
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />
      case 'paused':
        return <Pause className="h-4 w-4 text-yellow-500" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const getStatusBadge = (status: TaskItem['status']) => {
    const variants = {
      pending: 'secondary',
      running: 'default',
      completed: 'default',
      failed: 'destructive',
      paused: 'secondary'
    } as const

    const labels = {
      pending: '等待中',
      running: '运行中',
      completed: '已完成',
      failed: '失败',
      paused: '已暂停'
    }

    return (
      <Badge variant={variants[status]}>
        {labels[status]}
      </Badge>
    )
  }

  const formatDuration = (startTime?: string, endTime?: string) => {
    if (!startTime) return '-'
    
    const start = new Date(startTime)
    const end = endTime ? new Date(endTime) : new Date()
    const duration = Math.floor((end.getTime() - start.getTime()) / 1000)
    
    if (duration < 60) return `${duration}秒`
    if (duration < 3600) return `${Math.floor(duration / 60)}分${duration % 60}秒`
    return `${Math.floor(duration / 3600)}时${Math.floor((duration % 3600) / 60)}分`
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            任务队列
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            加载任务列表中...
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              任务队列
            </CardTitle>
            <CardDescription>
              管理后台任务和批量操作
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPolling(!isPolling)}
          >
            {isPolling ? '停止轮询' : '开始轮询'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            暂无任务
          </div>
        ) : (
          <div className="space-y-4">
            {tasks.map((task) => (
              <Card key={task.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusIcon(task.status)}
                      <h4 className="font-medium">{task.title}</h4>
                      {getStatusBadge(task.status)}
                    </div>
                    
                    <p className="text-sm text-muted-foreground mb-3">
                      {task.description}
                    </p>
                    
                    {task.status === 'running' && (
                      <div className="mb-3">
                        <div className="flex justify-between text-sm mb-1">
                          <span>进度</span>
                          <span>{task.progress}%</span>
                        </div>
                        <Progress value={task.progress} className="h-2" />
                      </div>
                    )}
                    
                    {task.metadata && (
                      <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground mb-3">
                        {task.metadata.fileCount && (
                          <div>
                            文件数量: {task.metadata.processedCount || 0}/{task.metadata.fileCount}
                          </div>
                        )}
                        {task.metadata.totalSize && (
                          <div>
                            数据大小: {formatFileSize(task.metadata.processedSize || 0)}/{formatFileSize(task.metadata.totalSize)}
                          </div>
                        )}
                      </div>
                    )}
                    
                    <div className="flex gap-4 text-xs text-muted-foreground">
                      <span>创建: {new Date(task.createdAt).toLocaleString()}</span>
                      {task.startedAt && (
                        <span>耗时: {formatDuration(task.startedAt, task.completedAt)}</span>
                      )}
                    </div>
                    
                    {task.error && (
                      <Alert className="mt-3">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{task.error}</AlertDescription>
                      </Alert>
                    )}
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    {task.status === 'running' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTaskAction(task.id, 'pause')}
                      >
                        <Pause className="h-4 w-4" />
                      </Button>
                    )}
                    
                    {task.status === 'paused' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTaskAction(task.id, 'resume')}
                      >
                        <Play className="h-4 w-4" />
                      </Button>
                    )}
                    
                    {(task.status === 'completed' || task.status === 'failed') && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteTask(task.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}