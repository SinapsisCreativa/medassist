import { requireRole } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/schedules - List schedules, optionally filter by doctorId
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const doctorId = searchParams.get('doctorId')

    const where: Record<string, unknown> = {}
    if (doctorId) {
      where.doctorId = doctorId
    }

    const schedules = await db.schedule.findMany({
      where,
      include: {
        doctor: {
          include: {
            user: {
              select: {
                name: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    })

    return NextResponse.json(schedules)
  } catch (error) {
    console.error('Error fetching schedules:', error)
    return NextResponse.json(
      { error: 'Failed to fetch schedules' },
      { status: 500 }
    )
  }
}

// POST /api/schedules - Create a schedule
export async function POST(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { doctorId, dayOfWeek, startTime, endTime } = body

    if (!doctorId || dayOfWeek === undefined || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'doctorId, dayOfWeek, startTime, and endTime are required' },
        { status: 400 }
      )
    }

    if (dayOfWeek < 0 || dayOfWeek > 6) {
      return NextResponse.json(
        { error: 'dayOfWeek must be between 0 (Sunday) and 6 (Saturday)' },
        { status: 400 }
      )
    }

    const doctor = await db.doctor.findUnique({ where: { id: doctorId } })
    if (!doctor) {
      return NextResponse.json(
        { error: 'Doctor not found' },
        { status: 404 }
      )
    }

    const schedule = await db.schedule.create({
      data: {
        doctorId,
        dayOfWeek,
        startTime,
        endTime,
      },
      include: {
        doctor: {
          include: {
            user: {
              select: {
                name: true,
                lastName: true,
              },
            },
          },
        },
      },
    })

    return NextResponse.json(schedule, { status: 201 })
  } catch (error) {
    console.error('Error creating schedule:', error)
    return NextResponse.json(
      { error: 'Failed to create schedule' },
      { status: 500 }
    )
  }
}

// PUT /api/schedules - Update a schedule
export async function PUT(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { id, doctorId, dayOfWeek, startTime, endTime } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Schedule id is required' },
        { status: 400 }
      )
    }

    const existingSchedule = await db.schedule.findUnique({ where: { id } })
    if (!existingSchedule) {
      return NextResponse.json(
        { error: 'Schedule not found' },
        { status: 404 }
      )
    }

    const updateData: Record<string, unknown> = {}
    if (doctorId !== undefined) updateData.doctorId = doctorId
    if (dayOfWeek !== undefined) {
      if (dayOfWeek < 0 || dayOfWeek > 6) {
        return NextResponse.json(
          { error: 'dayOfWeek must be between 0 (Sunday) and 6 (Saturday)' },
          { status: 400 }
        )
      }
      updateData.dayOfWeek = dayOfWeek
    }
    if (startTime !== undefined) updateData.startTime = startTime
    if (endTime !== undefined) updateData.endTime = endTime

    const schedule = await db.schedule.update({
      where: { id },
      data: updateData,
      include: {
        doctor: {
          include: {
            user: {
              select: {
                name: true,
                lastName: true,
              },
            },
          },
        },
      },
    })

    return NextResponse.json(schedule)
  } catch (error) {
    console.error('Error updating schedule:', error)
    return NextResponse.json(
      { error: 'Failed to update schedule' },
      { status: 500 }
    )
  }
}

// DELETE /api/schedules?id=xxx - Delete a schedule
export async function DELETE(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Schedule id is required' },
        { status: 400 }
      )
    }

    const existingSchedule = await db.schedule.findUnique({ where: { id } })
    if (!existingSchedule) {
      return NextResponse.json(
        { error: 'Schedule not found' },
        { status: 404 }
      )
    }

    await db.schedule.delete({ where: { id } })

    return NextResponse.json({ message: 'Schedule deleted successfully' })
  } catch (error) {
    console.error('Error deleting schedule:', error)
    return NextResponse.json(
      { error: 'Failed to delete schedule' },
      { status: 500 }
    )
  }
}
