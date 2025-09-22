import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    // 转发到Cloudflare Worker
    const workerUrl = process.env.WORKER_URL || 'http://localhost:8787'
    const token = request.headers.get('authorization')
    
    const response = await fetch(`${workerUrl}/api/admin/users`, {
      headers: {
        'Authorization': token || '',
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch users' }, { status: response.status })
    }

    const users = await response.json()
    return NextResponse.json(users)
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}