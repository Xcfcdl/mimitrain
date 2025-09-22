import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // 转发请求到 Cloudflare Worker
    const response = await fetch('http://localhost:8787/api/auth/status', {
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