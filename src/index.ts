import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { jwt } from 'hono/jwt'
import { zValidator } from '@hono/zod-validator'
import { drizzle } from 'drizzle-orm/d1'
import { eq, count, and } from 'drizzle-orm'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { sign } from 'hono/jwt'
import { nanoid } from 'nanoid'
import { users, activationCodes, audioMaterials, trainingProgress, userSessions, categories, tags, trainingSessions, materialTags, transcriptSegments, fileUploads, dataOperationLogs, taskQueue, importTemplates, systemConfigs } from './db/schema'

type Bindings = {
  DB: D1Database
  R2_BUCKET: R2Bucket
  JWT_SECRET: string
}

type Variables = {
  jwtPayload: any
}

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// CORS middleware
app.use('*', cors({
  origin: ['http://localhost:3000', 'https://your-domain.com'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

// Auth middleware with session validation
const authMiddleware = async (c: any, next: any) => {
  const token = c.req.header('authorization')?.replace('Bearer ', '')
  
  if (!token) {
    return c.json({ error: 'No token provided' }, 401)
  }

  try {
    const db = drizzle(c.env.DB)
    
    // Check if session exists
    const session = await db.select().from(userSessions)
      .where(eq(userSessions.token, token))
      .get()

    if (!session) {
      return c.json({ error: 'Invalid session' }, 401)
    }

    // Check if session is expired (30 days)
    const expiresAt = new Date(session.expiresAt)
    if (expiresAt < new Date()) {
      return c.json({ error: 'Session expired' }, 401)
    }

    // Update last accessed time
    await db.update(userSessions)
      .set({ lastAccessedAt: new Date().toISOString() })
      .where(eq(userSessions.id, session.id))

    // Get user info
    const user = await db.select().from(users).where(eq(users.id, session.userId)).get()
    if (!user) {
      return c.json({ error: 'User not found' }, 401)
    }

    // Set user info in context
    c.set('jwtPayload', {
      userId: user.id,
      email: user.email,
      role: user.role
    })

    await next()
  } catch (error) {
    return c.json({ error: 'Authentication failed' }, 401)
  }
}

// Admin middleware
const adminMiddleware = async (c: any, next: any) => {
  const payload = c.get('jwtPayload')
  if (!payload || payload.role !== 'super_admin') {
    return c.json({ error: 'Unauthorized' }, 403)
  }
  await next()
}

// Auth routes
app.get('/api/auth/status', async (c) => {
  const db = drizzle(c.env.DB)
  const userCount = await db.select({ count: count() }).from(users)
  return c.json({ hasUsers: userCount[0].count > 0 })
})

app.post('/api/auth/create-admin', zValidator('json', z.object({
  email: z.string().email(),
  password: z.string().min(6),
})), async (c) => {
  const { email, password } = c.req.valid('json')
  const db = drizzle(c.env.DB)

  // Check if any users exist
  const userCount = await db.select({ count: count() }).from(users)
  if (userCount[0].count > 0) {
    return c.json({ error: 'Admin already exists' }, 400)
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const userId = nanoid()

  await db.insert(users).values({
    id: userId,
    email,
    passwordHash,
    role: 'super_admin',
    isActive: true,
  })

  const token = await sign({
    userId,
    email,
    role: 'super_admin',
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  }, 'your-jwt-secret-key')

  // Create session record
  const sessionId = nanoid()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  await db.insert(userSessions).values({
    id: sessionId,
    userId,
    token,
    expiresAt: expiresAt.toISOString(),
    lastAccessedAt: new Date().toISOString(),
  })

  return c.json({ token, user: { id: userId, email, role: 'super_admin' } })
})

app.post('/api/auth/login', zValidator('json', z.object({
  email: z.string().email(),
  password: z.string(),
  activationCode: z.string().optional(),
})), async (c) => {
  const { email, password, activationCode } = c.req.valid('json')
  const db = drizzle(c.env.DB)

  const user = await db.select().from(users).where(eq(users.email, email)).get()

  if (!user) {
    return c.json({ error: 'Invalid credentials' }, 401)
  }

  const isValidPassword = await bcrypt.compare(password, user.passwordHash)
  if (!isValidPassword) {
    return c.json({ error: 'Invalid credentials' }, 401)
  }

  if (!user.isActive) {
    if (!activationCode) {
      return c.json({ error: 'Account not activated. Please provide activation code.' }, 401)
    }

    // Verify activation code
    const code = await db.select().from(activationCodes)
      .where(and(eq(activationCodes.code, activationCode), eq(activationCodes.isUsed, false)))
      .get()

    if (!code) {
      return c.json({ error: 'Invalid activation code' }, 401)
    }

    // Activate user and mark code as used
    await db.update(users).set({ isActive: true }).where(eq(users.id, user.id))
    await db.update(activationCodes).set({
      isUsed: true,
      usedByUserId: user.id,
      usedAt: new Date().toISOString(),
    }).where(eq(activationCodes.code, activationCode))
  }

  const token = await sign({
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  }, 'your-jwt-secret-key')

  // Create session record
  const sessionId = nanoid()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  await db.insert(userSessions).values({
    id: sessionId,
    userId: user.id,
    token,
    expiresAt: expiresAt.toISOString(),
    lastAccessedAt: new Date().toISOString(),
  })

  return c.json({ 
    token, 
    user: { 
      id: user.id, 
      email: user.email, 
      role: user.role 
    } 
  })
})

app.post('/api/auth/register', zValidator('json', z.object({
  email: z.string().email(),
  password: z.string().min(6),
  activationCode: z.string(),
})), async (c) => {
  const { email, password, activationCode } = c.req.valid('json')
  const db = drizzle(c.env.DB)

  // Check if user already exists
  const existingUser = await db.select().from(users).where(eq(users.email, email)).get()
  if (existingUser) {
    return c.json({ error: 'User already exists' }, 400)
  }

  // Verify activation code
  const code = await db.select().from(activationCodes)
    .where(and(eq(activationCodes.code, activationCode), eq(activationCodes.isUsed, false)))
    .get()

  if (!code) {
    return c.json({ error: 'Invalid activation code' }, 401)
  }

  // Create new user
  const passwordHash = await bcrypt.hash(password, 10)
  const userId = nanoid()

  await db.insert(users).values({
    id: userId,
    email,
    passwordHash,
    role: 'member',
    isActive: true,
  })

  // Mark activation code as used
  await db.update(activationCodes).set({
    isUsed: true,
    usedByUserId: userId,
    usedAt: new Date().toISOString(),
  }).where(eq(activationCodes.code, activationCode))

  const token = await sign({
    userId,
    email,
    role: 'member',
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  }, 'your-jwt-secret-key')

  // Create session record
  const sessionId = nanoid()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  await db.insert(userSessions).values({
    id: sessionId,
    userId,
    token,
    expiresAt: expiresAt.toISOString(),
    lastAccessedAt: new Date().toISOString(),
  })

  return c.json({ 
    token, 
    user: { 
      id: userId, 
      email, 
      role: 'member' 
    } 
  })
})

app.post('/api/auth/logout', authMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const authHeader = c.req.header('Authorization')
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7)
    
    // Delete session record
    await db.delete(userSessions).where(eq(userSessions.token, token))
  }
  
  return c.json({ message: 'Logged out successfully' })
})

// Admin routes
app.get('/api/admin/users', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const allUsers = await db.select().from(users)
  return c.json(allUsers)
})

app.get('/api/admin/activation-codes', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const codes = await db.select().from(activationCodes)
  return c.json(codes)
})

app.get('/api/admin/stats', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  
  const [totalUsers, activeUsers, totalMaterials, totalCodes, usedCodes, allCodes] = await Promise.all([
    db.select({ count: count() }).from(users),
    db.select({ count: count() }).from(users).where(eq(users.isActive, true)),
    db.select({ count: count() }).from(audioMaterials),
    db.select({ count: count() }).from(activationCodes),
    db.select({ count: count() }).from(activationCodes).where(eq(activationCodes.isUsed, true)),
    db.select().from(activationCodes),
  ])

  return c.json({
    totalUsers: totalUsers[0].count,
    activeUsers: activeUsers[0].count,
    totalMaterials: totalMaterials[0].count,
    totalActivationCodes: totalCodes[0].count,
    usedActivationCodes: usedCodes[0].count,
    // 调试信息：实际激活码列表长度
    actualCodesCount: allCodes.length,
    actualUsedCount: allCodes.filter(code => code.isUsed).length,
  })
})

app.post('/api/admin/activation-codes', authMiddleware, adminMiddleware, zValidator('json', z.object({
  count: z.number().min(1).max(100),
})), async (c) => {
  const { count } = c.req.valid('json')
  const db = drizzle(c.env.DB)

  const codes = Array.from({ length: count }, () => ({
    code: nanoid(12).toUpperCase(),
    isUsed: false,
    usedByUserId: null,
    usedAt: null,
    createdAt: new Date().toISOString(),
  }))

  await db.insert(activationCodes).values(codes)
  return c.json({ message: `Generated ${count} activation codes`, codes })
})

app.patch('/api/admin/users/:id', authMiddleware, adminMiddleware, zValidator('json', z.object({
  isActive: z.boolean(),
})), async (c) => {
  const userId = c.req.param('id')
  const currentUserId = c.get('jwtPayload').userId
  const { isActive } = c.req.valid('json')
  const db = drizzle(c.env.DB)

  // Prevent super admin from deactivating themselves
  if (userId === currentUserId && !isActive) {
    return c.json({ error: 'Cannot deactivate yourself' }, 400)
  }

  await db.update(users).set({ isActive }).where(eq(users.id, userId))
  return c.json({ message: 'User updated successfully' })
})

app.delete('/api/admin/users/:id', authMiddleware, adminMiddleware, async (c) => {
  const userId = c.req.param('id')
  const currentUserId = c.get('jwtPayload').userId
  const db = drizzle(c.env.DB)

  try {
    // Check if user exists and is not super admin
    const user = await db.select().from(users).where(eq(users.id, userId)).get()
    if (!user) {
      return c.json({ error: 'User not found' }, 404)
    }
    if (user.role === 'super_admin') {
      return c.json({ error: 'Cannot delete super admin' }, 400)
    }
    
    // Prevent super admin from deleting themselves
    if (userId === currentUserId) {
      return c.json({ error: 'Cannot delete yourself' }, 400)
    }

    // Delete related data in correct order (foreign key constraints)
    // 1. Delete training sessions
    await db.delete(trainingSessions).where(eq(trainingSessions.userId, userId))
    
    // 2. Delete training progress
    await db.delete(trainingProgress).where(eq(trainingProgress.userId, userId))
    
    // 3. Delete user sessions
    await db.delete(userSessions).where(eq(userSessions.userId, userId))
    
    // 4. Clear activation code usage (set usedByUserId to null)
    await db.update(activationCodes)
      .set({ usedByUserId: null, usedAt: null, isUsed: false })
      .where(eq(activationCodes.usedByUserId, userId))
    
    // 5. Get user's audio materials to delete related data
    const userMaterials = await db.select({ id: audioMaterials.id })
      .from(audioMaterials)
      .where(eq(audioMaterials.userId, userId))
    
    // 6. Delete material tags for user's materials
    for (const material of userMaterials) {
      await db.delete(materialTags).where(eq(materialTags.materialId, material.id))
      await db.delete(transcriptSegments).where(eq(transcriptSegments.materialId, material.id))
    }
    
    // 7. Delete audio materials created by user
    await db.delete(audioMaterials).where(eq(audioMaterials.userId, userId))
    
    // 6. Finally delete the user
    await db.delete(users).where(eq(users.id, userId))
    
    return c.json({ message: 'User deleted successfully' })
  } catch (error) {
    console.error('Error deleting user:', error)
    return c.json({ error: 'Failed to delete user' }, 500)
  }
})

app.delete('/api/admin/activation-codes/:code', authMiddleware, adminMiddleware, async (c) => {
  const code = c.req.param('code')
  const db = drizzle(c.env.DB)

  await db.delete(activationCodes).where(eq(activationCodes.code, code))
  return c.json({ message: 'Activation code deleted successfully' })
})

app.get('/api/admin/activation-codes/export', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  
  const codes = await db.select().from(activationCodes)
  const usersData = await db.select().from(users)
  
  const csvHeader = 'Code,Status,Used By,Used At,Created At\n'
  const csvRows = codes.map(code => {
    const user = code.usedByUserId ? usersData.find(u => u.id === code.usedByUserId) : null
    return [
      code.code,
      code.isUsed ? 'Used' : 'Available',
      user ? user.email : '',
      code.usedAt || '',
      code.createdAt
    ].join(',')
  }).join('\n')
  
  const csvContent = csvHeader + csvRows
  
  return new Response(csvContent, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="activation-codes.csv"'
    }
  })
})

app.get('/api/admin/audio-materials', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  
  const materials = await db
    .select({
      id: audioMaterials.id,
      userId: audioMaterials.userId,
      categoryId: audioMaterials.categoryId,
      title: audioMaterials.title,
      description: audioMaterials.description,
      difficulty: audioMaterials.difficulty,
      durationSeconds: audioMaterials.durationSeconds,
      status: audioMaterials.status,
      createdAt: audioMaterials.createdAt,
      updatedAt: audioMaterials.updatedAt,
      category: {
        id: categories.id,
        name: categories.name,
        type: categories.type,
        description: categories.description,
        createdAt: categories.createdAt
      },
      user: {
        id: users.id,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt
      }
    })
    .from(audioMaterials)
    .leftJoin(categories, eq(audioMaterials.categoryId, categories.id))
    .leftJoin(users, eq(audioMaterials.userId, users.id))

  return c.json(materials)
})

app.get('/api/admin/categories', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const allCategories = await db.select().from(categories)
  return c.json(allCategories)
})

app.get('/api/admin/tags', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const allTags = await db.select().from(tags)
  return c.json(allTags)
})

app.get('/api/admin/training-sessions', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  
  const sessions = await db
    .select({
      id: trainingSessions.id,
      userId: trainingSessions.userId,
      materialId: trainingSessions.materialId,
      trainingMode: trainingSessions.trainingMode,
      durationSeconds: trainingSessions.durationSeconds,
      completionRate: trainingSessions.completionRate,
      playbackSpeed: trainingSessions.playbackSpeed,
      loopsCompleted: trainingSessions.loopsCompleted,
      notes: trainingSessions.notes,
      startedAt: trainingSessions.startedAt,
      completedAt: trainingSessions.completedAt,
      user: {
        id: users.id,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt
      },
      material: {
        id: audioMaterials.id,
        title: audioMaterials.title,
        description: audioMaterials.description,
        difficulty: audioMaterials.difficulty,
        durationSeconds: audioMaterials.durationSeconds,
        status: audioMaterials.status,
        createdAt: audioMaterials.createdAt
      }
    })
    .from(trainingSessions)
    .leftJoin(users, eq(trainingSessions.userId, users.id))
    .leftJoin(audioMaterials, eq(trainingSessions.materialId, audioMaterials.id))

  return c.json(sessions)
})

// 数据管理API路由

// 文件上传API
app.post('/api/admin/data-management/upload', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const payload = c.get('jwtPayload')
  
  try {
    const formData = await c.req.formData()
    const file = formData.get('file') as File
    const fileType = formData.get('fileType') as string
    const metadata = formData.get('metadata') as string
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400)
    }

    // 验证文件类型
    const allowedTypes = {
      audio: ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/m4a'],
      subtitle: ['text/plain', 'text/vtt', 'application/x-subrip'],
      document: ['application/json', 'text/csv', 'application/vnd.ms-excel']
    }

    if (!allowedTypes[fileType as keyof typeof allowedTypes]?.includes(file.type)) {
      return c.json({ error: 'Invalid file type' }, 400)
    }

    // 生成文件名和R2对象键
    const fileId = nanoid()
    const fileName = `${fileId}_${file.name}`
    const r2ObjectKey = `uploads/${fileType}/${fileName}`

    // 创建文件上传记录
    const uploadRecord = {
      id: fileId,
      userId: payload.userId,
      originalName: file.name,
      fileName,
      fileSize: file.size,
      fileType,
      mimeType: file.type,
      r2ObjectKey,
      status: 'uploading',
      metadata: metadata || null,
    }

    await db.insert(fileUploads).values(uploadRecord)

    // 上传到R2
    const arrayBuffer = await file.arrayBuffer()
    await c.env.R2_BUCKET.put(r2ObjectKey, arrayBuffer, {
      httpMetadata: {
        contentType: file.type,
      },
    })

    // 更新上传状态
    await db.update(fileUploads)
      .set({ 
        status: 'completed',
        completedAt: new Date().toISOString()
      })
      .where(eq(fileUploads.id, fileId))

    return c.json({ 
      success: true, 
      fileId,
      message: 'File uploaded successfully' 
    })

  } catch (error) {
    console.error('Upload error:', error)
    return c.json({ error: 'Upload failed' }, 500)
  }
})

// 获取文件上传列表
app.get('/api/admin/data-management/uploads', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const uploads = await db.select().from(fileUploads).orderBy(fileUploads.createdAt)
  return c.json(uploads)
})

// 批量导入处理
app.post('/api/admin/data-management/batch-import', authMiddleware, adminMiddleware, zValidator('json', z.object({
  fileIds: z.array(z.string()),
  importType: z.enum(['audio_materials', 'subtitles', 'metadata']),
  options: z.object({
    categoryId: z.string().optional(),
    difficulty: z.string().optional(),
    autoProcess: z.boolean().default(true)
  }).optional()
})), async (c) => {
  const { fileIds, importType, options } = c.req.valid('json')
  const db = drizzle(c.env.DB)
  const payload = c.get('jwtPayload')

  try {
    // 创建导入操作日志
    const operationId = nanoid()
    const operationLog = {
      id: operationId,
      userId: payload.userId,
      operationType: 'import',
      operationSubtype: `${importType}_import`,
      status: 'pending',
      totalItems: fileIds.length,
      metadata: JSON.stringify({ fileIds, options })
    }

    await db.insert(dataOperationLogs).values(operationLog)

    // 创建后台任务
    const taskId = nanoid()
    const task = {
      id: taskId,
      userId: payload.userId,
      taskType: 'batch_import',
      taskData: JSON.stringify({
        operationId,
        fileIds,
        importType,
        options
      }),
      priority: 3
    }

    await db.insert(taskQueue).values(task)

    return c.json({
      success: true,
      operationId,
      taskId,
      message: 'Batch import started'
    })

  } catch (error) {
    console.error('Batch import error:', error)
    return c.json({ error: 'Batch import failed' }, 500)
  }
})

// 数据导出API
app.post('/api/admin/data-management/export', authMiddleware, adminMiddleware, zValidator('json', z.object({
  exportType: z.enum(['database', 'files', 'materials']),
  format: z.enum(['sql', 'json', 'zip']),
  filters: z.object({
    dateRange: z.object({
      start: z.string().optional(),
      end: z.string().optional()
    }).optional(),
    categories: z.array(z.string()).optional(),
    users: z.array(z.string()).optional()
  }).optional()
})), async (c) => {
  const { exportType, format, filters } = c.req.valid('json')
  const db = drizzle(c.env.DB)
  const payload = c.get('jwtPayload')

  try {
    // 创建导出操作日志
    const operationId = nanoid()
    const operationLog = {
      id: operationId,
      userId: payload.userId,
      operationType: 'export',
      operationSubtype: `${exportType}_export`,
      status: 'pending',
      metadata: JSON.stringify({ exportType, format, filters })
    }

    await db.insert(dataOperationLogs).values(operationLog)

    // 创建后台任务
    const taskId = nanoid()
    const task = {
      id: taskId,
      userId: payload.userId,
      taskType: 'data_export',
      taskData: JSON.stringify({
        operationId,
        exportType,
        format,
        filters
      }),
      priority: 2
    }

    await db.insert(taskQueue).values(task)

    return c.json({
      success: true,
      operationId,
      taskId,
      message: 'Export started'
    })

  } catch (error) {
    console.error('Export error:', error)
    return c.json({ error: 'Export failed' }, 500)
  }
})

// 获取操作日志
app.get('/api/admin/data-management/operations', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const operations = await db.select().from(dataOperationLogs).orderBy(dataOperationLogs.createdAt)
  return c.json(operations)
})

// 获取任务队列状态
app.get('/api/admin/data-management/tasks', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const tasks = await db.select().from(taskQueue).orderBy(taskQueue.createdAt)
  return c.json(tasks)
})

// 取消任务
app.patch('/api/admin/data-management/tasks/:taskId/cancel', authMiddleware, adminMiddleware, async (c) => {
  const taskId = c.req.param('taskId')
  const db = drizzle(c.env.DB)

  try {
    await db.update(taskQueue)
      .set({ 
        status: 'cancelled',
        completedAt: new Date().toISOString()
      })
      .where(eq(taskQueue.id, taskId))

    return c.json({ success: true, message: 'Task cancelled' })
  } catch (error) {
    console.error('Cancel task error:', error)
    return c.json({ error: 'Failed to cancel task' }, 500)
  }
})

// 获取导入模板
app.get('/api/admin/data-management/templates', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const templates = await db.select().from(importTemplates).where(eq(importTemplates.isActive, true))
  return c.json(templates)
})

// 创建导入模板
app.post('/api/admin/data-management/templates', authMiddleware, adminMiddleware, zValidator('json', z.object({
  name: z.string(),
  description: z.string().optional(),
  templateType: z.enum(['audio_batch', 'subtitle_batch', 'material_metadata']),
  templateSchema: z.string(),
  sampleData: z.string().optional()
})), async (c) => {
  const { name, description, templateType, templateSchema, sampleData } = c.req.valid('json')
  const db = drizzle(c.env.DB)
  const payload = c.get('jwtPayload')

  try {
    const templateId = nanoid()
    const template = {
      id: templateId,
      name,
      description: description || null,
      templateType,
      templateSchema,
      sampleData: sampleData || null,
      createdBy: payload.userId
    }

    await db.insert(importTemplates).values(template)
    return c.json({ success: true, templateId, message: 'Template created' })

  } catch (error) {
    console.error('Create template error:', error)
    return c.json({ error: 'Failed to create template' }, 500)
  }
})

// 系统配置管理
app.get('/api/admin/data-management/configs', authMiddleware, adminMiddleware, async (c) => {
  const db = drizzle(c.env.DB)
  const configs = await db.select().from(systemConfigs)
  return c.json(configs)
})

app.patch('/api/admin/data-management/configs/:configKey', authMiddleware, adminMiddleware, zValidator('json', z.object({
  configValue: z.string()
})), async (c) => {
  const configKey = c.req.param('configKey')
  const { configValue } = c.req.valid('json')
  const db = drizzle(c.env.DB)

  try {
    await db.update(systemConfigs)
      .set({ 
        configValue,
        updatedAt: new Date().toISOString()
      })
      .where(eq(systemConfigs.configKey, configKey))

    return c.json({ success: true, message: 'Config updated' })
  } catch (error) {
    console.error('Update config error:', error)
    return c.json({ error: 'Failed to update config' }, 500)
  }
})

export default app