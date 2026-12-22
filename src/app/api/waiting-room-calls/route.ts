import { requireRole } from '@/lib/api-access'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/waiting-room-calls - Get the most recent calls (last 10)
export async function GET() {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO","ENFERMERO"])
    if (!access.ok) return access.response
    const calls = await db.waitingRoomCall.findMany({
      take: 100,
      where: { calledAt: { gte: new Date(Date.now() - 5 * 60 * 1000) } },
      orderBy: [{ calledAt: 'desc' }, { id: 'desc' }],
    })

    return NextResponse.json(calls, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('Error fetching waiting room calls:', error)
    return NextResponse.json(
      { error: 'Failed to fetch waiting room calls' },
      { status: 500 }
    )
  }
}
