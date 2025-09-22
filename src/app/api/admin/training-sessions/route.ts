import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const workerUrl = process.env.WORKER_URL || 'http://localhost:8787'
    const token = request.headers.get('authorization')
    
    const response = await fetch(`${workerUrl}/api/admin/training-sessions`, {
      headers: {
        'Authorization': token || '',
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch training sessions' }, { status: response.status })
    }

    const sessions = await response.json()
    return NextResponse.json(sessions)
  } catch (error) {
    console.error('Error fetching training sessions:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}