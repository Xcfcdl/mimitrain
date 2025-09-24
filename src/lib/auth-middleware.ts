import { NextRequest, NextResponse } from 'next/server'

export interface User {
  id: string
  email: string
  role: 'user' | 'admin' | 'super_admin'
  permissions: string[]
}

export interface AuthContext {
  user: User | null
  isAuthenticated: boolean
  hasPermission: (_permission: string) => boolean
  hasRole: (_role: string) => boolean
}

// 权限常量
export const PERMISSIONS = {
  // 数据管理权限
  DATA_EXPORT: 'data:export',
  DATA_IMPORT: 'data:import',
  DATA_DELETE: 'data:delete',
  DATA_BACKUP: 'data:backup',
  
  // 用户管理权限
  USER_VIEW: 'user:view',
  USER_EDIT: 'user:edit',
  USER_DELETE: 'user:delete',
  
  // 系统管理权限
  SYSTEM_CONFIG: 'system:config',
  SYSTEM_LOGS: 'system:logs',
  SYSTEM_STATS: 'system:stats',
  
  // 任务管理权限
  TASK_VIEW: 'task:view',
  TASK_MANAGE: 'task:manage',
} as const

// 角色权限映射
const ROLE_PERMISSIONS = {
  user: [],
  admin: [
    PERMISSIONS.DATA_EXPORT,
    PERMISSIONS.DATA_IMPORT,
    PERMISSIONS.USER_VIEW,
    PERMISSIONS.TASK_VIEW,
    PERMISSIONS.SYSTEM_STATS,
  ],
  super_admin: [
    PERMISSIONS.DATA_EXPORT,
    PERMISSIONS.DATA_IMPORT,
    PERMISSIONS.DATA_DELETE,
    PERMISSIONS.DATA_BACKUP,
    PERMISSIONS.USER_VIEW,
    PERMISSIONS.USER_EDIT,
    PERMISSIONS.USER_DELETE,
    PERMISSIONS.SYSTEM_CONFIG,
    PERMISSIONS.SYSTEM_LOGS,
    PERMISSIONS.SYSTEM_STATS,
    PERMISSIONS.TASK_VIEW,
    PERMISSIONS.TASK_MANAGE,
  ]
}

// 从请求中获取用户信息
export async function getUserFromRequest(request: NextRequest): Promise<User | null> {
  try {
    // 从 cookie 或 header 中获取认证信息
    const authHeader = request.headers.get('authorization')
    const authCookie = request.cookies.get('auth-token')
    
    const token = authHeader?.replace('Bearer ', '') || authCookie?.value
    
    if (!token) {
      return null
    }
    
    // 验证 token 并获取用户信息
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    if (!response.ok) {
      return null
    }
    
    const userData = await response.json() as User
    
    // 根据角色添加权限
    const permissions = ROLE_PERMISSIONS[userData.role] || []
    
    return {
      ...userData,
      permissions
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    return null
  }
}

// 创建认证上下文
export function createAuthContext(user: User | null): AuthContext {
  return {
    user,
    isAuthenticated: !!user,
    hasPermission: (permission: string) => {
      if (!user) return false
      return user.permissions.includes(permission)
    },
    hasRole: (role: string) => {
      if (!user) return false
      return user.role === role || (role === 'admin' && user.role === 'super_admin')
    }
  }
}

// 权限验证中间件
export function withAuth(
  handler: (_request: NextRequest, _context: AuthContext) => Promise<NextResponse>,
  options: {
    requiredPermissions?: string[]
    requiredRole?: string
    allowUnauthenticated?: boolean
  } = {}
) {
  return async (request: NextRequest) => {
    const user = await getUserFromRequest(request)
    const authContext = createAuthContext(user)
    
    // 检查是否需要认证
    if (!options.allowUnauthenticated && !authContext.isAuthenticated) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      )
    }
    
    // 检查角色权限
    if (options.requiredRole && !authContext.hasRole(options.requiredRole)) {
      return NextResponse.json(
        { error: '权限不足' },
        { status: 403 }
      )
    }
    
    // 检查具体权限
    if (options.requiredPermissions) {
      const hasAllPermissions = options.requiredPermissions.every(
        permission => authContext.hasPermission(permission)
      )
      
      if (!hasAllPermissions) {
        return NextResponse.json(
          { error: '权限不足' },
          { status: 403 }
        )
      }
    }
    
    return handler(request, authContext)
  }
}

// 超级管理员权限验证
export function requireSuperAdmin(
  handler: (_request: NextRequest, _context: AuthContext) => Promise<NextResponse>
) {
  return withAuth(handler, {
    requiredRole: 'super_admin'
  })
}

// 管理员权限验证
export function requireAdmin(
  handler: (_request: NextRequest, _context: AuthContext) => Promise<NextResponse>
) {
  return withAuth(handler, {
    requiredRole: 'admin'
  })
}

// 数据管理权限验证
export function requireDataManagement(
  handler: (_request: NextRequest, _context: AuthContext) => Promise<NextResponse>
) {
  return withAuth(handler, {
    requiredPermissions: [PERMISSIONS.DATA_EXPORT, PERMISSIONS.DATA_IMPORT]
  })
}

// 客户端权限检查函数
export function checkUserPermission(user: User | null, permission: string): boolean {
  if (!user) return false
  return user.permissions.includes(permission)
}

export function checkUserRole(user: User | null, role: string): boolean {
  if (!user) return false
  return user.role === role || (role === 'admin' && user.role === 'super_admin')
}
