import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth-middleware'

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

// 获取任务列表
export const GET = requireSuperAdmin(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    
    // 这里应该从数据库查询任务列表
    // 使用 Drizzle ORM 查询任务记录
    const tasks = await getTasksFromDatabase({ status, type, limit, offset })
    
    return NextResponse.json(tasks)
    
  } catch (error) {
    console.error('获取任务列表失败:', error)
    return NextResponse.json(
      { error: '获取任务列表失败' },
      { status: 500 }
    )
  }
})

// 创建新任务
export const POST = requireSuperAdmin(async (request: NextRequest) => {
  try {
    const body = await request.json() as {
      type: TaskItem['type']
      title: string
      description: string
      metadata?: TaskItem['metadata']
    }
    
    const { type, title, description, metadata } = body
    
    if (!type || !title) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      )
    }
    
    const taskId = await createTask({
      type,
      title,
      description,
      metadata,
      status: 'pending',
      progress: 0
    })
    
    return NextResponse.json({
      success: true,
      taskId,
      message: '任务创建成功'
    })
    
  } catch (error) {
    console.error('创建任务失败:', error)
    return NextResponse.json(
      { error: '创建任务失败' },
      { status: 500 }
    )
  }
})

// 从数据库获取任务列表
async function getTasksFromDatabase(filters: {
  status?: string | null
  type?: string | null
  limit: number
  offset: number
}): Promise<TaskItem[]> {
  // 这里应该实现实际的数据库查询逻辑
  // 使用 Drizzle ORM 查询任务记录
  
  // 暂时返回模拟数据
  const mockTasks: TaskItem[] = [
    {
      id: 'task_1',
      type: 'data_export',
      status: 'completed',
      progress: 100,
      title: '数据导出任务',
      description: '导出用户数据和学习材料',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      startedAt: new Date(Date.now() - 3500000).toISOString(),
      completedAt: new Date(Date.now() - 3000000).toISOString(),
      metadata: {
        fileCount: 5,
        processedCount: 5,
        totalSize: 1024 * 1024 * 50,
        processedSize: 1024 * 1024 * 50
      }
    },
    {
      id: 'task_2',
      type: 'file_upload',
      status: 'running',
      progress: 65,
      title: '批量文件上传',
      description: '上传音频文件和字幕文件',
      createdAt: new Date(Date.now() - 1800000).toISOString(),
      startedAt: new Date(Date.now() - 1700000).toISOString(),
      metadata: {
        fileCount: 10,
        processedCount: 6,
        totalSize: 1024 * 1024 * 200,
        processedSize: 1024 * 1024 * 130
      }
    },
    {
      id: 'task_3',
      type: 'batch_process',
      status: 'pending',
      progress: 0,
      title: '批量数据处理',
      description: '处理新上传的学习材料',
      createdAt: new Date(Date.now() - 600000).toISOString(),
      metadata: {
        fileCount: 20,
        processedCount: 0
      }
    }
  ]
  
  // 应用过滤器
  let filteredTasks = mockTasks
  
  if (filters.status) {
    filteredTasks = filteredTasks.filter(task => task.status === filters.status)
  }
  
  if (filters.type) {
    filteredTasks = filteredTasks.filter(task => task.type === filters.type)
  }
  
  // 应用分页
  return filteredTasks.slice(filters.offset, filters.offset + filters.limit)
}

// 创建任务
async function createTask(taskData: {
  type: TaskItem['type']
  title: string
  description: string
  metadata?: TaskItem['metadata']
  status: TaskItem['status']
  progress: number
}): Promise<string> {
  const taskId = Math.random().toString(36).substring(2, 15)
  
  // 这里应该保存任务到数据库
  // 使用 Drizzle ORM 保存任务记录
  
  console.log('创建任务:', { taskId, ...taskData })
  
  return taskId
}