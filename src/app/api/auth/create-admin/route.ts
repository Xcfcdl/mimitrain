import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { email: string; password: string }

    // 转发请求到 Cloudflare Worker
    const response = await fetch('http://localhost:8787/api/auth/create-admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Failed to create admin:', error)
    return NextResponse.json({ error: '创建账户失败' }, { status: 500 })
  }
}