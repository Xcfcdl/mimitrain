import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const workerUrl = process.env.WORKER_URL || 'http://localhost:8787'
    const token = request.headers.get('authorization')
    
    const response = await fetch(`${workerUrl}/api/admin/categories`, {
      headers: {
        'Authorization': token || '',
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch categories' }, { status: response.status })
    }

    const categories = await response.json()
    return NextResponse.json(categories)
  } catch (error) {
    console.error('Error fetching categories:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}