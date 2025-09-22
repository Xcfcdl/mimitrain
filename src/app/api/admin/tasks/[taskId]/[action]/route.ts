import { NextRequest, NextResponse } from 'next/server'

interface RouteParams {
  params: Promise<{
    taskId: string
    action: string
  }>
}

// 任务操作处理
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { taskId, action } = await params
    
    if (!taskId || !action) {
      return NextResponse.json(
        { error: '缺少任务ID或操作类型' },
        { status: 400 }
      )
    }
    
    // 验证操作类型
    const validActions = ['pause', 'resume', 'cancel', 'restart']
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { error: '无效的操作类型' },
        { status: 400 }
      )
    }
    
    // 获取任务信息
    const task = await getTaskById(taskId)
    if (!task) {
      return NextResponse.json(
        { error: '任务不存在' },
        { status: 404 }
      )
    }
    
    // 执行操作
    const result = await executeTaskAction(taskId, action, task)
    
    return NextResponse.json({
      success: true,
      message: `任务${getActionLabel(action)}成功`,
      task: result
    })
    
  } catch (error) {
    console.error('任务操作失败:', error)
    return NextResponse.json(
      { error: '任务操作失败' },
      { status: 500 }
    )
  }
}

// 删除任务
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { taskId } = await params
    
    if (!taskId) {
      return NextResponse.json(
        { error: '缺少任务ID' },
        { status: 400 }
      )
    }
    
    // 获取任务信息
    const task = await getTaskById(taskId)
    if (!task) {
      return NextResponse.json(
        { error: '任务不存在' },
        { status: 404 }
      )
    }
    
    // 检查任务状态，只能删除已完成或失败的任务
    if (task.status === 'running' || task.status === 'pending') {
      return NextResponse.json(
        { error: '无法删除正在运行或等待中的任务' },
        { status: 400 }
      )
    }
    
    // 删除任务
    await deleteTask(taskId)
    
    return NextResponse.json({
      success: true,
      message: '任务删除成功'
    })
    
  } catch (error) {
    console.error('删除任务失败:', error)
    return NextResponse.json(
      { error: '删除任务失败' },
      { status: 500 }
    )
  }
}

// 获取任务信息
async function getTaskById(taskId: string) {
  // 这里应该从数据库查询任务信息
  // 使用 Drizzle ORM 查询任务记录
  
  // 暂时返回模拟数据
  return {
    id: taskId,
    type: 'data_export' as const,
    status: 'running' as const,
    progress: 50,
    title: '数据导出任务',
    description: '导出用户数据',
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString()
  }
}

// 执行任务操作
async function executeTaskAction(taskId: string, action: string, task: any) {
  let newStatus = task.status
  
  switch (action) {
    case 'pause':
      if (task.status === 'running') {
        newStatus = 'paused'
        await updateTaskStatus(taskId, newStatus)
      }
      break
      
    case 'resume':
      if (task.status === 'paused') {
        newStatus = 'running'
        await updateTaskStatus(taskId, newStatus)
      }
      break
      
    case 'cancel':
      if (task.status === 'running' || task.status === 'pending' || task.status === 'paused') {
        newStatus = 'failed'
        await updateTaskStatus(taskId, newStatus, task.progress, undefined, '任务已取消')
      }
      break
      
    case 'restart':
      if (task.status === 'failed' || task.status === 'completed') {
        newStatus = 'pending'
        await updateTaskStatus(taskId, newStatus, 0)
      }
      break
  }
  
  return {
    ...task,
    status: newStatus
  }
}

// 更新任务状态
async function updateTaskStatus(
  taskId: string,
  status: string,
  progress?: number,
  downloadUrl?: string,
  error?: string
) {
  // 这里应该更新数据库中的任务记录
  console.log(`任务 ${taskId} 状态更新:`, { status, progress, downloadUrl, error })
}

// 删除任务
async function deleteTask(taskId: string) {
  // 这里应该从数据库删除任务记录
  console.log(`删除任务: ${taskId}`)
}

// 获取操作标签
function getActionLabel(action: string): string {
  const labels = {
    pause: '暂停',
    resume: '恢复',
    cancel: '取消',
    restart: '重启'
  }
  return labels[action as keyof typeof labels] || action
}