import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { email: string; password: string; activationCode: string }
    
    const base = (process.env.NEXT_PUBLIC_WORKER_URL || process.env.WORKER_URL || '').trim()
    if (!base) {
      return NextResponse.json(
        { error: 'WORKER_UNAVAILABLE', message: 'Worker URL is not configured' },
        { status: 503 }
      )
    }
    const workerUrl = base.replace(/\/+$/, '')
    
    const response = await fetch(`${workerUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorData = await response.json()
      return NextResponse.json(errorData, { status: response.status })
    }

    const result = await response.json()
    return NextResponse.json(result)
  } catch (error) {
    console.error('Register error:', error)
    return NextResponse.json({ error: '注册失败' }, { status: 500 })
  }
}