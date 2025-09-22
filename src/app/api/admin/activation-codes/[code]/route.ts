import { NextRequest, NextResponse } from 'next/server'

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  try {
    const workerUrl = process.env.WORKER_URL || 'http://localhost:8787'
    const token = request.headers.get('authorization')
    const { code } = await params
    
    const response = await fetch(`${workerUrl}/api/admin/activation-codes/${code}`, {
      method: 'DELETE',
      headers: {
        'Authorization': token || '',
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to delete activation code' }, { status: response.status })
    }

    const result = await response.json()
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error deleting activation code:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}