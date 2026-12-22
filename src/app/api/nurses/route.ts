import { requireRole } from '@/lib/api-access'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/nurses - List all nurses with user info
export async function GET() {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO","ENFERMERO"])
    if (!access.ok) return access.response
    const nurses = await db.nurse.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastName: true,
            email: true,
            active: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(nurses)
  } catch (error) {
    console.error('Error fetching nurses:', error)
    return NextResponse.json(
      { error: 'Failed to fetch nurses' },
      { status: 500 }
    )
  }
}
