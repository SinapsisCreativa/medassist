import { requireRole, forbidden } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/appointments - List appointments with patient and doctor info, support filters
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO","ENFERMERO"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const doctorId = searchParams.get('doctorId')
    const nurseId = searchParams.get('nurseId')
    const date = searchParams.get('date')
    const status = searchParams.get('status')

    const where: Record<string, unknown> = {}
    if (doctorId) where.doctorId = doctorId
    if (nurseId) where.nurseId = nurseId
    if (date) where.date = date
    if (status) where.status = status
    if (access.user.role === 'MEDICO') { where.doctorId = access.user.doctor!.id; delete where.nurseId }
    if (access.user.role === 'ENFERMERO') { where.nurseId = access.user.nurse!.id; delete where.doctorId }

    const appointments = await db.appointment.findMany({
      where,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dni: true,
            phone: true,
            email: true,
          },
        },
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
        nurse: {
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
      orderBy: [{ date: 'desc' }, { time: 'asc' }],
    })

    return NextResponse.json(appointments)
  } catch (error) {
    console.error('Error fetching appointments:', error)
    return NextResponse.json(
      { error: 'Failed to fetch appointments' },
      { status: 500 }
    )
  }
}

// POST /api/appointments - Create an appointment
export async function POST(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { patientId, doctorId, nurseId, date, time, status } = body

    if (!patientId || !date || !time) {
      return NextResponse.json(
        { error: 'patientId, date, and time are required' },
        { status: 400 }
      )
    }

    if (access.user.role === 'MEDICO' && (doctorId !== access.user.doctor!.id || nurseId)) return forbidden()

    if (!doctorId && !nurseId) {
      return NextResponse.json(
        { error: 'Either doctorId or nurseId is required' },
        { status: 400 }
      )
    }

    const patient = await db.patient.findUnique({ where: { id: patientId } })
    if (!patient) {
      return NextResponse.json(
        { error: 'Patient not found' },
        { status: 404 }
      )
    }

    if (doctorId) {
      const doctor = await db.doctor.findUnique({ where: { id: doctorId } })
      if (!doctor) {
        return NextResponse.json(
          { error: 'Doctor not found' },
          { status: 404 }
        )
      }
    }

    if (nurseId) {
      const nurse = await db.nurse.findUnique({ where: { id: nurseId } })
      if (!nurse) {
        return NextResponse.json(
          { error: 'Nurse not found' },
          { status: 404 }
        )
      }
    }

    const appointment = await db.appointment.create({
      data: {
        patientId,
        doctorId: doctorId || null,
        nurseId: nurseId || null,
        date,
        time,
        status: status || 'PENDING',
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dni: true,
            phone: true,
            email: true,
          },
        },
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
        nurse: {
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

    return NextResponse.json(appointment, { status: 201 })
  } catch (error) {
    console.error('Error creating appointment:', error)
    return NextResponse.json(
      { error: 'Failed to create appointment' },
      { status: 500 }
    )
  }
}

// PUT /api/appointments - Update an appointment
export async function PUT(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { id, patientId, doctorId, nurseId, date, time, status } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Appointment id is required' },
        { status: 400 }
      )
    }

    const existingAppointment = await db.appointment.findUnique({ where: { id } })
    if (!existingAppointment) {
      return NextResponse.json(
        { error: 'Appointment not found' },
        { status: 404 }
      )
    }

    if (access.user.role === 'MEDICO' && (existingAppointment.doctorId !== access.user.doctor!.id || doctorId !== undefined || nurseId !== undefined || patientId !== undefined || date !== undefined || time !== undefined)) return forbidden()

    const updateData: Record<string, unknown> = {}
    if (patientId !== undefined) updateData.patientId = patientId
    if (doctorId !== undefined) updateData.doctorId = doctorId
    if (nurseId !== undefined) updateData.nurseId = nurseId
    if (date !== undefined) updateData.date = date
    if (time !== undefined) updateData.time = time
    if (status !== undefined) updateData.status = status

    const appointment = await db.appointment.update({
      where: { id },
      data: updateData,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dni: true,
            phone: true,
            email: true,
          },
        },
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
        nurse: {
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

    return NextResponse.json(appointment)
  } catch (error) {
    console.error('Error updating appointment:', error)
    return NextResponse.json(
      { error: 'Failed to update appointment' },
      { status: 500 }
    )
  }
}

// DELETE /api/appointments?id=xxx - Delete an appointment
export async function DELETE(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Appointment id is required' },
        { status: 400 }
      )
    }

    const existingAppointment = await db.appointment.findUnique({ where: { id } })
    if (!existingAppointment) {
      return NextResponse.json(
        { error: 'Appointment not found' },
        { status: 404 }
      )
    }

    await db.appointment.delete({ where: { id } })

    return NextResponse.json({ message: 'Appointment deleted successfully' })
  } catch (error) {
    console.error('Error deleting appointment:', error)
    return NextResponse.json(
      { error: 'Failed to delete appointment' },
      { status: 500 }
    )
  }
}
