import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    // 转发请求到 Cloudflare Worker，保持 cookies
    const response = await fetch('http://localhost:8787/api/auth/me', {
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
      throw new Error('Worker request failed')
    }

    const userData = await response.json()
    return NextResponse.json(userData)
  } catch (error) {
    console.error('Failed to get user info:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}