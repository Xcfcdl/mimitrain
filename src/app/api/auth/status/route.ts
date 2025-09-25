import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // 转发请求到 Cloudflare Worker
    const base = (process.env.NEXT_PUBLIC_WORKER_URL || process.env.WORKER_URL || '').trim()
    if (!base) {
      // 环境未配置时降级为无用户，避免前端崩溃
      return NextResponse.json({ hasUsers: false })
    }
    const workerUrl = base.replace(/\/+$/, '')
    const response = await fetch(`${workerUrl}/api/auth/status`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      throw new Error('Worker request failed')
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Failed to check auth status:', error)
    // 如果 Worker 不可用，默认返回 hasUsers: false
    return NextResponse.json({ hasUsers: false })
  }
}