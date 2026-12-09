import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/waiting-room-calls - Get the most recent calls (last 10)
export async function GET() {
  try {
    const calls = await db.waitingRoomCall.findMany({
      take: 10,
      orderBy: { calledAt: 'desc' },
    })

    return NextResponse.json(calls)
  } catch (error) {
    console.error('Error fetching waiting room calls:', error)
    return NextResponse.json(
      { error: 'Failed to fetch waiting room calls' },
      { status: 500 }
    )
  }
}
