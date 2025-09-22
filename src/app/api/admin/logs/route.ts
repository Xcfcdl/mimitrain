import { NextRequest, NextResponse } from 'next/server'

export interface OperationLog {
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

// 获取操作日志
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const userId = searchParams.get('userId')
    const action = searchParams.get('action')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    
    const result = await getOperationLogs({
      page,
      limit,
      userId,
      action,
      startDate,
      endDate
    })
    
    return NextResponse.json(result.logs)
  } catch (error) {
    console.error('获取操作日志失败:', error)
    return NextResponse.json(
      { error: '获取操作日志失败' },
      { status: 500 }
    )
  }
}

// 记录操作日志
export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as {
      userId: string
      userName: string
      action: string
      resource: string
      details: string
      status: 'success' | 'failed'
    }
    
    const log = await createOperationLog({
      ...body,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    })
    
    return NextResponse.json({
      success: true,
      log
    })
  } catch (error) {
    console.error('记录操作日志失败:', error)
    return NextResponse.json(
      { error: '记录操作日志失败' },
      { status: 500 }
    )
  }
}

// 获取操作日志列表
async function getOperationLogs(params: {
  page: number
  limit: number
  userId?: string | null
  action?: string | null
  startDate?: string | null
  endDate?: string | null
}) {
  // 这里应该从数据库查询操作日志
  // 使用 Drizzle ORM 查询日志记录
  
  // 暂时返回模拟数据
  const mockLogs: OperationLog[] = [
    {
      id: '1',
      userId: 'user1',
      userName: '管理员',
      action: '用户登录',
      resource: 'auth',
      details: '管理员登录系统',
      timestamp: new Date().toISOString(),
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0...',
      status: 'success'
    },
    {
      id: '2',
      userId: 'user2',
      userName: '测试用户',
      action: '数据导出',
      resource: 'data',
      details: '导出用户数据',
      timestamp: new Date(Date.now() - 60000).toISOString(),
      ipAddress: '192.168.1.101',
      userAgent: 'Mozilla/5.0...',
      status: 'success'
    },
    {
      id: '3',
      userId: 'user3',
      userName: '普通用户',
      action: '文件上传',
      resource: 'file',
      details: '上传学习资料',
      timestamp: new Date(Date.now() - 120000).toISOString(),
      ipAddress: '192.168.1.102',
      userAgent: 'Mozilla/5.0...',
      status: 'failed'
    }
  ]
  
  // 应用过滤条件
  let filteredLogs = mockLogs
  
  if (params.userId) {
    filteredLogs = filteredLogs.filter(log => log.userId === params.userId)
  }
  
  if (params.action) {
    filteredLogs = filteredLogs.filter(log => 
      log.action.toLowerCase().includes(params.action!.toLowerCase())
    )
  }
  
  if (params.startDate) {
    const startDate = new Date(params.startDate)
    filteredLogs = filteredLogs.filter(log => 
      new Date(log.timestamp) >= startDate
    )
  }
  
  if (params.endDate) {
    const endDate = new Date(params.endDate)
    filteredLogs = filteredLogs.filter(log => 
      new Date(log.timestamp) <= endDate
    )
  }
  
  // 分页
  const offset = (params.page - 1) * params.limit
  const paginatedLogs = filteredLogs.slice(offset, offset + params.limit)
  
  return {
    logs: paginatedLogs,
    total: filteredLogs.length,
    page: params.page,
    limit: params.limit,
    totalPages: Math.ceil(filteredLogs.length / params.limit)
  }
}

// 创建操作日志
async function createOperationLog(logData: {
  userId: string
  userName: string
  action: string
  resource: string
  details: string
  ipAddress: string
  userAgent: string
  status: 'success' | 'failed'
}): Promise<OperationLog> {
  // 这里应该将日志保存到数据库
  // 使用 Drizzle ORM 插入日志记录
  
  const log: OperationLog = {
    id: Date.now().toString(),
    ...logData,
    timestamp: new Date().toISOString()
  }
  
  console.log('创建操作日志:', log)
  
  return log
}