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
    
    const response = await fetch(`${workerUrl}/api/admin/audio-materials`, {
      headers: {
        'Authorization': token || '',
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch audio materials' }, { status: response.status })
    }

    const materials = await response.json()
    return NextResponse.json(materials)
  } catch (error) {
    console.error('Error fetching audio materials:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}