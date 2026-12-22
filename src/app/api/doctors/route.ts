import { requireRole } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/doctors - List all doctors with user info, specialty, schedules
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO","ENFERMERO"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const specialty = searchParams.get('specialty')

    const where: Record<string, unknown> = {}
    if (specialty) {
      where.specialty = { contains: specialty, mode: 'insensitive' }
    }

    const doctors = await db.doctor.findMany({
      where,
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
        schedules: {
          orderBy: { dayOfWeek: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(doctors)
  } catch (error) {
    console.error('Error fetching doctors:', error)
    return NextResponse.json(
      { error: 'Failed to fetch doctors' },
      { status: 500 }
    )
  }
}
