import { requireRole } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/clinical-history?patientId=xxx - Get clinical history for a patient
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["MEDICO"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const patientId = searchParams.get('patientId')

    if (!patientId) {
      return NextResponse.json(
        { error: 'patientId query parameter is required' },
        { status: 400 }
      )
    }

    const clinicalHistory = await db.clinicalHistory.findUnique({
      where: { patientId },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dni: true,
          },
        },
        entries: {
          orderBy: { date: 'desc' },
        },
      },
    })

    if (!clinicalHistory) {
      return NextResponse.json(
        { error: 'Clinical history not found for this patient' },
        { status: 404 }
      )
    }

    return NextResponse.json(clinicalHistory)
  } catch (error) {
    console.error('Error fetching clinical history:', error)
    return NextResponse.json(
      { error: 'Failed to fetch clinical history' },
      { status: 500 }
    )
  }
}

// POST /api/clinical-history - Add entry to clinical history
export async function POST(request: NextRequest) {
  try {
    const access = await requireRole(["MEDICO"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { patientId, notes } = body

    if (!patientId || !notes) {
      return NextResponse.json(
        { error: 'patientId and notes are required' },
        { status: 400 }
      )
    }

    // Ensure clinical history exists for the patient
    let clinicalHistory = await db.clinicalHistory.findUnique({
      where: { patientId },
    })

    if (!clinicalHistory) {
      clinicalHistory = await db.clinicalHistory.create({
        data: { patientId },
      })
    }

    const now = new Date()
    const timeStr = now.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Argentina/Buenos_Aires',
    })

    const entry = await db.clinicalHistoryEntry.create({
      data: {
        clinicalHistoryId: clinicalHistory.id,
        notes,
        date: now,
        time: timeStr,
        specialty: access.user.doctor!.specialty,
        doctorLastName: access.user.lastName,
      },
    })

    return NextResponse.json(entry, { status: 201 })
  } catch (error) {
    console.error('Error creating clinical history entry:', error)
    return NextResponse.json(
      { error: 'Failed to create clinical history entry' },
      { status: 500 }
    )
  }
}
