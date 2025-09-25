import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const base = (process.env.NEXT_PUBLIC_WORKER_URL || process.env.WORKER_URL || '').trim()
    if (!base) {
      return NextResponse.json(
        { error: 'WORKER_UNAVAILABLE', message: 'Worker URL is not configured' },
        { status: 503 }
      )
    }
    const workerUrl = base.replace(/\/+$/, '')
    const token = request.headers.get('authorization')
    
    const response = await fetch(`${workerUrl}/api/admin/activation-codes`, {
      headers: {
        'Authorization': token || '',
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch activation codes' }, { status: response.status })
    }

    const codes = await response.json()
    return NextResponse.json(codes)
  } catch (error) {
    console.error('Error fetching activation codes:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const base = (process.env.NEXT_PUBLIC_WORKER_URL || process.env.WORKER_URL || '').trim()
    if (!base) {
      return NextResponse.json(
        { error: 'WORKER_UNAVAILABLE', message: 'Worker URL is not configured' },
        { status: 503 }
      )
    }
    const workerUrl = base.replace(/\/+$/, '')
    const token = request.headers.get('authorization')
    const body = await request.json()
    
    const response = await fetch(`${workerUrl}/api/admin/activation-codes`, {
      method: 'POST',
      headers: {
        'Authorization': token || '',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to generate activation codes' }, { status: response.status })
    }

    const result = await response.json()
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error generating activation codes:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}