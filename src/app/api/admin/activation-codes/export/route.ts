import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const workerUrl = process.env.WORKER_URL || 'http://localhost:8787'
    const token = request.headers.get('authorization')
    
    const response = await fetch(`${workerUrl}/api/admin/activation-codes/export`, {
      headers: {
        'Authorization': token || '',
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to export activation codes' }, { status: response.status })
    }

    const csvContent = await response.text()
    
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="activation-codes.csv"',
      },
    })
  } catch (error) {
    console.error('Error exporting activation codes:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}