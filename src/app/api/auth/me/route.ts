import { NextResponse } from 'next/server'

const BASE = (process.env.NEXT_PUBLIC_WORKER_URL || process.env.WORKER_URL || '').trim()
const WORKER_ORIGIN = BASE ? BASE.replace(/\/+$/, '') : ''

export async function GET(request: Request) {
  try {
    if (!WORKER_ORIGIN) {
      return NextResponse.json({ error: 'WORKER_UNAVAILABLE' }, { status: 503 })
    }
    const response = await fetch(`${WORKER_ORIGIN}/api/auth/me`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // 转发认证相关的 headers
        'Cookie': request.headers.get('cookie') || '',
        'Authorization': request.headers.get('authorization') || '',
      },
    })

    if (!response.ok) {
      if (response.status === 401) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      return NextResponse.json({ error: 'Authentication service error' }, { status: response.status })
    }

    const userData = await response.json()
    return NextResponse.json(userData)
  } catch (error) {
    console.error('Failed to reach auth service:', error)
    return NextResponse.json({ error: 'Auth service unavailable' }, { status: 503 })
  }
}
