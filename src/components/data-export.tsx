"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Download, Database, Archive, FileText, AlertCircle, CheckCircle } from "lucide-react"

export interface ExportOptions {
  format: 'sql' | 'json' | 'csv' | 'zip'
  tables: string[]
  includeFiles: boolean
  dateRange?: {
    start: Date
    end: Date
  }
  conditions?: Record<string, any>
}

export interface ExportTask {
  id: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  options: ExportOptions
  downloadUrl?: string
  error?: string
  createdAt: Date
  completedAt?: Date
  fileSize?: number
}

const availableTables = [
  { id: 'users', name: '用户数据', description: '用户账户和个人信息' },
  { id: 'audioMaterials', name: '音频材料', description: '音频文件和元数据' },
  { id: 'transcriptSegments', name: '字幕段落', description: '音频对应的文字内容' },
  { id: 'categories', name: '分类数据', description: '材料分类信息' },
  { id: 'tags', name: '标签数据', description: '标签和关联关系' },
  { id: 'trainingProgress', name: '学习进度', description: '用户学习记录' },
  { id: 'userSessions', name: '用户会话', description: '登录和活动记录' },
  { id: 'fileUploads', name: '文件上传记录', description: '文件上传历史' },
  { id: 'dataOperationLogs', name: '操作日志', description: '数据操作记录' }
]

export default function DataExport() {
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'sql',
    tables: [],
    includeFiles: false
  })
  const [currentTask, setCurrentTask] = useState<ExportTask | null>(null)
  const [exportHistory, setExportHistory] = useState<ExportTask[]>([])

  const handleTableSelection = (tableId: string, checked: boolean) => {
    setExportOptions(prev => ({
      ...prev,
      tables: checked 
        ? [...prev.tables, tableId]
        : prev.tables.filter(id => id !== tableId)
    }))
  }

  const selectAllTables = () => {
    setExportOptions(prev => ({
      ...prev,
      tables: availableTables.map(table => table.id)
    }))
  }

  const clearAllTables = () => {
    setExportOptions(prev => ({
      ...prev,
      tables: []
    }))
  }

  const startExport = async () => {
    if (exportOptions.tables.length === 0) {
      alert('请至少选择一个数据表')
      return
    }

    const task: ExportTask = {
      id: crypto.randomUUID(),
      status: 'pending',
      progress: 0,
      options: exportOptions,
      createdAt: new Date()
    }

    setCurrentTask(task)
    setExportHistory(prev => [task, ...prev])

    try {
      // 启动导出任务
      const response = await fetch('/api/admin/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(exportOptions)
      })

      if (!response.ok) {
        throw new Error('导出任务启动失败')
      }

      const { taskId } = await response.json() as { taskId: string }
      
      // 轮询任务状态
      pollTaskStatus(taskId)
    } catch (error) {
      const failedTask = {
        ...task,
        status: 'failed' as const,
        error: error instanceof Error ? error.message : '导出失败'
      }
      setCurrentTask(failedTask)
      updateTaskInHistory(failedTask)
    }
  }

  const pollTaskStatus = async (taskId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/admin/export/${taskId}`)
        if (!response.ok) {
          throw new Error('获取任务状态失败')
        }

        const taskStatus = await response.json() as {
          status: 'pending' | 'processing' | 'completed' | 'failed'
          progress: number
          downloadUrl?: string
          error?: string
          fileSize?: number
        }

        const updatedTask: ExportTask = {
          ...currentTask!,
          status: taskStatus.status,
          progress: taskStatus.progress,
          downloadUrl: taskStatus.downloadUrl,
          error: taskStatus.error,
          fileSize: taskStatus.fileSize,
          completedAt: taskStatus.status === 'completed' ? new Date() : undefined
        }

        setCurrentTask(updatedTask)
        updateTaskInHistory(updatedTask)

        if (taskStatus.status === 'completed' || taskStatus.status === 'failed') {
          clearInterval(pollInterval)
        }
      } catch (error) {
        console.error('轮询任务状态失败:', error)
        clearInterval(pollInterval)
      }
    }, 2000)
  }

  const updateTaskInHistory = (updatedTask: ExportTask) => {
    setExportHistory(prev => 
      prev.map(task => task.id === updatedTask.id ? updatedTask : task)
    )
  }

  const downloadFile = (downloadUrl: string, filename: string) => {
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'sql': return <Database className="h-4 w-4" />
      case 'json': return <FileText className="h-4 w-4" />
      case 'csv': return <FileText className="h-4 w-4" />
      case 'zip': return <Archive className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            数据导出
          </CardTitle>
          <CardDescription>
            导出数据库数据和文件，支持多种格式和自定义选项
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 导出格式选择 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">导出格式</label>
            <Select 
              value={exportOptions.format} 
              onValueChange={(value: 'sql' | 'json' | 'csv' | 'zip') => 
                setExportOptions(prev => ({ ...prev, format: value }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sql">SQL 数据库备份</SelectItem>
                <SelectItem value="json">JSON 格式</SelectItem>
                <SelectItem value="csv">CSV 表格</SelectItem>
                <SelectItem value="zip">ZIP 压缩包（包含文件）</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 数据表选择 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">选择数据表</label>
              <div className="space-x-2">
                <Button variant="outline" size="sm" onClick={selectAllTables}>
                  全选
                </Button>
                <Button variant="outline" size="sm" onClick={clearAllTables}>
                  清空
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {availableTables.map(table => (
                <div key={table.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                  <Checkbox
                    id={table.id}
                    checked={exportOptions.tables.includes(table.id)}
                    onCheckedChange={(checked) => 
                      handleTableSelection(table.id, checked as boolean)
                    }
                  />
                  <div className="flex-1">
                    <label 
                      htmlFor={table.id} 
                      className="text-sm font-medium cursor-pointer"
                    >
                      {table.name}
                    </label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {table.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 包含文件选项 */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="includeFiles"
              checked={exportOptions.includeFiles}
              onCheckedChange={(checked) => 
                setExportOptions(prev => ({ ...prev, includeFiles: checked as boolean }))
              }
            />
            <label htmlFor="includeFiles" className="text-sm font-medium">
              包含上传的文件（仅ZIP格式）
            </label>
          </div>

          {/* 开始导出按钮 */}
          <Button 
            onClick={startExport} 
            disabled={currentTask?.status === 'processing' || exportOptions.tables.length === 0}
            className="w-full"
          >
            {currentTask?.status === 'processing' ? '导出中...' : '开始导出'}
          </Button>
        </CardContent>
      </Card>

      {/* 当前导出任务 */}
      {currentTask && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {currentTask.status === 'completed' && <CheckCircle className="h-5 w-5 text-green-500" />}
              {currentTask.status === 'failed' && <AlertCircle className="h-5 w-5 text-red-500" />}
              {currentTask.status === 'processing' && <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
              当前导出任务
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">进度</span>
              <span className="text-sm">{currentTask.progress}%</span>
            </div>
            <Progress value={currentTask.progress} />
            
            <div className="flex items-center gap-2">
              {getFormatIcon(currentTask.options.format)}
              <Badge variant="outline">
                {currentTask.options.format.toUpperCase()}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {currentTask.options.tables.length} 个数据表
              </span>
            </div>

            {currentTask.status === 'completed' && currentTask.downloadUrl && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>文件大小</span>
                  <span>{currentTask.fileSize ? formatFileSize(currentTask.fileSize) : '未知'}</span>
                </div>
                <Button 
                  onClick={() => downloadFile(
                    currentTask.downloadUrl!, 
                    `export_${currentTask.createdAt.toISOString().split('T')[0]}.${currentTask.options.format}`
                  )}
                  className="w-full"
                >
                  <Download className="h-4 w-4 mr-2" />
                  下载文件
                </Button>
              </div>
            )}

            {currentTask.status === 'failed' && currentTask.error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{currentTask.error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* 导出历史 */}
      {exportHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>导出历史</CardTitle>
            <CardDescription>最近的导出任务记录</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {exportHistory.slice(0, 5).map(task => (
                <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getFormatIcon(task.options.format)}
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {task.options.format.toUpperCase()}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {task.createdAt.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {task.options.tables.length} 个数据表
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {task.status === 'completed' && (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    )}
                    {task.status === 'failed' && (
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    )}
                    {task.status === 'completed' && task.downloadUrl && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => downloadFile(
                          task.downloadUrl!, 
                          `export_${task.createdAt.toISOString().split('T')[0]}.${task.options.format}`
                        )}
                      >
                        <Download className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}