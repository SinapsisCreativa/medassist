import { requireRole } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/daily-list - Get list of patients with appointments for tomorrow (or specific date)
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const dateParam = searchParams.get('date')

    let targetDate: string
    if (dateParam) {
      targetDate = dateParam
    } else {
      // Default to tomorrow
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      targetDate = tomorrow.toISOString().split('T')[0] // YYYY-MM-DD
    }

    const appointments = await db.appointment.findMany({
      where: {
        date: targetDate,
        status: { notIn: ['CANCELLED', 'COMPLETED'] },
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            dni: true,
            phone: true,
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
      orderBy: { time: 'asc' },
    })

    const dailyList = appointments.map((apt) => ({
      patientName: `${apt.patient.firstName} ${apt.patient.lastName}`,
      patientDni: apt.patient.dni,
      patientPhone: apt.patient.phone,
      time: apt.time,
      doctorName: apt.doctor
        ? `Dr. ${apt.doctor.user.name} ${apt.doctor.user.lastName}`
        : null,
      specialty: apt.doctor?.specialty || null,
      nurseName: apt.nurse
        ? `Enf. ${apt.nurse.user.name} ${apt.nurse.user.lastName}`
        : null,
      status: apt.status,
    }))

    return NextResponse.json({
      date: targetDate,
      appointments: dailyList,
      total: dailyList.length,
    })
  } catch (error) {
    console.error('Error fetching daily list:', error)
    return NextResponse.json(
      { error: 'Failed to fetch daily list' },
      { status: 500 }
    )
  }
}
